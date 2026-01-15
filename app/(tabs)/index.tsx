import { useCallback, useState, useRef, useMemo, useEffect } from 'react';
import { View, Text, StyleSheet, Dimensions, Pressable, ScrollView, TouchableOpacity } from 'react-native';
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
  makeMutable,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Brand, Typography, Spacing, BorderRadius, Colors } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { Sentry } from '@/lib/sentry';
import { useFocusEffect } from '@react-navigation/native';
import Orb from '@/components/Orb';
import LivingBorder from '@/components/LivingBorder';
import ShimmeringText from '@/components/ShimmeringText';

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
  sentiment_emotions: { emotion: string; confidence: number }[] | null;
}

interface EntryCardProps {
  entry: DiaryEntry;
  index: number;
  scrollY: SharedValue<number>;
  onPress: () => void;
}

type TimeFilter = 'week' | 'month';

interface Period {
  label: string;
  start: Date;
  end: Date;
}

// ============================================================================
// DATE HELPERS
// ============================================================================

function getStartOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday start
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getEndOfWeek(date: Date): Date {
  const start = getStartOfWeek(date);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return end;
}

function getStartOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
}

function getEndOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

function formatWeekLabel(start: Date, end: Date): string {
  const startMonth = start.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
  const endMonth = end.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();

  if (startMonth === endMonth) {
    return `${startMonth} ${start.getDate()}-${end.getDate()}`;
  }
  return `${startMonth} ${start.getDate()}-${endMonth} ${end.getDate()}`;
}

function formatMonthLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long' }).toUpperCase();
}

function generatePeriods(filter: TimeFilter, count: number = 5): Period[] {
  const periods: Period[] = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    if (filter === 'week') {
      const weekStart = getStartOfWeek(now);
      weekStart.setDate(weekStart.getDate() - i * 7);
      const weekEnd = getEndOfWeek(weekStart);
      periods.push({
        label: formatWeekLabel(weekStart, weekEnd),
        start: weekStart,
        end: weekEnd,
      });
    } else {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      periods.push({
        label: formatMonthLabel(monthDate),
        start: getStartOfMonth(monthDate),
        end: getEndOfMonth(monthDate),
      });
    }
  }

  return periods;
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

interface TimeFilterHeaderProps {
  filter: TimeFilter;
  onFilterChange: (filter: TimeFilter) => void;
  periods: Period[];
  selectedPeriodIndex: number;
  onPeriodSelect: (index: number) => void;
}

