import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Colors, Typography, Spacing, Brand } from '@/constants/theme';

interface DayData {
  date: string;
  score: number | null; // -1 to 1, null = no data
  entryCount: number;
}

interface MoodCalendarProps {
  data: DayData[];
  month: Date;
  onDayPress?: (date: string) => void;
  onMonthChange?: (direction: 'prev' | 'next') => void;
}

// Mood type based on score polarity
type MoodType = 'positive' | 'negative' | 'neutral' | 'none';

interface MoodStyle {
  backgroundColor: string;
  borderStyle: 'solid' | 'dashed';
  borderWidth: number;
  borderColor: string;
  moodType: MoodType;
  intensity: number; // 0-1 for indicator sizing
}

// Get mood type and style based on score polarity and intensity
function getMoodStyle(score: number | null, entryCount: number): MoodStyle {
  const noData: MoodStyle = {
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderWidth: 0,
    borderColor: 'transparent',
    moodType: 'none',
    intensity: 0,
  };

  if (score === null || entryCount === 0) return noData;

  const intensity = Math.abs(score);

  // Determine mood type based on score threshold
  // Neutral zone: -0.2 to +0.2
  let moodType: MoodType;
  if (score > 0.2) {
    moodType = 'positive';
  } else if (score < -0.2) {
    moodType = 'negative';
  } else {
    moodType = 'neutral';
  }

  // Map intensity to background opacity (subtle fills)
  // Stronger emotions = slightly darker fill
  let backgroundColor: string;
  if (intensity < 0.3) {
    backgroundColor = Colors.gray[100];
  } else if (intensity < 0.5) {
    backgroundColor = Colors.gray[200];
  } else if (intensity < 0.7) {
    backgroundColor = Colors.gray[200];
  } else {
    backgroundColor = Colors.gray[300];
  }

  // Neutral days get a subtle dashed border to distinguish them
  const isNeutral = moodType === 'neutral';

  return {
    backgroundColor,
    borderStyle: isNeutral ? 'dashed' : 'solid',
    borderWidth: isNeutral ? 1 : 0,
    borderColor: isNeutral ? Colors.gray[300] : 'transparent',
    moodType,
    intensity: Math.min(1, intensity * 1.2), // Slightly boost for visibility
  };
}

// Get days in month organized by weeks
function getCalendarGrid(month: Date): { date: Date; dayOfMonth: number; isCurrentMonth: boolean }[][] {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();

  const firstDay = new Date(year, monthIndex, 1);
  const lastDay = new Date(year, monthIndex + 1, 0);

  const startDayOfWeek = firstDay.getDay(); // 0 = Sunday
  const daysInMonth = lastDay.getDate();

  const weeks: { date: Date; dayOfMonth: number; isCurrentMonth: boolean }[][] = [];
  let currentWeek: { date: Date; dayOfMonth: number; isCurrentMonth: boolean }[] = [];

  // Fill in days from previous month
  const prevMonth = new Date(year, monthIndex, 0);
  const prevMonthDays = prevMonth.getDate();
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    currentWeek.push({
      date: new Date(year, monthIndex - 1, day),
      dayOfMonth: day,
      isCurrentMonth: false,
    });
  }

  // Fill in days of current month
  for (let day = 1; day <= daysInMonth; day++) {
    currentWeek.push({
      date: new Date(year, monthIndex, day),
      dayOfMonth: day,
      isCurrentMonth: true,
    });

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }

  // Fill in days from next month
  if (currentWeek.length > 0) {
    let nextDay = 1;
    while (currentWeek.length < 7) {
      currentWeek.push({
        date: new Date(year, monthIndex + 1, nextDay),
        dayOfMonth: nextDay,
        isCurrentMonth: false,
      });
      nextDay++;
    }
    weeks.push(currentWeek);
  }

  return weeks;
}

function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function formatDateKey(date: Date): string {
  return date.toISOString().split('T')[0];
}

