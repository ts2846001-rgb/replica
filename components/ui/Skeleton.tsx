'use client';

import { View, ViewStyle } from 'react-native';

type SkeletonVariant = 'rectangular' | 'circular' | 'text' | 'card';

interface SkeletonProps {
  variant?: SkeletonVariant;
  width?: string | number;
  height?: string | number;
  style?: ViewStyle;
  animation?: 'pulse' | 'wave' | 'none';
}

const variantStyles: Record<SkeletonVariant, ViewStyle> = {
  rectangular: { borderRadius: 8 },
  circular: { borderRadius: 9999 },
  text: { borderRadius: 4, height: 16 },
  card: { borderRadius: 12 },
};

const animationStyles = {
  pulse: 'animate-skeleton',
  wave: 'animate-skeleton',
  none: '',
};

export function Skeleton({
  variant = 'rectangular',
  width = '100%',
  height,
  style,
  animation = 'wave',
}: SkeletonProps) {
  return (
    <View
      style={[
        'bg-surface-tertiary overflow-hidden',
        variantStyles[variant],
        { width, height },
        animationStyles[animation],
        style,
      ]}
    />
  );
}

export function SkeletonCard({ style }: { style?: ViewStyle }) {
  return (
    <View style={['p-4 bg-surface-primary rounded-card shadow-card', style]}>
      <View style="flex-row gap-3 mb-4">
        <Skeleton variant="circular" width={48} height={48} />
        <View style="flex-1 gap-2 justify-center">
          <Skeleton variant="text" width="60%" height={20} />
          <Skeleton variant="text" width="40%" height={14} />
        </View>
      </View>
      <Skeleton variant="text" width="80%" height={14} />
      <Skeleton variant="text" width="50%" height={14} style={{ marginTop: 8 }} />
    </View>
  );
}

export function SkeletonTrackRow({ style }: { style?: ViewStyle }) {
  return (
    <View style={['flex-row items-center gap-3 py-3', style]}>
      <Skeleton variant="circular" width={48} height={48} />
      <View style="flex-1 gap-2">
        <Skeleton variant="text" width="70%" height={20} />
        <Skeleton variant="text" width="50%" height={14} />
      </View>
      <Skeleton variant="text" width={50} height={20} />
    </View>
  );
}

export function SkeletonList({ count = 6, style }: { count?: number; style?: ViewStyle }) {
  return (
    <View style={style}>
      {Array.from({ length: count }, (_, i) => (
        <SkeletonTrackRow key={i} style={{ borderBottomWidth: 1, borderBottomColor: 'var(--color-border-divider)' }} />
      ))}
    </View>
  );
}