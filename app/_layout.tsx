import { Stack } from 'expo-router';
import { Providers } from '@/components/providers';
import { useMiniPlayer } from '@/components/player/MiniPlayerProvider';
import { useColorScheme } from 'react-native';
import { useEffect } from 'react';
import { Appearance } from 'react-native';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { MiniPlayerProvider } = useMiniPlayer();

  // Force dark mode for now (matches design tokens)
  useEffect(() => {
    Appearance.setColorScheme('dark');
  }, []);

  return (
    <Providers>
      <MiniPlayerProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: 'var(--color-bg-primary)' },
            gestureEnabled: true,
            cardStyle: { backgroundColor: 'var(--color-bg-primary)' },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ presentation: 'card' }} />
          <Stack.Screen name="library/[id]" options={{ presentation: 'card' }} />
          <Stack.Screen name="settings" options={{ presentation: 'card' }} />
          <Stack.Screen name="design" options={{ presentation: 'card' }} />
        </Stack>
      </MiniPlayerProvider>
    </Providers>
  );
}