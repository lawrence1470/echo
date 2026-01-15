import React from 'react';
import Svg, { Path, Line, Circle } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
}

/**
 * Entries Icon - Terminal log/list with brackets
 * Horizontal lines with corner brackets
 */
export function EntriesIcon({ size = 24, color = '#E1E1E1' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Left bracket */}
      <Path
        d="M6 5 L4 5 L4 19 L6 19"
        stroke={color}
        strokeWidth={1}
        fill="none"
      />
      {/* Right bracket */}
      <Path
        d="M18 5 L20 5 L20 19 L18 19"
        stroke={color}
        strokeWidth={1}
        fill="none"
      />
      {/* Log lines */}
      <Line x1={7} y1={8} x2={17} y2={8} stroke={color} strokeWidth={1} />
      <Line x1={7} y1={12} x2={14} y2={12} stroke={color} strokeWidth={1} />
      <Line x1={7} y1={16} x2={16} y2={16} stroke={color} strokeWidth={1} />
      {/* Line start dots */}
      <Circle cx={7} cy={8} r={1} fill={color} />
      <Circle cx={7} cy={12} r={1} fill={color} />
      <Circle cx={7} cy={16} r={1} fill={color} />
    </Svg>
  );
}

/**
 * Profile Icon - Geometric target/scan reticle
 * Represents user identity with crosshair aesthetic
 */
export function ProfileIcon({ size = 24, color = '#E1E1E1' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Outer octagon frame */}
      <Path
        d="M9 4 L15 4 L20 9 L20 15 L15 20 L9 20 L4 15 L4 9 Z"
        stroke={color}
        strokeWidth={1}
        fill="none"
      />
      {/* Inner circle */}
      <Circle cx={12} cy={12} r={4} stroke={color} strokeWidth={1} fill="none" />
      {/* Center dot */}
      <Circle cx={12} cy={12} r={1.5} fill={color} />
      {/* Crosshair lines */}
      <Line x1={12} y1={4} x2={12} y2={8} stroke={color} strokeWidth={0.75} />
      <Line x1={12} y1={16} x2={12} y2={20} stroke={color} strokeWidth={0.75} />
      <Line x1={4} y1={12} x2={8} y2={12} stroke={color} strokeWidth={0.75} />
      <Line x1={16} y1={12} x2={20} y2={12} stroke={color} strokeWidth={0.75} />
    </Svg>
  );
}

/**
 * Mic Icon - Audio waveform / signal
 * Vertical bars representing sound visualization
 */
export function MicIcon({ size = 24, color = '#E1E1E1' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {/* Waveform bars - varying heights */}
      <Line x1={6} y1={10} x2={6} y2={14} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={9} y1={7} x2={9} y2={17} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={12} y1={4} x2={12} y2={20} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={15} y1={7} x2={15} y2={17} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={18} y1={10} x2={18} y2={14} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      {/* Top/bottom accent dots */}
      <Circle cx={12} cy={2} r={1} fill={color} />
      <Circle cx={12} cy={22} r={1} fill={color} />
    </Svg>
  );
}
