# Smart Search Implementation Plan

## Overview

Implementation plan for Echo's Smart Search feature - enabling natural language queries like "find me the entry when I was feeling sad about my breakup".

**Recommended Approach**: Hybrid Search with Emotion Metadata Filtering
- PostgreSQL full-text search + pgvector semantic search
- OpenAI `text-embedding-3-small` at 512 dimensions
- HNSW index for sub-10ms vector queries
- RRF (Reciprocal Ranked Fusion) with k=50

**Estimated Cost**: ~$2-5/month for 1000 entries, 100 searches/day

---

## Phase 1: Database Schema

### Migration: Enable pgvector and Add Columns

**File**: `supabase/migrations/20260126_smart_search.sql`

```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Add full-text search column (generated from title + transcription)
ALTER TABLE diary_entries
ADD COLUMN IF NOT EXISTS fts tsvector
GENERATED ALWAYS AS (
  setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
  setweight(to_tsvector('english', coalesce(transcription, '')), 'B')
) STORED;

-- Add embedding column for semantic search
ALTER TABLE diary_entries
ADD COLUMN IF NOT EXISTS embedding vector(512);

-- Create GIN index for full-text search
CREATE INDEX IF NOT EXISTS idx_diary_entries_fts
ON diary_entries USING gin(fts);

-- Create HNSW index for vector search
CREATE INDEX IF NOT EXISTS idx_diary_entries_embedding
ON diary_entries
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- Hybrid search function with RRF fusion
CREATE OR REPLACE FUNCTION hybrid_search_entries(
  query_text text,
  query_embedding vector(512),
  user_id_input uuid,
  match_count int DEFAULT 10,
  full_text_weight float DEFAULT 1.0,
  semantic_weight float DEFAULT 1.5,
  rrf_k int DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  title text,
  transcription text,
  sentiment_label text,
  sentiment_emotions jsonb,
  created_at timestamptz,
  combined_score float
)
LANGUAGE sql STABLE
AS $$
  WITH full_text AS (
    SELECT
      de.id,
      ROW_NUMBER() OVER (
        ORDER BY ts_rank_cd(de.fts, websearch_to_tsquery('english', query_text)) DESC
      ) as rank_ix
    FROM diary_entries de
    WHERE de.user_id = user_id_input
      AND de.fts @@ websearch_to_tsquery('english', query_text)
    LIMIT match_count * 2
  ),
  semantic AS (
    SELECT
      de.id,
      ROW_NUMBER() OVER (ORDER BY de.embedding <=> query_embedding) as rank_ix
    FROM diary_entries de
    WHERE de.user_id = user_id_input
      AND de.embedding IS NOT NULL
    ORDER BY de.embedding <=> query_embedding
    LIMIT match_count * 2
  )
  SELECT
    d.id,
    d.title,
    d.transcription,
    d.sentiment_label,
    d.sentiment_emotions,
    d.created_at,
    (
      COALESCE(full_text_weight / (rrf_k + ft.rank_ix), 0.0) +
      COALESCE(semantic_weight / (rrf_k + s.rank_ix), 0.0)
    ) as combined_score
  FROM full_text ft
  FULL OUTER JOIN semantic s ON ft.id = s.id
  JOIN diary_entries d ON COALESCE(ft.id, s.id) = d.id
  ORDER BY combined_score DESC
  LIMIT match_count;
$$;
```

---

## Phase 2: Edge Functions

### 2.1 Generate Embedding Function

**File**: `supabase/functions/generate-embedding/index.ts`

```typescript
import { createClient } from 'npm:@supabase/supabase-js@2'
import OpenAI from 'npm:openai'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const openai = new OpenAI({ apiKey: Deno.env.get('OPENAI_API_KEY') })

interface GenerateEmbeddingRequest {
  text: string
  entryId?: string
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { text, entryId }: GenerateEmbeddingRequest = await req.json()

    if (!text || text.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: 'Text is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Generate embedding with reduced dimensions
    const response = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
      dimensions: 512,
    })

    const [{ embedding }] = response.data

    // If entryId provided, update the entry
    if (entryId) {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      )

      const { error } = await supabase
        .from('diary_entries')
        .update({ embedding })
        .eq('id', entryId)

      if (error) {
        console.error('Error updating entry:', error)
      }
    }

    return new Response(
      JSON.stringify({ embedding }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error generating embedding:', error)
    return new Response(
      JSON.stringify({ error: 'Failed to generate embedding' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
```

