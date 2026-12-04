'use client';

import { View, Text, FlatList, Pressable, ViewStyle } from 'react-native';
import { useState } from 'react';
import { Card, Button, Badge, ProgressBar, ProgressRing, Avatar, Icons, Input, ToastProvider, useToastHelpers } from '@/components/primitives';
import { Sheet, ConfirmSheet, ActionSheet } from '@/components/primitives';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

const COMPONENTS = [
  { id: 'button', title: 'Button', description: 'Primary, secondary, ghost, danger, success variants' },
  { id: 'input', title: 'Input', description: 'Text input with label, error, disabled states' },
  { id: 'card', title: 'Card', description: 'Default, elevated, outlined variants' },
  { id: 'badge', title: 'Badge', description: 'Default, success, warning, danger, accent, outline' },
  { id: 'progress', title: 'Progress', description: 'Ring, bar, aggregate with indeterminate states' },
  { id: 'avatar', title: 'Avatar', description: 'Image, fallback, group with overlap' },
  { id: 'icons', title: 'Icons', description: 'Lucide icon set with multiple sizes' },
  { id: 'sheet', title: 'Sheet', description: 'Bottom sheet with handle, confirm, action variants' },
  { id: 'toast', title: 'Toast', description: 'Info, success, warning, error with actions' },
  { id: 'empty', title: 'EmptyState', description: 'First launch, search empty, offline variants' },
  { id: 'skeleton', title: 'Skeleton', description: 'Rectangular, circular, text, card, list' },
];

export default function DesignScreen() {
  const [selectedComponent, setSelectedComponent] = useState<string | null>(null);
  const toast = useToastHelpers();

  const renderItem = ({ item }: { item: typeof COMPONENTS[0] }) => (
    <Pressable
      onPress={() => setSelectedComponent(item.id)}
      style={[
        'flex-row items-center gap-3 p-4 rounded-lg active:bg-surface-hover',
        selectedComponent === item.id && 'bg-accent-subtle border border-accent-primary',
      ]}
      accessibilityRole="button"
      accessibilityState={{ selected: selectedComponent === item.id }}
    >
      <View style="w-12 h-12 rounded-lg bg-surface-secondary items-center justify-center">
        <Icons.ChevronRight size="lg" color="var(--color-icon-tertiary)" />
      </View>
      <View style="flex-1 min-w-0">
        <Text style="text-headline-sm text-text-primary">{item.title}</Text>
        <Text style="text-body-sm text-text-tertiary mt-1">{item.description}</Text>
      </View>
      {selectedComponent === item.id && <Icons.CheckCircle size="lg" color="var(--color-accent-primary)" />}
    </Pressable>
  );

  return (
    <ToastProvider>
      <View style="flex-1 bg-bg-primary">
        <FlatList
          data={COMPONENTS}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={
            <View style="px-4 py-4">
              <Text style="text-display-md">Design System</Text>
              <Text style="text-body-md text-text-secondary mt-1">Test all primitive components</Text>
            </View>
          }
          ListFooterComponent={
            selectedComponent && (
              <View style="p-4">
                <ComponentPreview componentId={selectedComponent} onClose={() => setSelectedComponent(null)} toast={toast} />
              </View>
            )
          }
        />
      </View>
    </ToastProvider>
  );
}

