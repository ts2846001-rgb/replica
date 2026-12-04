'use client';

import { View, Pressable, Animated, ViewStyle, TextStyle, Text, Platform, Keyboard } from 'react-native';
import { useEffect, useRef, forwardRef } from 'react';
import { Icons } from './Icon';
import { Button } from './Button';

interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'full';
  showHandle?: boolean;
  closeOnOverlayPress?: boolean;
  closeOnBackButton?: boolean;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
}

const sizeStyles = {
  sm: 'max-h-[40%]',
  md: 'max-h-[60%]',
  lg: 'max-h-[80%]',
  full: 'max-h-[95%]',
};

export const Sheet = forwardRef<View, SheetProps>(
  (
    {
      isOpen,
      onClose,
      children,
      title,
      description,
      size = 'md',
      showHandle = true,
      closeOnOverlayPress = true,
      closeOnBackButton = true,
      style,
      contentStyle,
    },
    ref
  ) => {
    const anim = useRef(new Animated.Value(0)).current;
    const overlayAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      if (isOpen) {
        Keyboard.dismiss();
        Animated.parallel([
          Animated.timing(overlayAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 1, duration: 300, useNativeDriver: true }),
        ]).start();
      } else {
        Animated.parallel([
          Animated.timing(anim, { toValue: 0, duration: 250, useNativeDriver: true }),
          Animated.timing(overlayAnim, { toValue: 0, duration: 200, useNativeDriver: true, delay: 50 }),
        ]).start(onClose);
      }
    }, [isOpen, anim, overlayAnim, onClose]);

    // Android back button
    useEffect(() => {
      if (!closeOnBackButton || Platform.OS !== 'android') return;

      const subscription = require('react-native').BackHandler.addEventListener('hardwareBackPress', () => {
        if (isOpen) {
          onClose();
          return true;
        }
        return false;
      });

      return () => subscription.remove();
    }, [isOpen, onClose, closeOnBackButton]);

    if (!isOpen && anim._value === 0) return null;

    return (
      <Animated.View
        style={['fixed inset-0 z-sheet pointer-events-none', style]}
        pointerEvents="box-none"
      >
        {/* Overlay */}
        <Animated.View
          style={[
            'absolute inset-0 bg-bg-overlay',
            { opacity: overlayAnim },
          ]}
          pointerEvents={closeOnOverlayPress ? 'auto' : 'none'}
          onPress={closeOnOverlayPress ? onClose : undefined}
          accessible={false}
        />

        {/* Sheet */}
        <Animated.View
          ref={ref}
          style={[
            'absolute bottom-0 left-0 right-0 bg-surface-primary rounded-sheet shadow-sheet',
            sizeStyles[size],
            { transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: ['100%', 0] }) }] },
            { pointerEvents: 'auto' },
            contentStyle,
          ]}
        >
          {/* Handle */}
          {showHandle && (
            <View style="flex-row justify-center pt-3 pb-2">
              <View style="w-10 h-1 bg-border-secondary rounded-full" />
            </View>
          )}

          {/* Header */}
          {(title || description) && (
            <View style="px-6 pb-4 border-b border-border-divider">
              {title && <Text style="text-headline-md text-text-primary">{title}</Text>}
              {description && <Text style="text-body-md text-text-secondary mt-1">{description}</Text>}
            </View>
          )}

          {/* Content */}
          <View style="px-6 py-4 flex-1 overflow-auto">{children}</View>

          {/* Close button for accessibility */}
          <Pressable
            style="absolute top-3 right-3 p-2 -m-2"
            onPress={onClose}
            accessibilityLabel="Close sheet"
            hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
          >
            <Icons.Close size="lg" color="var(--color-icon-secondary)" />
          </Pressable>
        </Animated.View>
      </Animated.View>
    );
  }
);

Sheet.displayName = 'Sheet';

// Confirmation Sheet
interface ConfirmSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'danger';
  loading?: boolean;
}

export function ConfirmSheet({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  loading = false,
}: ConfirmSheetProps) {
  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      title={title}
      description={message}
    >
      <View style="flex-row justify-end gap-3 pt-4">
        <Button variant="ghost" onPress={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button variant={variant === 'danger' ? 'danger' : 'primary'} onPress={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </View>
    </Sheet>
  );
}

// Action Sheet (list of options)
interface ActionSheetOption {
  label: string;
  onPress: () => void;
  variant?: 'default' | 'danger';
  icon?: React.ReactNode;
  disabled?: boolean;
}

interface ActionSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  options: ActionSheetOption[];
  cancelLabel?: string;
}

export function ActionSheet({ isOpen, onClose, title, options, cancelLabel = 'Cancel' }: ActionSheetProps) {
  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
    >
      <View style="gap-2">
        {options.map((option, index) => (
          <Pressable
            key={index}
            onPress={() => {
              option.onPress();
              onClose();
            }}
            disabled={option.disabled}
            style={[
              'flex-row items-center justify-between px-4 py-3 rounded-lg',
              'active:bg-surface-hover',
              option.disabled && 'opacity-50',
            ]}
            accessibilityRole="button"
            accessibilityState={{ disabled: option.disabled }}
          >
            <View style="flex-row items-center gap-3">
              {option.icon && <View>{option.icon}</View>}
              <Text style={[
                'text-body-lg',
                option.variant === 'danger' ? 'text-danger-primary' : 'text-text-primary',
              ]}>
                {option.label}
              </Text>
            </View>
          </Pressable>
        ))}
        <View style="pt-2 border-t border-border-divider" />
        <Pressable
          onPress={onClose}
          style="flex-row items-center justify-center px-4 py-3 rounded-lg active:bg-surface-hover"
          accessibilityRole="button"
        >
          <Text style="text-title-md text-text-primary">{cancelLabel}</Text>
        </Pressable>
      </View>
    </Sheet>
  );
}