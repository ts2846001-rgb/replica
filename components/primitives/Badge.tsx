'use client';

import { View, Text, ViewStyle, TextStyle } from 'react-native';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'accent' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const variantStyles = {
  default: 'bg-surface-tertiary text-text-secondary',
  success: 'bg-success-subtle text-success-primary',
  warning: 'bg-warning-subtle text-warning-primary',
  danger: 'bg-danger-subtle text-danger-primary',
  accent: 'bg-accent-subtle text-accent-primary',
  outline: 'bg-transparent border-border-primary text-text-secondary',
};

const sizeStyles = {
  sm: 'px-2 py-0.5 text-caption',
  md: 'px-2.5 py-1 text-caption',
  lg: 'px-3 py-1.5 text-body-sm',
};

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  style,
  textStyle,
}: BadgeProps) {
  return (
    <View
      style={[
        'inline-flex items-center rounded-chip',
        variantStyles[variant],
        sizeStyles[size],
        variant === 'outline' && 'border',
        style,
      ]}
    >
      <Text style={['font-medium', textStyle]}>{children}</Text>
    </View>
  );
}