### 2.2 Search Entries Function

**File**: `supabase/functions/search-entries/index.ts`

```typescript
import { createClient } from 'npm:@supabase/supabase-js@2'
import OpenAI from 'npm:openai'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const openai = new OpenAI({ apiKey: Deno.env.get('OPENAI_API_KEY') })

// Emotion keyword mapping for pre-filtering
const EMOTION_KEYWORDS: Record<string, string[]> = {
  sad: ['sad', 'depressed', 'down', 'unhappy', 'heartbroken', 'crying', 'grief', 'loss'],
  happy: ['happy', 'joyful', 'excited', 'great', 'wonderful', 'amazing', 'elated'],
  anxious: ['anxious', 'worried', 'nervous', 'stressed', 'overwhelmed', 'panic'],
  angry: ['angry', 'frustrated', 'mad', 'annoyed', 'furious', 'irritated'],
  fearful: ['scared', 'afraid', 'terrified', 'fearful', 'frightened'],
  hopeful: ['hopeful', 'optimistic', 'positive', 'encouraged'],
  grateful: ['grateful', 'thankful', 'appreciative', 'blessed'],
  lonely: ['lonely', 'isolated', 'alone', 'disconnected'],
  confused: ['confused', 'uncertain', 'lost', 'unsure'],
  proud: ['proud', 'accomplished', 'achieved', 'succeeded'],
}

interface SearchRequest {
  query: string
  userId: string
  limit?: number
}

interface ParsedQuery {
  searchText: string
  emotions: string[]
  timeframe?: {
    start?: string
    end?: string
  }
}

// Extract emotions from natural language query
function extractEmotions(query: string): string[] {
  const queryLower = query.toLowerCase()
  const detected: string[] = []

  for (const [emotion, keywords] of Object.entries(EMOTION_KEYWORDS)) {
    if (keywords.some(kw => queryLower.includes(kw))) {
      detected.push(emotion)
    }
  }

  return detected
}

// Parse natural language query into structured components
function parseQuery(query: string): ParsedQuery {
  const emotions = extractEmotions(query)

  // For now, keep the full query for semantic search
  // In future, could strip emotion words for cleaner text search
  return {
    searchText: query,
    emotions,
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { query, userId, limit = 10 }: SearchRequest = await req.json()

    if (!query || !userId) {
      return new Response(
        JSON.stringify({ error: 'Query and userId are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse the natural language query
    const parsedQuery = parseQuery(query)

    // Generate query embedding
    const embeddingResponse = await openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: query,
      dimensions: 512,
    })
    const [{ embedding }] = embeddingResponse.data

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    // Execute hybrid search
    const { data: results, error } = await supabase.rpc('hybrid_search_entries', {
      query_text: parsedQuery.searchText,
      query_embedding: embedding,
      user_id_input: userId,
      match_count: limit,
      full_text_weight: 1.0,
      semantic_weight: 1.5,
      rrf_k: 50,
    })

    if (error) {
      console.error('Search error:', error)
      return new Response(
        JSON.stringify({ error: 'Search failed' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Apply emotion boost/filter if emotions detected
    let finalResults = results || []
    if (parsedQuery.emotions.length > 0) {
      finalResults = finalResults.map((entry: any) => {
        const entryEmotions = entry.sentiment_emotions || []
        const hasEmotionMatch = parsedQuery.emotions.some(queryEmotion =>
          entryEmotions.some((e: any) =>
            e.emotion?.toLowerCase().includes(queryEmotion.toLowerCase())
          )
        )
        return {
          ...entry,
          combined_score: hasEmotionMatch
            ? entry.combined_score * 1.5
            : entry.combined_score,
          emotion_match: hasEmotionMatch,
        }
      }).sort((a: any, b: any) => b.combined_score - a.combined_score)
    }

    return new Response(
      JSON.stringify({
        results: finalResults,
        parsedQuery: {
          emotions: parsedQuery.emotions,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in search:', error)
    return new Response(
      JSON.stringify({ error: 'Search failed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
```

