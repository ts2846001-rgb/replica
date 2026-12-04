'use client';

import { TextInput, View, Text, ViewStyle, TextStyle } from 'react-native';
import { forwardRef } from 'react';

interface InputProps {
  label?: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  type?: 'text' | 'number' | 'email' | 'password';
  style?: ViewStyle;
  inputStyle?: TextStyle;
  'aria-label'?: string;
  accessibilityLabel?: string;
}

export const Input = forwardRef<TextInput, InputProps>(
  (
    {
      label,
      value,
      onChangeText,
      placeholder,
      error,
      disabled = false,
      required = false,
      type = 'text',
      style,
      inputStyle,
      'aria-label': ariaLabel,
      accessibilityLabel,
      ...props
    },
    ref
  ) => {
    const inputId = `input-${Math.random().toString(36).slice(2)}`;
    const errorId = `${inputId}-error`;

    return (
      <View style={[{ gap: 6 }, style]}>
        {label && (
          <Text style="text-title-md text-text-primary" accessibilityLiveRegion="polite">
            {label} {required && <Text style="text-danger-primary">*</Text>}
          </Text>
        )}
        <TextInput
          ref={ref}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="var(--color-text-disabled)"
          editable={!disabled}
          secureTextEntry={type === 'password'}
          keyboardType={type === 'number' ? 'numeric' : type === 'email' ? 'email-address' : 'default'}
          style={[
            'bg-surface-primary border-input rounded-input px-3 py-2',
            'text-text-primary',
            'font-body-md',
            'focus:border-focus focus:shadow-focus',
            error && 'border-error',
            disabled && 'opacity-50',
            inputStyle,
          ]}
          id={inputId}
          aria-label={ariaLabel || label}
          accessibilityLabel={accessibilityLabel || label}
          accessibilityInvalid={!!error}
          accessibilityDescribedBy={error ? errorId : undefined}
          {...props}
        />
        {error && (
          <Text id={errorId} style="text-body-sm text-danger-primary" accessibilityLiveRegion="assertive">
            {error}
          </Text>
        )}
      </View>
    );
  }
);

Input.displayName = 'Input';