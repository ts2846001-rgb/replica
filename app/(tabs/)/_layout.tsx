'use client';

import { Tabs } from 'expo-router';
import { useColorScheme } from 'react-native';
import { Icons } from '@/components/primitives';

export default function TabsLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: 'var(--color-accent-primary)',
        tabBarInactiveTintColor: 'var(--color-icon-tertiary)',
        tabBarStyle: {
          backgroundColor: 'var(--color-bg-primary)',
          borderTopWidth: 1,
          borderTopColor: 'var(--color-border-divider)',
          height: 83,
          paddingBottom: 0,
        },
        tabBarItemStyle: { paddingBottom: 8 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
      }}
    >
      <Tabs.Screen
        name="library"
        options={{
          title: 'Library',
          tabBarIcon: ({ focused, color }) => (
            <Icons.Library size={focused ? 'lg' : 'md'} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="downloads"
        options={{
          title: 'Downloads',
          tabBarIcon: ({ focused, color }) => (
            <Icons.Download size={focused ? 'lg' : 'md'} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ focused, color }) => (
            <Icons.Settings size={focused ? 'lg' : 'md'} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}