### 2.3 Update process-entry to Generate Embeddings

Modify existing `supabase/functions/process-entry/index.ts` to generate embeddings after processing:

```typescript
// Add after saving entry analysis
// Generate and store embedding
const embeddingResponse = await openai.embeddings.create({
  model: 'text-embedding-3-small',
  input: transcription,
  dimensions: 512,
})
const [{ embedding }] = embeddingResponse.data

await supabase
  .from('diary_entries')
  .update({ embedding })
  .eq('id', entryId)
```

---

## Phase 3: Frontend Implementation

### 3.1 Search Hook

**File**: `hooks/useSearch.ts`

```typescript
import { useState, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'

export interface SearchResult {
  id: string
  title: string
  transcription: string
  sentiment_label: string | null
  sentiment_emotions: Array<{ emotion: string; intensity: string }> | null
  created_at: string
  combined_score: number
  emotion_match?: boolean
}

interface SearchResponse {
  results: SearchResult[]
  parsedQuery: {
    emotions: string[]
  }
}

export function useSearch() {
  const { session } = useAuth()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<SearchResult[]>([])
  const [detectedEmotions, setDetectedEmotions] = useState<string[]>([])

  const search = useCallback(async (query: string, limit = 10) => {
    if (!session?.user?.id) {
      setError('Not authenticated')
      return []
    }

    if (!query.trim()) {
      setResults([])
      setDetectedEmotions([])
      return []
    }

    setIsLoading(true)
    setError(null)

    try {
      const { data, error: fnError } = await supabase.functions.invoke<SearchResponse>(
        'search-entries',
        {
          body: {
            query: query.trim(),
            userId: session.user.id,
            limit,
          },
        }
      )

      if (fnError) throw fnError

      setResults(data?.results || [])
      setDetectedEmotions(data?.parsedQuery?.emotions || [])
      return data?.results || []
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Search failed'
      setError(message)
      return []
    } finally {
      setIsLoading(false)
    }
  }, [session?.user?.id])

  const clearResults = useCallback(() => {
    setResults([])
    setDetectedEmotions([])
    setError(null)
  }, [])

  return {
    search,
    clearResults,
    results,
    detectedEmotions,
    isLoading,
    error,
  }
}
```

### 3.2 Search Screen

**File**: `app/search.tsx`

