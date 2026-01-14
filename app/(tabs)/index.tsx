import { useCallback, useState, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Animated, {
  SharedValue,
  useSharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useAnimatedReaction,
  interpolate,
  Extrapolation,
  withSpring,
  withTiming,
  Easing,
  runOnJS,
  WithSpringConfig,
  FadeIn,
  FadeOut,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { Sentry } from '@/lib/sentry';
import { useFocusEffect } from '@react-navigation/native';
import Orb from '@/components/Orb';
import LivingBorder from '@/components/LivingBorder';
import { makeMutable } from 'react-native-reanimated';

// ============================================================================
// LAYOUT CONSTANTS
// ============================================================================

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const ITEM_HEIGHT = 110;
const ITEM_MARGIN = 8;
const ITEM_TOTAL = ITEM_HEIGHT + ITEM_MARGIN * 2;
const SLOT_POSITION = SCREEN_HEIGHT * 0.12; // Center "slot" position

// ============================================================================
// ANIMATION CONFIG
// ============================================================================

const ANIMATION = {
  // Scale values: [centered, 1 away, 2+ away]
  scale: {
    input: [0, ITEM_TOTAL, ITEM_TOTAL * 2],
    output: [1, 0.88, 0.78],
  },
  // Opacity values: [centered, 1 away, 2+ away]
  opacity: {
    input: [0, ITEM_TOTAL, ITEM_TOTAL * 2],
    output: [1, 0.5, 0.25],
  },
  // Border highlight: [centered, away]
  border: {
    input: [0, ITEM_TOTAL * 0.5],
    output: [2, 1],
  },
  // Press animation
  press: {
    scale: 0.96,
    spring: { damping: 15, stiffness: 400 } as WithSpringConfig,
  },
} as const;

// ============================================================================
// TYPES
// ============================================================================

interface DiaryEntry {
  id: string;
  title: string | null;
  transcription: string | null;
  category: string | null;
  created_at: string | null;
  sentiment_score: number | null;
  sentiment_label: string | null;
}

interface EntryCardProps {
  entry: DiaryEntry;
  index: number;
  scrollY: SharedValue<number>;
  onPress: () => void;
}

// ============================================================================
// COMPONENTS
// ============================================================================

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface YearIndicatorProps {
  year: number;
}

function YearIndicator({ year }: YearIndicatorProps) {
  // Simple fade animation for year changes - avoids complex worklet serialization issues
  return (
    <Animated.Text
      key={year}
      entering={FadeIn.duration(300)}
      exiting={FadeOut.duration(200)}
      style={styles.year}
    >
      {year}
    </Animated.Text>
  );
}

// Helper to format relative time like "2H AGO", "1D", "JAN 5"
function formatRelativeTime(dateString: string | null): string {
  if (!dateString) return '';

  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) {
    return `${diffMins}M AGO`;
  } else if (diffHours < 24) {
    return `${diffHours}H AGO`;
  } else if (diffDays < 7) {
    return `${diffDays}D AGO`;
  } else {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
  }
}

// Helper to format time of day
function formatTimeOfDay(dateString: string | null): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

function EntryCard({ entry, index, scrollY, onPress }: EntryCardProps) {
  const pressed = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    const itemPosition = index * ITEM_TOTAL;
    const distance = Math.abs(itemPosition - scrollY.value);

    const scale = interpolate(
      distance,
      ANIMATION.scale.input,
      ANIMATION.scale.output,
      Extrapolation.CLAMP
    );

    const opacity = interpolate(
      distance,
      ANIMATION.opacity.input,
      ANIMATION.opacity.output,
      Extrapolation.CLAMP
    );

    return {
      transform: [{ scale: scale * pressed.value }],
      opacity,
    };
  });

  // Use title if available, otherwise fallback to transcription preview
  const title = entry.title || 'Untitled Entry';

  // Check if this card is the active/centered one
  const isActive = useCallback(() => {
    const itemPosition = index * ITEM_TOTAL;
    const distance = Math.abs(itemPosition - scrollY.value);
    return distance < ITEM_TOTAL * 0.5;
  }, [index]);

  const handlePressIn = useCallback(() => {
    if (!isActive()) return;
    pressed.value = withSpring(ANIMATION.press.scale, ANIMATION.press.spring);
  }, [isActive]);

  const handlePressOut = useCallback(() => {
    pressed.value = withSpring(1, ANIMATION.press.spring);
  }, []);

  const handlePress = useCallback(() => {
    if (!isActive()) return;
    onPress();
  }, [isActive, onPress]);

  // Format data for display
  const relativeTime = formatRelativeTime(entry.created_at);
  const timeOfDay = formatTimeOfDay(entry.created_at);
  const sentimentLabel = entry.sentiment_label || 'neutral';
  const sentimentDisplay = sentimentLabel.charAt(0).toUpperCase() + sentimentLabel.slice(1);

  // Get word count from transcription
  const wordCount = entry.transcription
    ? entry.transcription.split(/\s+/).filter(Boolean).length
    : 0;

  return (
    <AnimatedPressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[styles.card, animatedStyle]}
    >
      {/* Top row: date + sentiment */}
      <View style={styles.topRow}>
        <Text style={styles.dateText}>{relativeTime}</Text>
        <View style={styles.sentimentBadge}>
          <View style={styles.sentimentDot} />
          <Text style={styles.sentimentLabel}>{sentimentDisplay}</Text>
        </View>
      </View>

      {/* Title */}
      <Text style={styles.cardTitle} numberOfLines={2}>{title}</Text>

      {/* Meta info row */}
      <View style={styles.metaRow}>
        <Ionicons name="time-outline" size={13} color={Brand.textMuted} />
        <Text style={styles.metaText}>{timeOfDay}</Text>
        <Text style={styles.metaDot}>·</Text>
        <Text style={styles.metaAccent}>{wordCount} words</Text>
        {entry.category && (
          <>
            <Text style={styles.metaDot}>·</Text>
            <Text style={styles.metaText}>{entry.category}</Text>
          </>
        )}
      </View>
    </AnimatedPressable>
  );
}

