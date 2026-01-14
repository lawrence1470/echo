import React, { useEffect, useRef, useState } from 'react';
import { View, ViewStyle } from 'react-native';
import Svg, { Text as SvgText } from 'react-native-svg';
import { Colors, Typography } from '@/constants/theme';

interface EncryptionAnimationProps {
  size?: number;
  color?: string;
  style?: ViewStyle;
}

// Characters that look "encrypted" - mix of letters, numbers, symbols
const CHAR_SET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*@!?<>[]{}';

const GRID_SIZE = 4; // 4x4 grid
const TOTAL_CHARS = GRID_SIZE * GRID_SIZE;

function getRandomChar(): string {
  return CHAR_SET[Math.floor(Math.random() * CHAR_SET.length)];
}

function getRandomOpacity(): number {
  // Random opacity between 0.3 and 1.0 for depth effect
  return 0.3 + Math.random() * 0.7;
}

interface CharState {
  char: string;
  opacity: number;
}

export default function EncryptionAnimation({
  size = 140,
  color = Colors.gray[800],
  style,
}: EncryptionAnimationProps) {
  const [chars, setChars] = useState<CharState[]>(() =>
    Array.from({ length: TOTAL_CHARS }, () => ({
      char: getRandomChar(),
      opacity: getRandomOpacity(),
    }))
  );

  const animationRef = useRef<number>(0);
  const lastUpdateRef = useRef<number>(0);

  useEffect(() => {
    const animate = (currentTime: number) => {
      // Reset reference on large gaps (app resume)
      // Using 500ms threshold - less critical than visual animations
      if (lastUpdateRef.current !== 0 && currentTime - lastUpdateRef.current > 500) {
        lastUpdateRef.current = currentTime;
      }

      // Update 2-4 random characters every ~120ms
      if (currentTime - lastUpdateRef.current > 120) {
        lastUpdateRef.current = currentTime;

        setChars((prev) => {
          const next = [...prev];
          // Change 2-4 random characters
          const numToChange = 2 + Math.floor(Math.random() * 3);
          const indicesToChange = new Set<number>();

          while (indicesToChange.size < numToChange) {
            indicesToChange.add(Math.floor(Math.random() * TOTAL_CHARS));
          }

          indicesToChange.forEach((index) => {
            next[index] = {
              char: getRandomChar(),
              opacity: getRandomOpacity(),
            };
          });

          return next;
        });
      }

      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  // Calculate grid layout
  const cellSize = size / GRID_SIZE;
  const fontSize = cellSize * 0.6;
  const offsetX = cellSize / 2;
  const offsetY = cellSize / 2 + fontSize * 0.35; // Center text vertically

  return (
    <View style={style}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {chars.map((charState, index) => {
          const row = Math.floor(index / GRID_SIZE);
          const col = index % GRID_SIZE;
          const x = col * cellSize + offsetX;
          const y = row * cellSize + offsetY;

          return (
            <SvgText
              key={index}
              x={x}
              y={y}
              fontSize={fontSize}
              fontFamily={Typography.mono.bold}
              fontWeight="bold"
              fill={color}
              opacity={charState.opacity}
              textAnchor="middle"
            >
              {charState.char}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
}