```typescript
import React, { useState, useCallback, useRef, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Keyboard,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import * as Haptics from 'expo-haptics'
import { Ionicons } from '@expo/vector-icons'

import { useSearch, SearchResult } from '@/hooks/useSearch'
import { Colors, Typography, Spacing, BorderRadius, Brand } from '@/constants/theme'
import { formatRelativeDate } from '@/lib/utils'

const SEARCH_DEBOUNCE_MS = 300

export default function SearchScreen() {
  const router = useRouter()
  const { search, clearResults, results, detectedEmotions, isLoading, error } = useSearch()

  const [query, setQuery] = useState('')
  const inputRef = useRef<TextInput>(null)
  const debounceRef = useRef<NodeJS.Timeout>()

  // Focus input on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus()
    }, 100)
    return () => clearTimeout(timer)
  }, [])

  // Debounced search
  const handleQueryChange = useCallback((text: string) => {
    setQuery(text)

    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    if (!text.trim()) {
      clearResults()
      return
    }

    debounceRef.current = setTimeout(() => {
      search(text)
    }, SEARCH_DEBOUNCE_MS)
  }, [search, clearResults])

  const handleClear = useCallback(() => {
    setQuery('')
    clearResults()
    inputRef.current?.focus()
  }, [clearResults])

  const handleEntryPress = useCallback((entry: SearchResult) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    Keyboard.dismiss()
    router.push(`/entry/${entry.id}`)
  }, [router])

  const renderEmotionBadge = useCallback((emotion: string) => (
    <View key={emotion} style={styles.emotionBadge}>
      <Text style={styles.emotionBadgeText}>{emotion}</Text>
    </View>
  ), [])

  const renderResult = useCallback(({ item }: { item: SearchResult }) => (
    <TouchableOpacity
      onPress={() => handleEntryPress(item)}
      activeOpacity={0.7}
      style={styles.resultCard}
    >
      <View style={styles.resultHeader}>
        <Text style={styles.resultTitle} numberOfLines={1}>
          {item.title || 'Untitled Entry'}
        </Text>
        {item.emotion_match && (
          <View style={styles.matchBadge}>
            <Ionicons name="heart" size={12} color={Brand.accent} />
          </View>
        )}
      </View>
      <Text style={styles.resultDate}>
        {formatRelativeDate(item.created_at)}
      </Text>
      <Text style={styles.resultPreview} numberOfLines={2}>
        {item.transcription}
      </Text>
    </TouchableOpacity>
  ), [handleEntryPress])

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="arrow-back" size={24} color={Brand.text} />
        </TouchableOpacity>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={20} color={Colors.gray[400]} style={styles.searchIcon} />
          <TextInput
            ref={inputRef}
            value={query}
            onChangeText={handleQueryChange}
            placeholder="Search your entries..."
            placeholderTextColor={Colors.gray[400]}
            style={styles.searchInput}
            returnKeyType="search"
            autoCorrect={false}
            autoCapitalize="none"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={handleClear} style={styles.clearButton}>
              <Ionicons name="close-circle" size={20} color={Colors.gray[400]} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Detected Emotions */}
      {detectedEmotions.length > 0 && (
        <Animated.View entering={FadeIn} style={styles.emotionsContainer}>
          <Text style={styles.emotionsLabel}>Searching for:</Text>
          <View style={styles.emotionsList}>
            {detectedEmotions.map(renderEmotionBadge)}
          </View>
        </Animated.View>
      )}

      {/* Loading State */}
      {isLoading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={Brand.accent} />
        </View>
      )}

      {/* Error State */}
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Results */}
      {!isLoading && results.length > 0 && (
        <FlatList
          data={results}
          renderItem={renderResult}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.resultsList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />
      )}

      {/* Empty State */}
      {!isLoading && query.length > 0 && results.length === 0 && !error && (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={48} color={Colors.gray[300]} />
          <Text style={styles.emptyText}>No entries found</Text>
          <Text style={styles.emptySubtext}>
            Try different keywords or emotions
          </Text>
        </View>
      )}

      {/* Initial State */}
      {!query && (
        <View style={styles.initialContainer}>
          <Text style={styles.initialTitle}>Search your journal</Text>
          <Text style={styles.initialText}>
            Try natural language like:{'\n'}
            "when I felt anxious about work"{'\n'}
            "happy moments with friends"{'\n'}
            "sad about the breakup"
          </Text>
        </View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  backButton: {
    padding: Spacing.xs,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray[100],
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    height: 44,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
  clearButton: {
    padding: Spacing.xs,
  },
  emotionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  emotionsLabel: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
  },
  emotionsList: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  emotionBadge: {
    backgroundColor: Colors.gray[200],
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  emotionBadgeText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Brand.text,
    textTransform: 'capitalize',
  },
  loadingContainer: {
    paddingVertical: Spacing.xl,
    alignItems: 'center',
  },
  errorContainer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  errorText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.error,
    textAlign: 'center',
  },
  resultsList: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  resultCard: {
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  resultTitle: {
    flex: 1,
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
  matchBadge: {
    marginLeft: Spacing.xs,
  },
  resultDate: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    marginBottom: Spacing.xs,
  },
  resultPreview: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[600],
    lineHeight: 20,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  emptyText: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.lg,
    color: Brand.text,
    marginTop: Spacing.md,
  },
  emptySubtext: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    marginTop: Spacing.xs,
  },
  initialContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  initialTitle: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.lg,
    color: Brand.text,
    marginBottom: Spacing.md,
  },
  initialText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
    textAlign: 'center',
    lineHeight: 24,
  },
})
```

### 3.3 MiniOrb Component

**File**: `components/MiniOrb.tsx`