// Mood indicator component - shows polarity via position
interface MoodIndicatorProps {
  moodType: MoodType;
  intensity: number;
}

function MoodIndicator({ moodType, intensity }: MoodIndicatorProps) {
  if (moodType === 'none') return null;

  // Base size scales with intensity (4-8px)
  const baseSize = 4 + intensity * 4;

  // Positive: top-right triangle (upward energy)
  if (moodType === 'positive') {
    return (
      <View
        style={[
          indicatorStyles.positiveIndicator,
          {
            borderRightWidth: baseSize,
            borderBottomWidth: baseSize,
          },
        ]}
      />
    );
  }

  // Negative: bottom-left triangle (weighted/heavy)
  if (moodType === 'negative') {
    return (
      <View
        style={[
          indicatorStyles.negativeIndicator,
          {
            borderLeftWidth: baseSize,
            borderTopWidth: baseSize,
          },
        ]}
      />
    );
  }

  // Neutral: small center dot
  if (moodType === 'neutral') {
    const dotSize = 3 + intensity * 2;
    return (
      <View
        style={[
          indicatorStyles.neutralIndicator,
          {
            width: dotSize,
            height: dotSize,
            borderRadius: dotSize / 2,
          },
        ]}
      />
    );
  }

  return null;
}

const indicatorStyles = StyleSheet.create({
  positiveIndicator: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderRightColor: Colors.gray[700],
    borderBottomColor: 'transparent',
    borderTopWidth: 0,
    borderLeftWidth: 0,
  },
  negativeIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftColor: Colors.gray[500],
    borderTopColor: 'transparent',
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  neutralIndicator: {
    position: 'absolute',
    top: 4,
    alignSelf: 'center',
    backgroundColor: Colors.gray[400],
  },
});

