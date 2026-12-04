'use client';

import { View, Text, Image, ViewStyle, TextStyle, ImageStyle } from 'react-native';

interface AvatarProps {
  source?: { uri: string } | number;
  children?: React.ReactNode;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | number;
  shape?: 'circle' | 'square';
  fallback?: string;
  style?: ViewStyle;
  imageStyle?: ImageStyle;
}

const sizeMap = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 64,
  '2xl': 80,
};

export function Avatar({
  source,
  children,
  size = 'md',
  shape = 'circle',
  fallback,
  style,
  imageStyle,
}: AvatarProps) {
  const dimension = typeof size === 'number' ? size : sizeMap[size];
  const borderRadius = shape === 'circle' ? dimension / 2 : 8;

  const containerStyle: ViewStyle = {
    width: dimension,
    height: dimension,
    borderRadius,
    overflow: 'hidden',
    backgroundColor: 'var(--color-surface-secondary)',
    ...style,
  };

  if (source) {
    return (
      <View style={containerStyle}>
        <Image
          source={source}
          style={[
            { width: dimension, height: dimension, borderRadius },
            imageStyle,
          ]}
          resizeMode="cover"
        />
      </View>
    );
  }

  if (children) {
    return (
      <View style={containerStyle}>
        {children}
      </View>
    );
  }

  // Fallback with initials or icon
  const textStyle: TextStyle = {
    fontSize: dimension * 0.4,
    fontWeight: '600',
    color: 'var(--color-icon-tertiary)',
  };

  return (
    <View style={containerStyle} justifyContent="center" alignItems="center">
      <Text style={textStyle}>{fallback || '?'}</Text>
    </View>
  );
}

export function AvatarGroup({
  avatars,
  max = 4,
  overlap = 8,
  size = 'md',
  style,
}: {
  avatars: Array<{ source?: { uri: string }; fallback?: string; name?: string }>;
  max?: number;
  overlap?: number;
  size?: AvatarProps['size'];
  style?: ViewStyle;
}) {
  const dimension = typeof size === 'number' ? size : sizeMap[size];

  const visibleAvatars = avatars.slice(0, max);
  const remaining = avatars.length - max;

  return (
    <View style={['flex-row-reverse', style]}>
      {visibleAvatars.map((avatar, index) => (
        <View
          key={index}
          style={{
            marginLeft: index === 0 ? 0 : -overlap,
            zIndex: visibleAvatars.length - index,
          }}
        >
          <Avatar {...avatar} size={size} />
        </View>
      ))}
      {remaining > 0 && (
        <View
          style={{
            width: dimension,
            height: dimension,
            borderRadius: dimension / 2,
            backgroundColor: 'var(--color-surface-tertiary)',
            borderWidth: 2,
            borderColor: 'var(--color-bg-primary)',
            marginLeft: -overlap,
            zIndex: 0,
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <Text style="text-caption text-text-secondary font-semibold">+{remaining}</Text>
        </View>
      )}
    </View>
  );
}