```typescript
import React from 'react'
import { View, StyleSheet, TouchableOpacity } from 'react-native'
import { Canvas, Circle, LinearGradient, vec, Blur } from '@shopify/react-native-skia'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated'
import * as Haptics from 'expo-haptics'

import { Colors } from '@/constants/theme'

interface MiniOrbProps {
  size?: number
  onPress?: () => void
}

export default function MiniOrb({ size = 48, onPress }: MiniOrbProps) {
  const pulseScale = useSharedValue(1)

  // Subtle pulse animation
  React.useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    )
  }, [])

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }))

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    onPress?.()
  }

  const center = size / 2
  const radius = size * 0.4

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.8}>
      <Animated.View style={[styles.container, { width: size, height: size }, animatedStyle]}>
        <Canvas style={{ width: size, height: size }}>
          {/* Outer glow */}
          <Circle cx={center} cy={center} r={radius * 1.2}>
            <LinearGradient
              start={vec(center - radius, center - radius)}
              end={vec(center + radius, center + radius)}
              colors={[Colors.gray[300], Colors.gray[400]]}
            />
            <Blur blur={4} />
          </Circle>

          {/* Core orb */}
          <Circle cx={center} cy={center} r={radius}>
            <LinearGradient
              start={vec(center - radius, center - radius)}
              end={vec(center + radius, center + radius)}
              colors={[Colors.gray[500], Colors.gray[700]]}
            />
          </Circle>

          {/* Inner highlight */}
          <Circle cx={center - radius * 0.3} cy={center - radius * 0.3} r={radius * 0.3}>
            <LinearGradient
              start={vec(center - radius, center - radius)}
              end={vec(center, center)}
              colors={['rgba(255,255,255,0.4)', 'rgba(255,255,255,0)']}
            />
          </Circle>
        </Canvas>
      </Animated.View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})
```

### 3.4 Quick Action Sheet

**File**: `components/QuickActionSheet.tsx`

```typescript
import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native'
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'

import { Colors, Typography, Spacing, BorderRadius, Brand } from '@/constants/theme'

interface QuickAction {
  id: string
  label: string
  icon: keyof typeof Ionicons.glyphMap
  onPress: () => void
}

interface QuickActionSheetProps {
  visible: boolean
  onClose: () => void
  actions: QuickAction[]
}

export default function QuickActionSheet({ visible, onClose, actions }: QuickActionSheetProps) {
  const handleActionPress = (action: QuickAction) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    action.onPress()
    onClose()
  }

  return (
    <Modal visible={visible} transparent animationType="none">
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={StyleSheet.absoluteFill} />
        </Pressable>

        <Animated.View
          entering={SlideInDown.springify().damping(20).stiffness(300)}
          exiting={SlideOutDown.springify().damping(20).stiffness(300)}
          style={styles.sheet}
        >
          <View style={styles.handle} />

          <View style={styles.actionsContainer}>
            {actions.map((action) => (
              <TouchableOpacity
                key={action.id}
                onPress={() => handleActionPress(action)}
                activeOpacity={0.7}
                style={styles.actionButton}
              >
                <View style={styles.actionIconContainer}>
                  <Ionicons name={action.icon} size={24} color={Brand.text} />
                </View>
                <Text style={styles.actionLabel}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  sheet: {
    backgroundColor: Brand.background,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingBottom: Spacing.xl,
    paddingTop: Spacing.sm,
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: Colors.gray[300],
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: Spacing.lg,
  },
  actionsContainer: {
    paddingHorizontal: Spacing.lg,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  actionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.text,
  },
  cancelButton: {
    marginTop: Spacing.md,
    paddingVertical: Spacing.md,
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.gray[100],
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
  },
  cancelText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
  },
})
```

---

## Phase 4: Integration

### 4.1 Update Home Page Header

In `app/(tabs)/index.tsx`, replace the current orb button with MiniOrb + QuickActionSheet:

