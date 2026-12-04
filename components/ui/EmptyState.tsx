'use client';

import { View, Text, Pressable, Image, ViewStyle, TextStyle } from 'react-native';
import { Icons } from '@/components/primitives';
import { Button } from '@/components/primitives';

type EmptyStateVariant = 'first-launch' | 'after-clear' | 'search-empty' | 'offline-empty' | 'no-results';

interface EmptyStateProps {
  variant?: EmptyStateVariant;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  illustration?: React.ReactNode;
  style?: ViewStyle;
}

const variantIllustrations: Record<EmptyStateVariant, React.ReactNode> = {
  'first-launch': <Icons.Music size="2xl" color="var(--color-icon-tertiary)" />,
  'after-clear': <Icons.Music size="2xl" color="var(--color-icon-tertiary)" />,
  'search-empty': <Icons.Search size="2xl" color="var(--color-icon-tertiary)" />,
  'offline-empty': <Icons.CloudOff size="2xl" color="var(--color-icon-tertiary)" />,
  'no-results': <Icons.Search size="2xl" color="var(--color-icon-tertiary)" />,
};

const variantDescriptions: Record<EmptyStateVariant, string> = {
  'first-launch': 'Import your music files to start listening offline',
  'after-clear': 'All downloads removed. Import music to fill your library again.',
  'search-empty': 'Try different search terms or check your spelling',
  'offline-empty': 'Connect to internet to download music for offline listening',
  'no-results': 'No matching results found',
};

export function EmptyState({
  variant = 'first-launch',
  title,
  description,
  actionLabel,
  onAction,
  illustration,
  style,
}: EmptyStateProps) {
  return (
    <View
      style={[
        'flex-1 items-center justify-center px-lg py-xl',
        'bg-bg-primary',
        style,
      ]}
    >
      <View style="w-30 h-30 rounded-full bg-surface-secondary items-center justify-center mb-6">
        {illustration || variantIllustrations[variant]}
      </View>
      <Text style="text-display-sm text-text-primary text-center mb-2">{title}</Text>
      <Text style="text-body-lg text-text-secondary text-center max-w-[280px] mb-8">
        {description || variantDescriptions[variant]}
      </Text>
      {actionLabel && onAction && (
        <Button variant="primary" size="lg" onPress={onAction}>
          {actionLabel}
        </Button>
      )}
    </View>
  );
}