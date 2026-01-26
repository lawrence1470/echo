import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';

import { useSearch, SearchResult } from '@/hooks/useSearch';
import { Colors, Typography, Spacing, BorderRadius, Brand } from '@/constants/theme';

const SEARCH_DEBOUNCE_MS = 300;

// Format date for display
function formatRelativeDate(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  }
}

export default function SearchScreen() {
  const router = useRouter();
  const { search, clearResults, results, detectedEmotions, isLoading, error } = useSearch();

  const [query, setQuery] = useState('');
  const inputRef = useRef<TextInput>(null);
  const debounceRef = useRef<NodeJS.Timeout>();

  // Focus input on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  // Debounced search
  const handleQueryChange = useCallback((text: string) => {
    setQuery(text);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (!text.trim()) {
      clearResults();
      return;
    }

    debounceRef.current = setTimeout(() => {
      search(text);
    }, SEARCH_DEBOUNCE_MS);
  }, [search, clearResults]);

  const handleClear = useCallback(() => {
    setQuery('');
    clearResults();
    inputRef.current?.focus();
  }, [clearResults]);

  const handleEntryPress = useCallback((entry: SearchResult) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Keyboard.dismiss();
    router.push(`/entry/${entry.id}`);
  }, [router]);

  const renderEmotionBadge = useCallback((emotion: string) => (
    <View key={emotion} style={styles.emotionBadge}>
      <Text style={styles.emotionBadgeText}>{emotion}</Text>
    </View>
  ), []);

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
  ), [handleEntryPress]);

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
            {'"when I felt anxious about work"'}{'\n'}
            {'"happy moments with friends"'}{'\n'}
            {'"sad about the breakup"'}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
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
});