```typescript
import MiniOrb from '@/components/MiniOrb'
import QuickActionSheet from '@/components/QuickActionSheet'

// In component:
const [showQuickActions, setShowQuickActions] = useState(false)

const quickActions = [
  {
    id: 'search',
    label: 'Search Entries',
    icon: 'search' as const,
    onPress: () => router.push('/search'),
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: 'settings-outline' as const,
    onPress: () => router.push('/settings'),
  },
  {
    id: 'insights',
    label: 'Weekly Insights',
    icon: 'analytics-outline' as const,
    onPress: () => router.push('/insights'),
  },
]

// In JSX:
<MiniOrb size={48} onPress={() => setShowQuickActions(true)} />
<QuickActionSheet
  visible={showQuickActions}
  onClose={() => setShowQuickActions(false)}
  actions={quickActions}
/>
```

### 4.2 Backfill Existing Entries

Create a one-time migration script to generate embeddings for existing entries:

```typescript
// scripts/backfill-embeddings.ts
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function backfillEmbeddings() {
  const { data: entries, error } = await supabase
    .from('diary_entries')
    .select('id, transcription')
    .is('embedding', null)
    .limit(100)

  if (error) throw error

  for (const entry of entries || []) {
    await supabase.functions.invoke('generate-embedding', {
      body: {
        text: entry.transcription,
        entryId: entry.id,
      },
    })
    console.log(`Generated embedding for ${entry.id}`)

    // Rate limit
    await new Promise(resolve => setTimeout(resolve, 100))
  }
}

backfillEmbeddings()
```

---

## API Contracts

### Search Entries

**Endpoint**: `POST /functions/v1/search-entries`

**Request**:
```typescript
{
  query: string       // Natural language search query
  userId: string      // User ID (UUID)
  limit?: number      // Max results (default: 10)
}
```

**Response**:
```typescript
{
  results: Array<{
    id: string
    title: string
    transcription: string
    sentiment_label: string | null
    sentiment_emotions: Array<{ emotion: string; intensity: string }> | null
    created_at: string
    combined_score: number
    emotion_match?: boolean
  }>
  parsedQuery: {
    emotions: string[]
  }
}
```

### Generate Embedding

**Endpoint**: `POST /functions/v1/generate-embedding`

**Request**:
```typescript
{
  text: string        // Text to embed
  entryId?: string    // Optional entry ID to update
}
```

**Response**:
```typescript
{
  embedding: number[] // 512-dimensional vector
}
```

---

## Implementation Checklist

### Phase 1: Database (Day 1)
- [ ] Apply migration to enable pgvector
- [ ] Add `fts` column with GIN index
- [ ] Add `embedding` column with HNSW index
- [ ] Create `hybrid_search_entries` function

### Phase 2: Edge Functions (Day 1-2)
- [ ] Create `generate-embedding` function
- [ ] Create `search-entries` function
- [ ] Update `process-entry` to generate embeddings
- [ ] Test functions with sample queries

### Phase 3: Frontend Components (Day 2-3)
- [ ] Create `useSearch` hook
- [ ] Create `app/search.tsx` screen
- [ ] Create `MiniOrb` component
- [ ] Create `QuickActionSheet` component

### Phase 4: Integration (Day 3-4)
- [ ] Update home page header with MiniOrb
- [ ] Add search route navigation
- [ ] Backfill embeddings for existing entries
- [ ] Test end-to-end flow

### Phase 5: Polish (Day 4-5)
- [ ] Add loading states and error handling
- [ ] Optimize search latency
- [ ] Add haptic feedback
- [ ] Test on device

---

## Performance Considerations

- **Embedding Generation**: ~100ms per entry (done async on save)
- **Search Latency**: Target <50ms for hybrid search
- **Index Tuning**: HNSW m=16, ef_construction=64 optimal for <10K entries
- **Caching**: Consider caching frequent query embeddings

## Cost Breakdown

| Component | Monthly Cost (1K entries, 100 searches/day) |
|-----------|---------------------------------------------|
| New entry embeddings | ~$0.50 |
| Search query embeddings | ~$1.50 |
| **Total** | **~$2/month** |

---

## References

- [diary-search-research.md](./diary-search-research.md) - Full research document
- [Supabase pgvector Docs](https://supabase.com/docs/guides/ai/vector-columns)
- [Supabase Hybrid Search](https://supabase.com/docs/guides/ai/hybrid-search)
- [OpenAI Embeddings](https://platform.openai.com/docs/guides/embeddings)
