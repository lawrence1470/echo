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
import MiniOrb from '@/components/MiniOrb';
import QuickActionSheet from '@/components/QuickActionSheet';
import LivingBorder from '@/components/LivingBorder';
import ShimmeringText from '@/components/ShimmeringText';
import Svg, { Circle } from 'react-native-svg';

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
  duration_ms: number | null;
}

interface EntryCardProps {
  entry: DiaryEntry;
  index: number;
  scrollY: SharedValue<number>;
  onPress: () => void;
  goalMinutes: number | null;
}

type TimeFilter = 'week' | 'month';

interface Period {
  label: string;
  start: Date;
  end: Date;
  entryCount: number;
  daysWithEntries: number;
  totalDays: number;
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

interface BasePeriod {
  label: string;
  start: Date;
  end: Date;
}

function generateBasePeriods(filter: TimeFilter, count: number = 5): BasePeriod[] {
  const periods: BasePeriod[] = [];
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

function getEntryStatsInPeriod(entries: DiaryEntry[], start: Date, end: Date): { count: number; uniqueDays: number } {
  const entriesInPeriod = entries.filter(e => {
    if (!e.created_at) return false;
    const entryDate = new Date(e.created_at);
    return entryDate >= start && entryDate <= end;
  });

  // Count unique days with entries
  const uniqueDays = new Set(
    entriesInPeriod.map(e => {
      const d = new Date(e.created_at!);
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    })
  ).size;

  return { count: entriesInPeriod.length, uniqueDays };
}

function getDaysInPeriod(start: Date, end: Date): number {
  const diffTime = Math.abs(end.getTime() - start.getTime());
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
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

interface ProgressRingProps {
  progress: number; // 0 to 1
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
}

function ProgressRing({
  progress,
  size = 18,
  strokeWidth = 2.5,
  color = Colors.gray[600],
  backgroundColor = Colors.gray[200],
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - Math.min(Math.max(progress, 0), 1));

  return (
    <Svg width={size} height={size}>
      {/* Background circle */}
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={backgroundColor}
        strokeWidth={strokeWidth}
        fill="none"
      />
      {/* Progress arc */}
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        rotation={-90}
        origin={`${size / 2}, ${size / 2}`}
      />
    </Svg>
  );
}

interface TimeFilterHeaderProps {
  filter: TimeFilter;
  onFilterChange: (filter: TimeFilter) => void;
  periods: Period[];
  selectedPeriodIndex: number;
  onPeriodSelect: (index: number) => void;
}

const SEGMENT_WIDTH = 70;
const SEGMENT_PADDING = 3;

function TimeFilterHeader({
  filter,
  onFilterChange,
  periods,
  selectedPeriodIndex,
  onPeriodSelect,
}: TimeFilterHeaderProps) {
  const periodScrollRef = useRef<ScrollView>(null);

  // Animated position for the sliding indicator
  const indicatorPosition = useSharedValue(filter === 'week' ? 0 : 1);

  // Update animation when filter changes
  useEffect(() => {
    indicatorPosition.value = withSpring(filter === 'week' ? 0 : 1, {
      damping: 20,
      stiffness: 300,
    });
  }, [filter]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorPosition.value * SEGMENT_WIDTH }],
  }));

  const handleFilterSelect = useCallback((newFilter: TimeFilter) => {
    if (newFilter !== filter) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onFilterChange(newFilter);
    }
  }, [filter, onFilterChange]);

  const handlePeriodSelect = useCallback((index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPeriodSelect(index);
  }, [onPeriodSelect]);

  // Animated text colors
  const weekTextStyle = useAnimatedStyle(() => ({
    color: interpolate(
      indicatorPosition.value,
      [0, 1],
      [1, 0]
    ) === 1 ? Colors.gray[800] : Colors.gray[500],
  }));

  const monthTextStyle = useAnimatedStyle(() => ({
    color: interpolate(
      indicatorPosition.value,
      [0, 1],
      [0, 1]
    ) === 1 ? Colors.gray[800] : Colors.gray[500],
  }));

  return (
    <View style={styles.filterContainer}>
      {/* Segmented control for Week/Month */}
      <View style={styles.segmentedControl}>
        {/* Sliding indicator */}
        <Animated.View style={[styles.segmentIndicator, indicatorStyle]} />

        <Pressable
          onPress={() => handleFilterSelect('week')}
          style={styles.segmentButton}
        >
          <Animated.Text style={[styles.segmentButtonText, weekTextStyle]}>
            Week
          </Animated.Text>
        </Pressable>
        <Pressable
          onPress={() => handleFilterSelect('month')}
          style={styles.segmentButton}
        >
          <Animated.Text style={[styles.segmentButtonText, monthTextStyle]}>
            Month
          </Animated.Text>
        </Pressable>
      </View>

      {/* Period tabs */}
      <View style={styles.periodsWrapper}>
        <ScrollView
          ref={periodScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.periodsContainer}
        >
          {periods.map((period, index) => {
            const isSelected = selectedPeriodIndex === index;
            const isEmpty = period.entryCount === 0;
            const progress = period.totalDays > 0 ? period.daysWithEntries / period.totalDays : 0;
            return (
              <TouchableOpacity
                key={period.label}
                onPress={() => handlePeriodSelect(index)}
                activeOpacity={0.7}
                style={[
                  styles.periodTab,
                  isSelected && styles.periodTabActive,
                  isEmpty && !isSelected && styles.periodTabEmpty,
                ]}
              >
                <View style={styles.periodTabContent}>
                  <ProgressRing
                    progress={progress}
                    size={16}
                    strokeWidth={2}
                    color={isSelected ? Colors.gray[50] : (isEmpty ? Colors.gray[300] : Colors.gray[500])}
                    backgroundColor={isSelected ? 'rgba(255,255,255,0.3)' : Colors.gray[200]}
                  />
                  <Text
                    style={[
                      styles.periodTabText,
                      isSelected && styles.periodTabTextActive,
                      isEmpty && !isSelected && styles.periodTabTextEmpty,
                    ]}
                  >
                    {period.label}
                    {period.entryCount > 0 && (
                      <Text style={isSelected ? styles.periodCountActive : styles.periodCount}>
                        {' · '}{period.entryCount}
                      </Text>
                    )}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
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
    <View style={styles.insightCard}>
      <View style={styles.insightHeader}>
        <Ionicons name="sparkles" size={14} color={Brand.textMuted} />
        <Text style={styles.insightLabel}>Reflection</Text>
      </View>
      {loading ? (
        <ShimmeringText
          text="Generating your reflection..."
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

function EntryCard({ entry, index, scrollY, onPress, goalMinutes }: EntryCardProps) {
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

  // Calculate progress towards goal
  const durationMinutes = entry.duration_ms ? entry.duration_ms / 1000 / 60 : 0;
  const goalProgress = goalMinutes && goalMinutes > 0
    ? Math.min(durationMinutes / goalMinutes, 1)
    : null;
  const metGoal = goalProgress !== null && goalProgress >= 1;

  return (
    <AnimatedPressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[styles.card, animatedStyle]}
    >
      {/* Progress ring - top right corner */}
      {goalProgress !== null && (
        <View style={styles.goalProgress}>
          <ProgressRing
            progress={goalProgress}
            size={24}
            strokeWidth={2.5}
            color={metGoal ? Colors.gray[700] : Colors.gray[400]}
            backgroundColor={Colors.gray[200]}
          />
          {metGoal && (
            <View style={styles.goalCheckmark}>
              <Ionicons name="checkmark" size={11} color={Colors.gray[700]} />
            </View>
          )}
        </View>
      )}

      {/* Top row: date + emotions */}
      <View style={styles.topRow}>
        <Text style={styles.dateText}>{relativeTime}</Text>
        <Text style={styles.emotionsText} numberOfLines={1}>{emotionsDisplay}</Text>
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
  const [goalMinutes, setGoalMinutes] = useState<number | null>(null);

  // Time filter state
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('week');
  const [selectedPeriodIndex, setSelectedPeriodIndex] = useState(0);

  // Quick action sheet state
  const [showQuickActions, setShowQuickActions] = useState(false);

  // Quick actions configuration
  const quickActions = useMemo(() => [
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
  ], [router]);

  // Insight cache to avoid duplicate API calls
  const [insightCache, setInsightCache] = useState<Record<string, string>>({});

  const handleInsightCacheUpdate = useCallback((key: string, value: string) => {
    setInsightCache(prev => ({ ...prev, [key]: value }));
  }, []);

  // Generate periods based on filter type with entry counts and progress
  const periods = useMemo(() => {
    const basePeriods = generateBasePeriods(timeFilter, 5);
    return basePeriods.map(p => {
      const stats = getEntryStatsInPeriod(entries, p.start, p.end);
      const totalDays = timeFilter === 'week' ? 7 : getDaysInPeriod(p.start, p.end);
      return {
        ...p,
        entryCount: stats.count,
        daysWithEntries: stats.uniqueDays,
        totalDays,
      };
    });
  }, [timeFilter, entries]);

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
  const orbIntensity = useMemo(() => makeMutable(0.15), []); // Base intensity for ambient animation
  const entryPulse = useSharedValue(0); // Pulse effect when switching entries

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

  // Haptic feedback, year update, and orb pulse when active item changes
  useAnimatedReaction(
    () => Math.round(scrollY.value / ITEM_TOTAL),
    (current, previous) => {
      if (current !== previous && current >= 0) {
        runOnJS(triggerHaptic)();
        runOnJS(updateYear)(current);
        // Pulse the orb when switching entries
        entryPulse.value = 0.5;
        entryPulse.value = withTiming(0, {
          duration: 500,
          easing: Easing.out(Easing.cubic),
        });
      }
    },
    [updateYear]
  );

  const BASE_INTENSITY = 0.15; // Ambient breathing intensity

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const currentY = event.contentOffset.y;
      const velocity = Math.abs(currentY - lastScrollY.value);

      // Map velocity to intensity (0-1 range)
      // Higher velocity = more intense orb animation
      const scrollIntensity = Math.min(velocity / 15, 1);

      // Combine base + scroll + entry pulse for total intensity
      const targetIntensity = Math.min(BASE_INTENSITY + scrollIntensity + entryPulse.value, 1);

      // Smooth transition to target intensity
      orbIntensity.value = withTiming(targetIntensity, {
        duration: 100,
        easing: Easing.out(Easing.quad),
      });

      scrollY.value = currentY;
      lastScrollY.value = currentY;
    },
    onEndDrag: () => {
      // Fade back to base intensity when scroll ends
      orbIntensity.value = withTiming(BASE_INTENSITY + entryPulse.value, {
        duration: 400,
        easing: Easing.out(Easing.cubic),
      });
    },
    onMomentumEnd: () => {
      // Fade back to base intensity after momentum
      orbIntensity.value = withTiming(BASE_INTENSITY, {
        duration: 600,
        easing: Easing.out(Easing.cubic),
      });
    },
  });

  const fetchEntries = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Fetch entries and user goal in parallel
      const [entriesResult, goalResult] = await Promise.all([
        supabase
          .from('diary_entries')
          .select('*')
          .eq('user_id', session.user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('user_goals')
          .select('minutes_per_session')
          .eq('user_id', session.user.id)
          .single(),
      ]);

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

      // Set user's goal (null if not set or error)
      if (goalResult.data?.minutes_per_session) {
        setGoalMinutes(goalResult.data.minutes_per_session);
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

  // Content padding: 35% of screen height allows scrolling without excessive empty space
  // (Original 50% was too much, ITEM_TOTAL was too little)
  const contentPadding = {
    paddingTop: SCREEN_HEIGHT * 0.02,
    paddingBottom: filteredEntries.length > 0 ? SCREEN_HEIGHT * 0.35 : Spacing.xl,
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>Entries</Text>
            {currentYear && (
              <View style={styles.yearContainer}>
                <YearIndicator year={currentYear} />
              </View>
            )}
          </View>
        </View>
        {/* MiniOrb - absolute positioned top right */}
        <View style={styles.miniOrbContainer}>
          <MiniOrb
            size={64}
            onPress={() => setShowQuickActions(true)}
            animated={true}
          />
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
        <Animated.ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, contentPadding]}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          snapToInterval={ITEM_TOTAL}
          decelerationRate="fast"
        >
          {/* Insight card at top of list */}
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
          {filteredEntries.map((entry, index) => (
            <View key={entry.id} style={styles.itemWrapper}>
              <EntryCard
                entry={entry}
                index={index}
                scrollY={scrollY}
                onPress={() => handleEntryPress(entry.id)}
                goalMinutes={goalMinutes}
              />
            </View>
          ))}
        </Animated.ScrollView>
      )}

      {/* Quick Action Sheet */}
      <QuickActionSheet
        visible={showQuickActions}
        onClose={() => setShowQuickActions(false)}
        actions={quickActions}
      />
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
    position: 'relative',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
    zIndex: 10,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  miniOrbContainer: {
    position: 'absolute',
    top: Spacing.xs,
    right: Spacing.md,
    zIndex: 20,
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontFamily: Typography.header.bold,
    fontSize: 28,
    color: Colors.gray[900],
    letterSpacing: -0.5,
  },
  yearContainer: {
    marginTop: 2,
  },
  year: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.lg,
    color: Brand.textMuted,
  },
  filterContainer: {
    marginTop: Spacing.md,
  },
  segmentedControl: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    backgroundColor: Colors.gray[200],
    borderRadius: BorderRadius.md,
    padding: SEGMENT_PADDING,
    marginBottom: Spacing.sm,
    position: 'relative',
  },
  segmentIndicator: {
    position: 'absolute',
    top: SEGMENT_PADDING,
    left: SEGMENT_PADDING,
    width: SEGMENT_WIDTH,
    height: 32,
    backgroundColor: Colors.gray[50],
    borderRadius: BorderRadius.sm,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentButton: {
    width: SEGMENT_WIDTH,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  segmentButtonText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.sm,
  },
  periodsWrapper: {
    marginHorizontal: -Spacing.lg,
  },
  periodsContainer: {
    flexDirection: 'row',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.lg,
  },
  periodTab: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    minHeight: 36,
    justifyContent: 'center',
  },
  periodTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  periodTabActive: {
    backgroundColor: Brand.accent,
  },
  periodTabText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    letterSpacing: 0.3,
  },
  periodTabTextActive: {
    color: Colors.gray[50],
  },
  periodTabEmpty: {
    opacity: 0.5,
  },
  periodTabTextEmpty: {
    color: Colors.gray[400],
  },
  periodCount: {
    fontFamily: Typography.mono.regular,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
  },
  periodCountActive: {
    fontFamily: Typography.mono.regular,
    fontSize: Typography.size.xs,
    color: Colors.gray[50],
  },
  insightCard: {
    backgroundColor: Brand.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  insightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.xs,
  },
  insightLabel: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Brand.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  insightText: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.sm,
    color: Brand.textSecondary,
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
  goalProgress: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalCheckmark: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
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
    flex: 1,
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