// ============================================================================
// MAIN SCREEN
// ============================================================================

export default function EntriesScreen() {
  const router = useRouter();
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentYear, setCurrentYear] = useState<number | null>(null);
  const [weeklyInsight, setWeeklyInsight] = useState<string | null>(null);
  const previousYearRef = useRef<number | null>(null);

  const scrollY = useSharedValue(0);
  const lastScrollY = useSharedValue(0);
  const orbIntensity = useMemo(() => makeMutable(0), []);

  // Trigger haptic on JS thread
  const triggerHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // Update year based on active entry
  const updateYear = useCallback((index: number) => {
    if (index >= 0 && index < entries.length && entries[index].created_at) {
      const entryYear = new Date(entries[index].created_at).getFullYear();
      if (entryYear !== previousYearRef.current) {
        setCurrentYear(entryYear);
        previousYearRef.current = entryYear;
      }
    }
  }, [entries]);

  // Haptic feedback and year update when active item changes
  useAnimatedReaction(
    () => Math.round(scrollY.value / ITEM_TOTAL),
    (current, previous) => {
      if (current !== previous && current >= 0) {
        runOnJS(triggerHaptic)();
        runOnJS(updateYear)(current);
      }
    },
    [updateYear]
  );

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const currentY = event.contentOffset.y;
      const velocity = Math.abs(currentY - lastScrollY.value);

      // Map velocity to intensity (0-1 range)
      // Higher velocity = more intense orb animation
      const targetIntensity = Math.min(velocity / 15, 1);

      // Smooth transition to target intensity
      orbIntensity.value = withTiming(targetIntensity, {
        duration: 100,
        easing: Easing.out(Easing.quad),
      });

      scrollY.value = currentY;
      lastScrollY.value = currentY;
    },
    onEndDrag: () => {
      // Smooth fade out when scroll ends
      orbIntensity.value = withTiming(0, {
        duration: 400,
        easing: Easing.out(Easing.cubic),
      });
    },
    onMomentumEnd: () => {
      // Smooth fade out after momentum
      orbIntensity.value = withTiming(0, {
        duration: 600,
        easing: Easing.out(Easing.cubic),
      });
    },
  });

  const fetchEntries = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Fetch entries and insight in parallel
      const [entriesResult, insightResult] = await Promise.all([
        supabase
          .from('diary_entries')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('user_insights')
          .select('insight_text')
          .eq('user_id', session.user.id)
          .single(),
      ]);

      if (entriesResult.error) {
        Sentry.captureException(entriesResult.error, {
          tags: { screen: 'home', action: 'fetch_entries' },
        });
      } else if (entriesResult.data) {
        setEntries(entriesResult.data);
        // Set initial year from first entry
        if (entriesResult.data.length > 0 && entriesResult.data[0].created_at) {
          const firstYear = new Date(entriesResult.data[0].created_at).getFullYear();
          setCurrentYear(firstYear);
          previousYearRef.current = firstYear;
        }
      }

      // Set insight if available (don't capture error for missing insight - expected for new users)
      if (!insightResult.error && insightResult.data?.insight_text) {
        setWeeklyInsight(insightResult.data.insight_text);
      }

      setLoading(false);
    } catch (error) {
      Sentry.captureException(error, {
        tags: { screen: 'home', action: 'fetch_entries' },
      });
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchEntries();
    }, [fetchEntries])
  );

  const handleEntryPress = useCallback((id: string) => {
    router.push(`/entry/${id}`);
  }, [router]);

  // Calculate stats for fallback
  const statsText = useMemo(() => {
    if (entries.length === 0) return '';

    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const entriesThisWeek = entries.filter(e =>
      e.created_at && new Date(e.created_at) >= weekAgo
    ).length;

    if (entriesThisWeek === 0) {
      return `${entries.length} total entries`;
    }
    return `${entriesThisWeek} ${entriesThisWeek === 1 ? 'entry' : 'entries'} this week`;
  }, [entries]);

  // Use weekly insight if available, otherwise fall back to stats
  const displayText = weeklyInsight || statsText;

  // Animated style for stats text - fades on scroll
  const statsAnimatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [0, ITEM_TOTAL * 0.5],
      [1, 0],
      Extrapolation.CLAMP
    );
    const translateY = interpolate(
      scrollY.value,
      [0, ITEM_TOTAL],
      [0, -20],
      Extrapolation.CLAMP
    );
    return {
      opacity,
      transform: [{ translateY }],
    };
  });

  // Dynamic padding: top positions first item at slot, bottom accounts for tab bar
  const TAB_BAR_HEIGHT = 100; // Approximate height of custom tab bar with notch
  const contentPadding = {
    paddingTop: SLOT_POSITION,
    paddingBottom: SLOT_POSITION + TAB_BAR_HEIGHT,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>Entries</Text>
          <View style={styles.yearContainer}>
            {currentYear && (
              <YearIndicator year={currentYear} />
            )}
          </View>
        </View>
        <View style={styles.headerOrbContainer}>
          <Orb size={64} intensity={orbIntensity} />
        </View>
      </View>
      <LivingBorder height={8} />

      {loading ? (
        <View style={styles.centered}>
          <Text style={styles.message}>Loading...</Text>
        </View>
      ) : entries.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.message}>No entries yet</Text>
          <Text style={styles.submessage}>
            Tap the mic button to record your first thought
          </Text>
        </View>
      ) : (
        <>
          {/* Weekly insight text that fades on scroll */}
          <Animated.View style={[styles.insightContainer, statsAnimatedStyle]}>
            <ScrollView
              style={styles.insightScroll}
              contentContainerStyle={styles.insightScrollContent}
              showsVerticalScrollIndicator={true}
              indicatorStyle="white"
            >
              <Text style={styles.insightText}>
                {displayText}
              </Text>
            </ScrollView>
          </Animated.View>
          <Animated.ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, contentPadding]}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_TOTAL}
          decelerationRate="fast"
        >
          {entries.map((entry, index) => (
            <View key={entry.id} style={styles.itemWrapper}>
              <EntryCard
                entry={entry}
                index={index}
                scrollY={scrollY}
                onPress={() => handleEntryPress(entry.id)}
              />
            </View>
          ))}
        </Animated.ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

