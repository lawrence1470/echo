import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Brand, Typography, Spacing, BorderRadius } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { Sentry } from '@/lib/sentry';

interface DiaryEntry {
  id: string;
  transcription: string | null;
  category: string | null;
  created_at: string | null;
  duration_ms: number | null;
  title: string | null;
  sentiment_score: number | null;
  sentiment_label: string | null;
}

export default function EntryDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [entry, setEntry] = useState<DiaryEntry | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEntry = async () => {
      if (!id) return;

      try {
        const { data, error } = await supabase
          .from('diary_entries')
          .select('*')
          .eq('id', id)
          .single();

        if (error) {
          Sentry.captureException(error, {
            tags: { screen: 'entry_detail', action: 'fetch_entry' },
            extra: { entryId: id },
          });
        } else if (data) {
          setEntry(data);
        }
      } catch (error) {
        Sentry.captureException(error, {
          tags: { screen: 'entry_detail', action: 'fetch_entry' },
          extra: { entryId: id },
        });
      }
      setLoading(false);
    };

    fetchEntry();
  }, [id]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!entry) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Entry not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const date = entry.created_at ? new Date(entry.created_at) : new Date();
  const formattedDate = date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formattedTime = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={Brand.text} />
        </Pressable>
        <View style={styles.headerRight}>
          <View style={styles.categoryChip}>
            <Ionicons name="journal-outline" size={14} color={Brand.text} />
            <Text style={styles.categoryText}>{entry.category}</Text>
          </View>
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Date */}
        <Text style={styles.date}>{formattedDate}</Text>
        <Text style={styles.time}>{formattedTime}</Text>

        {/* Transcription */}
        <Text style={styles.transcription}>{entry.transcription}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -Spacing.sm,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    backgroundColor: Brand.card,
    borderWidth: 1,
    borderColor: Brand.border,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  categoryText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.text,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing['3xl'],
  },
  date: {
    fontFamily: Typography.header.bold,
    fontSize: Typography.size.xl,
    color: Brand.text,
    marginBottom: Spacing.xs,
  },
  time: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    marginBottom: Spacing.xl,
  },
  transcription: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.lg,
    color: Brand.text,
    lineHeight: 28,
  },
});