export function MoodCalendar({ data, month, onDayPress, onMonthChange }: MoodCalendarProps) {
  const CELL_SIZE = 40;
  const CELL_GAP = 6;

  // Create lookup map for day data
  const dataMap = useMemo(() => {
    const map = new Map<string, DayData>();
    data.forEach(d => map.set(d.date, d));
    return map;
  }, [data]);

  const weeks = useMemo(() => getCalendarGrid(month), [month]);
  const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const gridWidth = 7 * CELL_SIZE + 6 * CELL_GAP;

  // Check if today is in current month view
  const today = new Date();
  const isCurrentMonthView = today.getMonth() === month.getMonth() && today.getFullYear() === month.getFullYear();
  const todayKey = formatDateKey(today);

  return (
    <View style={styles.container}>
      {/* Month Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => onMonthChange?.('prev')}
          style={styles.navButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.navText}>‹</Text>
        </Pressable>
        <Text style={styles.monthTitle}>{formatMonthYear(month)}</Text>
        <Pressable
          onPress={() => onMonthChange?.('next')}
          style={styles.navButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.navText}>›</Text>
        </Pressable>
      </View>

      {/* Weekday Headers */}
      <View style={[styles.weekdayRow, { width: gridWidth }]}>
        {weekDays.map((day, i) => (
          <View key={i} style={[styles.weekdayCell, { width: CELL_SIZE }]}>
            <Text style={styles.weekdayText}>{day}</Text>
          </View>
        ))}
      </View>

      {/* Calendar Grid */}
      <View style={[styles.calendarGrid, { width: gridWidth }]}>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={styles.weekRow}>
            {week.map((day, dayIndex) => {
              const dateKey = formatDateKey(day.date);
              const dayData = dataMap.get(dateKey);
              const hasData = dayData && dayData.entryCount > 0;
              const isToday = dateKey === todayKey;
              const moodStyle = day.isCurrentMonth && hasData
                ? getMoodStyle(dayData?.score ?? null, dayData?.entryCount ?? 0)
                : getMoodStyle(null, 0);

              return (
                <Pressable
                  key={dateKey}
                  style={[
                    styles.dayCell,
                    {
                      width: CELL_SIZE,
                      height: CELL_SIZE,
                      marginRight: dayIndex < 6 ? CELL_GAP : 0,
                      backgroundColor: moodStyle.backgroundColor,
                      borderWidth: moodStyle.borderWidth,
                      borderColor: moodStyle.borderColor,
                      borderStyle: moodStyle.borderStyle,
                    },
                    isToday && styles.todayCell,
                    !day.isCurrentMonth && styles.otherMonthCell,
                  ]}
                  onPress={() => day.isCurrentMonth && onDayPress?.(dateKey)}
                >
                  {/* Mood polarity indicator */}
                  {hasData && day.isCurrentMonth && (
                    <MoodIndicator
                      moodType={moodStyle.moodType}
                      intensity={moodStyle.intensity}
                    />
                  )}
                  <Text
                    style={[
                      styles.dayNumber,
                      !day.isCurrentMonth && styles.dayNumberMuted,
                      hasData && day.isCurrentMonth && styles.dayNumberBold,
                      isToday && styles.todayText,
                    ]}
                  >
                    {day.dayOfMonth}
                  </Text>
                  {hasData && day.isCurrentMonth && (
                    <View style={styles.entryIndicator}>
                      <Text style={styles.entryCount}>{dayData?.entryCount}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={styles.legendBox}>
            <View style={[indicatorStyles.positiveIndicator, { borderRightWidth: 6, borderBottomWidth: 6 }]} />
          </View>
          <Text style={styles.legendLabel}>Positive</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendBox, { borderStyle: 'dashed', borderWidth: 1, borderColor: Colors.gray[300] }]}>
            <View style={[indicatorStyles.neutralIndicator, { width: 4, height: 4, borderRadius: 2, top: 3 }]} />
          </View>
          <Text style={styles.legendLabel}>Neutral</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendBox}>
            <View style={[indicatorStyles.negativeIndicator, { borderLeftWidth: 6, borderTopWidth: 6 }]} />
          </View>
          <Text style={styles.legendLabel}>Negative</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: Spacing.lg,
  },
  navButton: {
    padding: Spacing.xs,
  },
  navText: {
    fontSize: 28,
    color: Colors.gray[400],
    fontFamily: Typography.family.regular,
  },
  monthTitle: {
    fontFamily: Typography.family.semibold,
    fontSize: Typography.size.lg,
    color: Brand.text,
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
    justifyContent: 'space-between',
  },
  weekdayCell: {
    alignItems: 'center',
  },
  weekdayText: {
    fontFamily: Typography.family.medium,
    fontSize: Typography.size.xs,
    color: Colors.gray[400],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  calendarGrid: {
    gap: Spacing.xs,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  dayCell: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    position: 'relative',
  },
  todayCell: {
    borderWidth: 1.5,
    borderColor: Brand.text,
  },
  otherMonthCell: {
    opacity: 0.3,
  },
  dayNumber: {
    fontFamily: Typography.family.regular,
    fontSize: 13,
    color: Colors.gray[600],
  },
  dayNumberMuted: {
    color: Colors.gray[300],
  },
  dayNumberBold: {
    fontFamily: Typography.family.semibold,
    color: Brand.text,
  },
  todayText: {
    fontFamily: Typography.family.bold,
    color: Brand.text,
  },
  entryIndicator: {
    position: 'absolute',
    bottom: 3,
    backgroundColor: Brand.text,
    borderRadius: 6,
    minWidth: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  entryCount: {
    fontFamily: Typography.family.medium,
    fontSize: 8,
    color: Colors.white,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.lg,
    gap: Spacing.lg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  legendBox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    backgroundColor: Colors.gray[100],
    position: 'relative',
    overflow: 'hidden',
  },
  legendLabel: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.xs,
    color: Colors.gray[500],
  },
});
