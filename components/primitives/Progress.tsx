'use client';

import { View, Text, Animated, ViewStyle, TextStyle } from 'react-native';
import { useEffect, useRef } from 'react';
import Svg, { Circle } from 'react-native-svg';

interface ProgressRingProps {
  progress: number; // 0-1
  size?: number;
  strokeWidth?: number;
  variant?: 'downloading' | 'completed' | 'error' | 'pending';
  showPercent?: boolean;
  indeterminate?: boolean;
  style?: ViewStyle;
}

const variantColors = {
  downloading: 'var(--color-status-downloading)',
  completed: 'var(--color-status-downloaded)',
  error: 'var(--color-status-error)',
  pending: 'var(--color-status-pending)',
};

const trackColor = 'var(--color-border-secondary)';

export function ProgressRing({
  progress,
  size = 48,
  strokeWidth = 4,
  variant = 'downloading',
  showPercent = false,
  indeterminate = false,
  style,
}: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const rotation = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (indeterminate) {
      rotation.setValue(0);
      Animated.loop(
        Animated.timing(rotation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      ).start();
    }
  }, [indeterminate, rotation]);

  const strokeColor = variantColors[variant];

  return (
    <View style={[{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }, style]}>
      <Svg width={size} height={size}>
        {/* Track */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress */}
        <Animated.Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={indeterminate ? circumference * 0.75 : strokeDashoffset}
          transform={indeterminate ? [{ rotate: rotation.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] : []}
        />
      </Svg>
      {showPercent && !indeterminate && (
        <Text style="text-caption text-text-primary position-absolute">{Math.round(progress * 100)}%</Text>
      )}
    </View>
  );
}

interface ProgressBarProps {
  progress: number; // 0-1
  height?: number;
  variant?: 'downloading' | 'completed' | 'error' | 'pending';
  indeterminate?: boolean;
  showLabel?: boolean;
  label?: string;
  style?: ViewStyle;
}

export function ProgressBar({
  progress,
  height = 4,
  variant = 'downloading',
  indeterminate = false,
  showLabel = false,
  label,
  style,
}: ProgressBarProps) {
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (indeterminate) {
      shimmer.setValue(-1);
      Animated.loop(
        Animated.timing(shimmer, {
          toValue: 2,
          duration: 1500,
          useNativeDriver: true,
        })
      ).start();
    }
  }, [indeterminate, shimmer]);

  const fillColor = variantColors[variant];
  const trackBg = 'var(--color-surface-tertiary)';

  const animatedStyle = indeterminate
    ? {
        transform: [
          {
            translateX: shimmer.interpolate({
              inputRange: [-1, 0, 1, 2],
              outputRange: ['-100%', '-50%', '0%', '100%'],
            }),
          },
        ],
      }
    : { width: `${progress * 100}%` };

  return (
    <View style={[{ gap: 6 }, style]}>
      {showLabel && label && (
        <View style="flex-row justify-between">
          <Text style="text-body-sm text-text-secondary">{label}</Text>
          <Text style="text-mono-sm text-text-tertiary">{Math.round(progress * 100)}%</Text>
        </View>
      )}
      <View
        style={[
          'rounded-progress overflow-hidden',
          { height, backgroundColor: trackBg },
        ]}
      >
        <Animated.View
          style={[
            'h-full rounded-progress',
            { backgroundColor: fillColor },
            animatedStyle,
          ]}
        />
      </View>
    </View>
  );
}

interface AggregateProgressProps {
  total: number;
  completed: number;
  currentItem?: string;
  variant?: 'downloading' | 'completed' | 'error';
  style?: ViewStyle;
}

export function AggregateProgress({
  total,
  completed,
  currentItem,
  variant = 'downloading',
  style,
}: AggregateProgressProps) {
  const progress = total > 0 ? completed / total : 0;

  return (
    <View style={[{ gap: 8 }, style]}>
      <ProgressBar
        progress={progress}
        height={6}
        variant={variant}
        showLabel
        label={`${completed}/${total} completed`}
      />
      {currentItem && (
        <Text style="text-body-sm text-text-tertiary truncate">Current: {currentItem}</Text>
      )}
    </View>
  );
}