// ============================================================================
// STYLES
// ============================================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Brand.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontFamily: Typography.header.bold,
    fontSize: Typography.size['2xl'],
    color: Colors.gray[900], // anti-flash-white for emphasis
  },
  yearContainer: {
    height: 32,
    overflow: 'hidden',
    marginTop: Spacing.xs,
  },
  year: {
    fontFamily: Typography.family.bold,
    fontSize: Typography.size.xl,
    color: Brand.text,
  },
  headerOrbContainer: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightContainer: {
    position: 'absolute',
    top: SCREEN_HEIGHT * 0.18,
    left: Spacing.xl,
    right: Spacing.xl,
    maxHeight: SCREEN_HEIGHT * 0.15,
    zIndex: 1,
  },
  insightScroll: {
    flex: 1,
  },
  insightScrollContent: {
    paddingBottom: Spacing.sm,
  },
  insightText: {
    textAlign: 'center',
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    lineHeight: 20,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
  },
  itemWrapper: {
    height: ITEM_TOTAL,
    justifyContent: 'center',
  },
  card: {
    height: ITEM_HEIGHT,
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
    justifyContent: 'center',
    gap: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    letterSpacing: 0.3,
  },
  sentimentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sentimentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Brand.accent,
    marginRight: 5,
  },
  sentimentLabel: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
  },
  cardTitle: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.base,
    color: Brand.text,
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  metaText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    marginLeft: 4,
  },
  metaDot: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textMuted,
    marginHorizontal: 6,
  },
  metaAccent: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.accent,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  message: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.lg,
    color: Brand.text,
    marginBottom: Spacing.sm,
  },
  submessage: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Brand.textMuted,
    textAlign: 'center',
  },
});