function ComponentPreview({ componentId, onClose, toast }: { componentId: string; onClose: () => void; toast: ReturnType<typeof useToastHelpers> }) {
  const [progress, setProgress] = useState(0);
  const [indeterminate, setIndeterminate] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [showSheet, setShowSheet] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [toastType, setToastType] = useState<'info' | 'success' | 'warning' | 'error'>('info');

  const startProgress = () => {
    setIndeterminate(true);
    setTimeout(() => {
      setIndeterminate(false);
      let p = 0;
      const interval = setInterval(() => {
        p += 10;
        setProgress(p);
        if (p >= 100) clearInterval(interval);
      }, 200);
    }, 1000);
  };

  switch (componentId) {
    case 'button':
      return (
        <Card variant="elevated" style="p-4 gap-3">
          <Text style="text-headline-md">Button Variants</Text>
          <View style="gap-2">
            <Button variant="primary" onPress={() => toast.info('Primary pressed')}>Primary</Button>
            <Button variant="secondary" onPress={() => toast.info('Secondary pressed')}>Secondary</Button>
            <Button variant="ghost" onPress={() => toast.info('Ghost pressed')}>Ghost</Button>
            <Button variant="danger" onPress={() => toast.info('Danger pressed')}>Danger</Button>
            <Button variant="success" onPress={() => toast.info('Success pressed')}>Success</Button>
          </View>
          <Text style="text-headline-sm mt-4">Sizes</Text>
          <View style="gap-2 flex-row flex-wrap">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg">Large</Button>
          </View>
          <Text style="text-headline-sm mt-4">States</Text>
          <View style="gap-2">
            <Button variant="primary" disabled>Disabled</Button>
            <Button variant="primary" loading>Loading</Button>
          </View>
        </Card>
      );

    case 'input':
      return (
        <Card variant="elevated" style="p-4 gap-3">
          <Text style="text-headline-md">Input States</Text>
          <Input
            label="Email"
            placeholder="you@example.com"
            value={inputValue}
            onChangeText={setInputValue}
            type="email"
          />
          <Input
            label="Password"
            placeholder="••••••••"
            value="secret"
            onChangeText={() => {}}
            type="password"
            error="Password must be at least 8 characters"
          />
          <Input
            label="Disabled"
            placeholder="Cannot edit"
            value="Disabled input"
            onChangeText={() => {}}
            disabled
          />
        </Card>
      );

    case 'card':
      return (
        <View style="gap-4">
          <Card variant="default" style="p-4">
            <Text style="text-headline-sm">Default Card</Text>
            <Text style="text-body-md text-text-secondary mt-2">Basic card with surface background</Text>
          </Card>
          <Card variant="elevated" style="p-4">
            <Text style="text-headline-sm">Elevated Card</Text>
            <Text style="text-body-md text-text-secondary mt-2">Card with shadow for emphasis</Text>
          </Card>
          <Card variant="outlined" style="p-4">
            <Text style="text-headline-sm">Outlined Card</Text>
            <Text style="text-body-md text-text-secondary mt-2">Card with border</Text>
          </Card>
        </View>
      );

    case 'badge':
      return (
        <Card variant="elevated" style="p-4 gap-3">
          <Text style="text-headline-md">Badge Variants</Text>
          <View style="flex-row flex-wrap gap-2">
            <Badge variant="default">Default</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="danger">Danger</Badge>
            <Badge variant="accent">Accent</Badge>
            <Badge variant="outline">Outline</Badge>
          </View>
          <Text style="text-headline-sm mt-4">Sizes</Text>
          <View style="flex-row items-center gap-2">
            <Badge size="sm">Small</Badge>
            <Badge size="md">Medium</Badge>
            <Badge size="lg">Large</Badge>
          </View>
        </Card>
      );

    case 'progress':
      return (
        <Card variant="elevated" style="p-4 gap-4">
          <View style="flex-row justify-between items-center">
            <Text style="text-headline-md">Progress Bar</Text>
            <Pressable onPress={startProgress} style="p-2">
              <Text style="text-body-sm text-accent-primary">Start Demo</Text>
            </Pressable>
          </View>
          <ProgressBar progress={progress / 100} height={6} variant="downloading" showLabel label="Downloading track..." />
          <ProgressBar progress={0.75} height={4} variant="completed" showLabel label="75% complete" />
          <ProgressBar progress={0.3} height={4} variant="error" showLabel label="Error at 30%" />
          <ProgressBar progress={0} height={4} variant="downloading" indeterminate={indeterminate} showLabel label="Indeterminate" />

          <Text style="text-headline-sm mt-4">Progress Rings</Text>
          <View style="flex-row items-center gap-6">
            <ProgressRing progress={progress / 100} size={64} variant="downloading" showPercent />
            <ProgressRing progress={1} size={64} variant="completed" showPercent />
            <ProgressRing progress={0.5} size={64} variant="downloading" indeterminate={indeterminate} />
            <ProgressRing progress={0} size={64} variant="error" />
          </View>
        </Card>
      );

    case 'avatar':
      return (
        <Card variant="elevated" style="p-4 gap-4">
          <Text style="text-headline-md">Avatar Sizes</Text>
          <View style="flex-row items-center gap-4">
            <Avatar size="xs" fallback="A" />
            <Avatar size="sm" fallback="B" />
            <Avatar size="md" fallback="C" />
            <Avatar size="lg" fallback="D" />
            <Avatar size="xl" fallback="E" />
            <Avatar size="2xl" fallback="F" />
          </View>
          <Text style="text-headline-sm mt-4">Avatar Group</Text>
          <AvatarGroup
            avatars={[
              { fallback: 'A' },
              { fallback: 'B' },
              { fallback: 'C' },
              { fallback: 'D' },
              { fallback: 'E' },
            ]}
            max={4}
            size="lg"
          />
        </Card>
      );

    case 'icons':
      return (
        <Card variant="elevated" style="p-4 gap-4">
          <Text style="text-headline-md">Icon Sizes</Text>
          <View style="flex-row items-center gap-4 flex-wrap">
            <Icons.Play size="xs" />
            <Icons.Play size="sm" />
            <Icons.Play size="md" />
            <Icons.Play size="lg" />
            <Icons.Play size="xl" />
            <Icons.Play size="2xl" />
          </View>
          <Text style="text-headline-sm mt-4">Common Icons</Text>
          <View style="flex-row flex-wrap gap-4">
            {[
              'Home', 'Search', 'Settings', 'Library', 'Download', 'Play', 'Pause',
              'SkipBack', 'SkipForward', 'Shuffle', 'Repeat', 'Volume2', 'Heart',
              'Plus', 'MoreVertical', 'Check', 'AlertCircle', 'Loader', 'Moon',
              'Music', 'Headphones', 'Filter', 'SortAsc', 'DownloadCloud', 'CloudOff'
            ].map((name) => (
              <View key={name} style="flex-row items-center gap-2 p-2 rounded-lg active:bg-surface-hover">
                <Icons[name as keyof typeof Icons] size="md" />
                <Text style="text-body-sm text-text-secondary">{name}</Text>
              </View>
            ))}
          </View>
        </Card>
      );

    case 'sheet':
      return (
        <Card variant="elevated" style="p-4 gap-3">
          <Text style="text-headline-md">Sheet Variants</Text>
          <Button onPress={() => setShowSheet(true)}>Open Basic Sheet</Button>
          <Button variant="secondary" onPress={() => setShowConfirm(true)}>Open Confirm Sheet</Button>
          <Button variant="ghost" onPress={() => setShowActionSheet(true)}>Open Action Sheet</Button>

          <Sheet isOpen={showSheet} onClose={() => setShowSheet(false)} title="Basic Sheet" size="md">
            <Text style="text-body-md text-text-secondary mb-4">This is a basic bottom sheet with a handle.</Text>
            <Button onPress={() => setShowSheet(false)} fullWidth>Close</Button>
          </Sheet>

          <ConfirmSheet
            isOpen={showConfirm}
            onClose={() => setShowConfirm(false)}
            onConfirm={() => { toast.success('Confirmed!'); setShowConfirm(false); }}
            title="Confirm Action"
            message="Are you sure you want to proceed? This action cannot be undone."
            confirmLabel="Yes, Continue"
            variant="danger"
          />

          <ActionSheet
            isOpen={showActionSheet}
            onClose={() => setShowActionSheet(false)}
            title="Choose an Option"
            options={[
              { label: 'Play', onPress: () => { toast.info('Play'); setShowActionSheet(false); }, icon: <Icons.Play size="md" color="var(--color-accent-primary)" /> },
              { label: 'Add to Queue', onPress: () => { toast.info('Added to queue'); setShowActionSheet(false); }, icon: <Icons.Plus size="md" color="var(--color-icon-secondary)" /> },
              { label: 'Share', onPress: () => { toast.info('Share'); setShowActionSheet(false); }, icon: <Icons.Share size="md" color="var(--color-icon-secondary)" /> },
              { label: 'Delete', onPress: () => { toast.warning('Deleted'); setShowActionSheet(false); }, variant: 'danger', icon: <Icons.Trash size="md" color="var(--color-danger-primary)" /> },
            ]}
          />
        </Card>
      );

    case 'toast':
      return (
        <Card variant="elevated" style="p-4 gap-3">
          <Text style="text-headline-md">Toast Types</Text>
          <View style="gap-2">
            <Button onPress={() => { setToastType('info'); toast.info('Info', 'This is an info message') }}>Show Info</Button>
            <Button variant="success" onPress={() => { setToastType('success'); toast.success('Success', 'Operation completed') }}>Show Success</Button>
            <Button variant="warning" onPress={() => { setToastType('warning'); toast.warning('Warning', 'Something needs attention') }}>Show Warning</Button>
            <Button variant="danger" onPress={() => { setToastType('error'); toast.error('Error', 'Something went wrong') }}>Show Error</Button>
          </View>
          <Button variant="ghost" onPress={() => toast.info('With Action', 'This toast has an action button', { label: 'Undo', onPress: () => toast.success('Undone!') })}>
            With Action
          </Button>
        </Card>
      );

    case 'empty':
      return (
        <Card variant="elevated" style="p-4 gap-4">
          <Text style="text-headline-md">Empty State Variants</Text>
          <View style="gap-4">
            <EmptyState variant="first-launch" title="No downloads yet" description="Import your music files to start listening offline" actionLabel="Import Music" onAction={() => toast.info('Import pressed')} />
            <EmptyState variant="search-empty" title="No results" description="Try different search terms" />
            <EmptyState variant="offline-empty" title="Offline" description="Connect to internet to download music" />
            <EmptyState variant="no-results" title="No matches" description="No matching results found" />
          </View>
        </Card>
      );

    case 'skeleton':
      return (
        <Card variant="elevated" style="p-4 gap-4">
          <Text style="text-headline-md">Skeleton Variants</Text>
          <View style="gap-4">
            <Skeleton variant="rectangular" width="100%" height={20} />
            <Skeleton variant="circular" width={48} height={48} />
            <Skeleton variant="text" width="60%" />
            <Skeleton variant="card" width="100%" height={120} />
            <SkeletonList count={4} />
          </View>
        </Card>
      );

    default:
      return <Card variant="elevated" style="p-4"><Text>Select a component to preview</Text></Card>;
  }
}