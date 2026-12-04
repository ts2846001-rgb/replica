'use client';

import { Pressable, Text, View, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { forwardRef } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  children: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  textStyle?: TextStyle;
  fullWidth?: boolean;
  'aria-label'?: string;
  accessibilityLabel?: string;
}

const variantStyles: Record<ButtonVariant, { bg: string; text: string; border: string }> = {
  primary: { bg: 'bg-accent-primary', text: 'text-onAccent', border: 'border-transparent' },
  secondary: { bg: 'bg-surface-secondary', text: 'text-primary', border: 'border-border-primary' },
  ghost: { bg: 'bg-transparent', text: 'text-accent-primary', border: 'border-transparent' },
  danger: { bg: 'bg-danger-primary', text: 'text-danger-onPrimary', border: 'border-transparent' },
  success: { bg: 'bg-success-primary', text: 'text-success-onPrimary', border: 'border-transparent' },
};

const sizeStyles: Record<ButtonSize, { px: string; py: string; text: string; height: string }> = {
  sm: { px: 'px-3', py: 'py-1.5', text: 'text-title-md', height: 'h-8' },
  md: { px: 'px-4', py: 'py-2', text: 'text-title-lg', height: 'h-10' },
  lg: { px: 'px-6', py: 'py-3', text: 'text-title-lg', height: 'h-12' },
};

export const Button = forwardRef<Pressable, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      disabled = false,
      loading = false,
      onPress,
      style,
      textStyle,
      fullWidth = false,
      'aria-label': ariaLabel,
      accessibilityLabel,
      ...props
    },
    ref
  ) => {
    const v = variantStyles[variant];
    const s = sizeStyles[size];

    const isDisabled = disabled || loading;

    return (
      <Pressable
        ref={ref}
        onPress={onPress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        accessibilityLabel={accessibilityLabel || ariaLabel}
        style={[
          'flex-row items-center justify-center rounded-button',
          v.bg,
          v.text,
          v.border,
          s.px,
          s.py,
          s.height,
          fullWidth && 'w-full',
          isDisabled && 'opacity-50',
          style,
        ]}
        android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
        {...props}
      >
        {loading ? (
          <ActivityIndicator
            size="small"
            color={variant === 'primary' || variant === 'danger' || variant === 'success' ? '#0A0A0A' : '#22C55E'}
            style={{ marginRight: 8 }}
          />
        ) : null}
        <Text style={[{ fontWeight: '600' }, s.text, textStyle]}>{children}</Text>
      </Pressable>
    );
  }
);

Button.displayName = 'Button';