import { createContext, useContext, ReactNode, useEffect } from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useDerivedValue,
  useSharedValue,
} from 'react-native-reanimated';
import { Colors, Typography, Spacing, BorderRadius } from '@/constants/theme';

// Format milliseconds to M:SS
function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '0:00';
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Context for sharing scrub bar state
interface ScrubBarContextValue {
  duration: number;
  value: number;
  progress: number;
}

const ScrubBarContext = createContext<ScrubBarContextValue | null>(null);

function useScrubBarContext() {
  const context = useContext(ScrubBarContext);
  if (!context) {
    throw new Error('ScrubBar components must be used within a ScrubBar');
  }
  return context;
}

// Root container component
interface ScrubBarProps {
  duration: number;  // Target duration in ms
  value: number;     // Current value in ms
  children: ReactNode;
  style?: ViewStyle;
}

function ScrubBar({ duration, value, children, style }: ScrubBarProps) {
  // Clamp progress between 0 and 100
  const progress = duration > 0 ? Math.min((value / duration) * 100, 100) : 0;

  const contextValue: ScrubBarContextValue = {
    duration,
    value,
    progress,
  };

  return (
    <ScrubBarContext.Provider value={contextValue}>
      <View style={[styles.container, style]}>
        {children}
      </View>
    </ScrubBarContext.Provider>
  );
}

// Track component (the background bar)
interface ScrubBarTrackProps {
  children?: ReactNode;
  style?: ViewStyle;
}

function ScrubBarTrack({ children, style }: ScrubBarTrackProps) {
  return (
    <View style={[styles.track, style]}>
      {children}
    </View>
  );
}

// Progress component (the filled portion)
interface ScrubBarProgressProps {
  style?: ViewStyle;
}

function ScrubBarProgress({ style }: ScrubBarProgressProps) {
  const { progress } = useScrubBarContext();

  // Store progress as SharedValue to avoid useDerivedValue issues
  const progressValue = useSharedValue(progress);

  useEffect(() => {
    progressValue.value = progress;
  }, [progress]);

  // Animated width with spring for smooth updates
  const animatedProgress = useDerivedValue(() => {
    'worklet';
    return withSpring(progressValue.value, {
      damping: 20,
      stiffness: 100,
      mass: 0.5,
    });
  });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      width: `${animatedProgress.value}%`,
    };
  });

  return (
    <Animated.View style={[styles.progress, style, animatedStyle]} />
  );
}

// Thumb component (optional position indicator)
interface ScrubBarThumbProps {
  style?: ViewStyle;
}

function ScrubBarThumb({ style }: ScrubBarThumbProps) {
  const { progress } = useScrubBarContext();

  // Store progress as SharedValue to avoid useDerivedValue issues
  const progressValue = useSharedValue(progress);

  useEffect(() => {
    progressValue.value = progress;
  }, [progress]);

  const animatedProgress = useDerivedValue(() => {
    'worklet';
    return withSpring(progressValue.value, {
      damping: 20,
      stiffness: 100,
      mass: 0.5,
    });
  });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      left: `${animatedProgress.value}%`,
    };
  });

  return (
    <Animated.View style={[styles.thumb, style, animatedStyle]} />
  );
}

// Time label component
interface ScrubBarTimeLabelProps {
  type: 'current' | 'duration';
  format?: (ms: number) => string;
  style?: TextStyle;
}

function ScrubBarTimeLabel({
  type,
  format = formatDuration,
  style
}: ScrubBarTimeLabelProps) {
  const { value, duration } = useScrubBarContext();
  const displayValue = type === 'current' ? value : duration;

  return (
    <Text style={[styles.timeLabel, style]}>
      {format(displayValue)}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  track: {
    height: 8,
    backgroundColor: Colors.gray[200],
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  progress: {
    height: '100%',
    backgroundColor: Colors.gray[800],
    borderRadius: BorderRadius.full,
  },
  thumb: {
    position: 'absolute',
    top: '50%',
    width: 16,
    height: 16,
    marginLeft: -8,
    marginTop: -8,
    backgroundColor: Colors.gray[800],
    borderRadius: 8,
  },
  timeLabel: {
    fontFamily: Typography.mono.regular,
    fontSize: Typography.size.sm,
    color: Colors.gray[500],
  },
});

export {
  ScrubBar,
  ScrubBarTrack,
  ScrubBarProgress,
  ScrubBarThumb,
  ScrubBarTimeLabel,
};