function TimeFilterHeader({
  filter,
  onFilterChange,
  periods,
  selectedPeriodIndex,
  onPeriodSelect,
}: TimeFilterHeaderProps) {
  const periodScrollRef = useRef<ScrollView>(null);

  const toggleFilter = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onFilterChange(filter === 'week' ? 'month' : 'week');
  }, [filter, onFilterChange]);

  const handlePeriodSelect = useCallback((index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPeriodSelect(index);
  }, [onPeriodSelect]);

  return (
    <View style={styles.filterContainer}>
      {/* Filter toggle */}
      <TouchableOpacity
        onPress={toggleFilter}
        style={styles.filterToggle}
        activeOpacity={0.7}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={styles.filterToggleText}>
          {filter === 'week' ? 'Weekly' : 'Monthly'}
        </Text>
        <Ionicons name="chevron-down" size={14} color={Brand.text} />
      </TouchableOpacity>

      {/* Period tabs */}
      <View style={styles.periodsWrapper}>
        <ScrollView
          ref={periodScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.periodsContainer}
        >
          {periods.map((period, index) => (
            <TouchableOpacity
              key={period.label}
              onPress={() => handlePeriodSelect(index)}
              activeOpacity={0.7}
              style={[
                styles.periodTab,
                selectedPeriodIndex === index && styles.periodTabActive,
              ]}
            >
              <Text
                style={[
                  styles.periodTabText,
                  selectedPeriodIndex === index && styles.periodTabTextActive,
                ]}
              >
                {period.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

// ============================================================================
// INSIGHT SUMMARY COMPONENT
// ============================================================================

interface InsightSummaryProps {
  periodStart: Date;
  periodEnd: Date;
  filterType: TimeFilter;
  entryCount: number;
  cache: Record<string, string>;
  onCacheUpdate: (key: string, value: string) => void;
}

function getCacheKey(filterType: TimeFilter, start: Date): string {
  return `insight-${filterType}-${start.toISOString().slice(0, 10)}`;
}

function InsightSummary({
  periodStart,
  periodEnd,
  filterType,
  entryCount,
  cache,
  onCacheUpdate,
}: InsightSummaryProps) {
  const [insight, setInsight] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const fetchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  const fetchInsight = useCallback(async () => {
    const cacheKey = getCacheKey(filterType, periodStart);

    // Check cache first
    if (cache[cacheKey]) {
      setInsight(cache[cacheKey]);
      setLoading(false);
      return;
    }

    // No entries in period - show fallback immediately
    if (entryCount === 0) {
      const fallbackText = 'No entries in this period yet.';
      setInsight(fallbackText);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('generate-insight', {
        body: {
          period_start: periodStart.toISOString(),
          period_end: periodEnd.toISOString(),
        },
      });

      // Check if still mounted before updating state
      if (!isMountedRef.current) return;

      if (error) throw error;

      const insightText = data?.insight || 'Unable to generate insight.';
      setInsight(insightText);
      onCacheUpdate(cacheKey, insightText);
    } catch (err) {
      if (!isMountedRef.current) return;
      Sentry.captureException(err, {
        tags: { component: 'InsightSummary', action: 'fetch_insight' },
      });
      setInsight('Unable to load insight.');
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, [periodStart, periodEnd, filterType, entryCount, cache, onCacheUpdate]);

  useEffect(() => {
    isMountedRef.current = true;

    // Debounce: wait 300ms before fetching to handle rapid switching
    if (fetchTimeoutRef.current) {
      clearTimeout(fetchTimeoutRef.current);
    }

    fetchTimeoutRef.current = setTimeout(() => {
      fetchInsight();
    }, 300);

    return () => {
      isMountedRef.current = false;
      if (fetchTimeoutRef.current) {
        clearTimeout(fetchTimeoutRef.current);
      }
    };
  }, [fetchInsight]);

  return (
    <View style={styles.insightContainer}>
      {loading ? (
        <ShimmeringText
          text="Loading your reflection..."
          fontSize={14}
          color={Brand.textMuted}
          shimmerColor={Brand.text}
          duration={1500}
        />
      ) : (
        <Text style={styles.insightText} numberOfLines={4}>
          {insight}
        </Text>
      )}
    </View>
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

// Helper to format emotions - returns top 3 sorted by confidence
function formatEmotions(
  emotions: { emotion: string; confidence: number }[] | null,
  fallbackLabel: string | null
): string {
  if (!emotions || emotions.length === 0) {
    // Fallback to sentiment label
    return fallbackLabel
      ? fallbackLabel.charAt(0).toUpperCase() + fallbackLabel.slice(1)
      : 'Neutral';
  }

  // Sort by confidence and take top 3
  const topEmotions = [...emotions]
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 3)
    .map(e => e.emotion.toLowerCase());

  return topEmotions.join(', ');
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
  const emotionsDisplay = formatEmotions(entry.sentiment_emotions, entry.sentiment_label);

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
      {/* Top row: date + emotions */}
      <View style={styles.topRow}>
        <Text style={styles.dateText}>{relativeTime}</Text>
        <Text style={styles.emotionsText}>{emotionsDisplay}</Text>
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
  const previousYearRef = useRef<number | null>(null);

  // Time filter state
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('week');
  const [selectedPeriodIndex, setSelectedPeriodIndex] = useState(0);

  // Insight cache to avoid duplicate API calls
  const [insightCache, setInsightCache] = useState<Record<string, string>>({});

  const handleInsightCacheUpdate = useCallback((key: string, value: string) => {
    setInsightCache(prev => ({ ...prev, [key]: value }));
  }, []);

  // Generate periods based on filter type
  const periods = useMemo(() => generatePeriods(timeFilter, 5), [timeFilter]);

  // Filter entries by selected period
  const filteredEntries = useMemo(() => {
    if (periods.length === 0) return entries;

    const selectedPeriod = periods[selectedPeriodIndex];
    if (!selectedPeriod) return entries;

    return entries.filter(e => {
      if (!e.created_at) return false;
      const entryDate = new Date(e.created_at);
      return entryDate >= selectedPeriod.start && entryDate <= selectedPeriod.end;
    });
  }, [entries, periods, selectedPeriodIndex]);

  // Reset period selection when filter changes
  const handleFilterChange = useCallback((newFilter: TimeFilter) => {
    setTimeFilter(newFilter);
    setSelectedPeriodIndex(0);
  }, []);

  const scrollY = useSharedValue(0);
  const lastScrollY = useSharedValue(0);
  const orbIntensity = useMemo(() => makeMutable(0), []);

  // Trigger haptic on JS thread
  const triggerHaptic = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  // Update year based on active entry
  const updateYear = useCallback((index: number) => {
    if (index >= 0 && index < filteredEntries.length && filteredEntries[index].created_at) {
      const entryYear = new Date(filteredEntries[index].created_at).getFullYear();
      if (entryYear !== previousYearRef.current) {
        setCurrentYear(entryYear);
        previousYearRef.current = entryYear;
      }
    }
  }, [filteredEntries]);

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

      const entriesResult = await supabase
        .from('diary_entries')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      if (entriesResult.error) {
        Sentry.captureException(entriesResult.error, {
          tags: { screen: 'home', action: 'fetch_entries' },
        });
      } else if (entriesResult.data) {
        // Cast to DiaryEntry[] since database returns Json type for sentiment_emotions
        setEntries(entriesResult.data as DiaryEntry[]);
        // Set initial year from first entry
        if (entriesResult.data.length > 0 && entriesResult.data[0].created_at) {
          const firstYear = new Date(entriesResult.data[0].created_at).getFullYear();
          setCurrentYear(firstYear);
          previousYearRef.current = firstYear;
        }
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

  // Get the currently selected period for InsightSummary
  const selectedPeriod = periods[selectedPeriodIndex];

  // Dynamic padding: top positions first item at slot, bottom allows last item to reach center
  const contentPadding = {
    paddingTop: SCREEN_HEIGHT * 0.02,
    paddingBottom: SCREEN_HEIGHT * 0.5,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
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
        {/* Time filter in header */}
        {entries.length > 0 && (
          <TimeFilterHeader
            filter={timeFilter}
            onFilterChange={handleFilterChange}
            periods={periods}
            selectedPeriodIndex={selectedPeriodIndex}
            onPeriodSelect={setSelectedPeriodIndex}
          />
        )}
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
      ) : filteredEntries.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.message}>No entries this period</Text>
          <Text style={styles.submessage}>
            Try selecting a different time period
          </Text>
        </View>
      ) : (
        <>
          {/* Dynamic insight summary */}
          {selectedPeriod && (
            <InsightSummary
              periodStart={selectedPeriod.start}
              periodEnd={selectedPeriod.end}
              filterType={timeFilter}
              entryCount={filteredEntries.length}
              cache={insightCache}
              onCacheUpdate={handleInsightCacheUpdate}
            />
          )}
          <Animated.ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, contentPadding]}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_TOTAL}
          decelerationRate="fast"
        >
          {filteredEntries.map((entry, index) => (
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
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    zIndex: 10,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  filterContainer: {
    marginTop: Spacing.sm,
  },
  filterToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: Spacing.sm,
  },
  filterToggleText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
    color: Brand.text,
  },
  periodsWrapper: {
    marginHorizontal: -Spacing.lg,
  },
  periodsContainer: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  periodTab: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
  },
  periodTabActive: {
    backgroundColor: Brand.card,
  },
  periodTabText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    letterSpacing: 0.3,
  },
  periodTabTextActive: {
    color: Brand.text,
  },
  insightContainer: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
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
  emotionsText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    maxWidth: '50%',
    textAlign: 'right',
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
