import React, { useEffect, useState } from 'react';
import { Text, StyleSheet, TextStyle } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Colors, Typography } from '@/constants/theme';

interface TypewriterTextProps {
  /** Text to animate word by word */
  text: string;
  /** Delay between each word in milliseconds */
  wordDelayMs?: number;
  /** Callback when animation completes */
  onComplete?: () => void;
  /** Custom text style */
  style?: TextStyle;
  /** Skip animation and show all text immediately */
  skipAnimation?: boolean;
}

export default function TypewriterText({
  text,
  wordDelayMs = 60,
  onComplete,
  style,
  skipAnimation = false,
}: TypewriterTextProps) {
  const words = text.split(' ').filter(Boolean);
  const [visibleCount, setVisibleCount] = useState(skipAnimation ? words.length : 0);

  // Reset when text changes (but respect skipAnimation)
  useEffect(() => {
    setVisibleCount(skipAnimation ? words.length : 0);
  }, [text, skipAnimation, words.length]);

  // Animate words appearing one by one
  useEffect(() => {
    if (visibleCount < words.length) {
      const timer = setTimeout(() => {
        setVisibleCount((prev) => prev + 1);
      }, wordDelayMs);
      return () => clearTimeout(timer);
    } else if (visibleCount === words.length && words.length > 0 && onComplete) {
      onComplete();
    }
  }, [visibleCount, words.length, wordDelayMs, onComplete]);

  return (
    <Text style={[styles.container, style]}>
      {words.slice(0, visibleCount).map((word, index) => (
        <Animated.Text
          key={`${word}-${index}`}
          entering={FadeIn.duration(120)}
          style={styles.word}
        >
          {word}
          {index < visibleCount - 1 ? ' ' : ''}
        </Animated.Text>
      ))}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  word: {
    fontFamily: Typography.family.regular,
    fontSize: Typography.size.base,
    color: Colors.mono.ink,
    lineHeight: Typography.size.base * 1.6,
    letterSpacing: 0.2,
  },
});
