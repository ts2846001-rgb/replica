'use client';

import { View, Pressable, ViewStyle } from 'react-native';
import { forwardRef } from 'react';

interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  onPress?: () => void;
  style?: ViewStyle;
  accessibilityRole?: 'button' | 'link' | 'none';
  accessibilityLabel?: string;
}

const variantStyles = {
  default: 'bg-surface-primary',
  elevated: 'bg-surface-primary shadow-card',
  outlined: 'bg-surface-primary border-border-primary',
};

const paddingStyles = {
  none: '',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export const Card = forwardRef<View, CardProps>(
  (
    {
      children,
      variant = 'default',
      padding = 'md',
      onPress,
      style,
      accessibilityRole = 'none',
      accessibilityLabel,
      ...props
    },
    ref
  ) => {
    const Component = onPress ? Pressable : View;

    return (
      <Component
        ref={ref}
        onPress={onPress}
        accessibilityRole={accessibilityRole}
        accessibilityLabel={accessibilityLabel}
        style={[
          'rounded-card',
          variantStyles[variant],
          paddingStyles[padding],
          onPress && 'active:bg-surface-hover',
          style,
        ]}
        android_ripple={onPress ? { color: 'rgba(255,255,255,0.1)' } : undefined}
        {...props}
      >
        {children}
      </Component>
    );
  }
);

Card.displayName = 'Card';

// Card sub-components
export const CardHeader = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={['mb-3', style]}>{children}</View>
);

export const CardTitle = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <Text style="text-headline-md text-text-primary">{children}</Text>
);

export const CardDescription = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <Text style="text-body-md text-text-secondary mt-1">{children}</Text>
);

export const CardContent = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={style}>{children}</View>
);

export const CardFooter = ({ children, style }: { children: React.ReactNode; style?: ViewStyle }) => (
  <View style={['mt-4 flex-row items-center gap-3', style]}>{children}</View>
);