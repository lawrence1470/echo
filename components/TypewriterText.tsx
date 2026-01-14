import React, { useEffect, useState, useCallback } from 'react';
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
}

export default function TypewriterText({
  text,
  wordDelayMs = 80,
  onComplete,
  style,
}: TypewriterTextProps) {
  const words = text.split(' ').filter(Boolean);
  const [visibleCount, setVisibleCount] = useState(0);

  // Reset when text changes
  useEffect(() => {
    setVisibleCount(0);
  }, [text]);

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
          entering={FadeIn.duration(150)}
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
    color: Colors.gray[700],
    lineHeight: Typography.size.base * 1.5,
  },
});
