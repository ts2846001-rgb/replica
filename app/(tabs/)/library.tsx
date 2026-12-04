'use client';

import { View, Text, FlatList, Pressable, ActivityIndicator, RefreshControl, ViewStyle } from 'react-native';
import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { DocumentPickerAsset } from 'expo-document-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useFilteredLibrary, useLibraryStore } from '@/stores';
import { Card, Avatar, Badge, ProgressBar, Icons } from '@/components/primitives';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

export default function LibraryScreen() {
  const router = useRouter();
  const { downloadSets, isLoading, loadLibrary, subscribeToLibrary } = useLibraryStore();
  const filteredSets = useFilteredLibrary();

  useEffect(() => {
    loadLibrary();
    const unsubscribe = subscribeToLibrary();
    return unsubscribe;
  }, [loadLibrary, subscribeToLibrary]);

  const handleImport = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/flac', 'audio/ogg'],
        multiple: true,
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets.length) return;

      // Group assets by folder/album (simplified: create one set per import)
      const assets = result.assets as DocumentPickerAsset[];
      const setName = assets[0].name?.split('.').slice(0, -1).join('.') || 'Imported';

      const { createDownloadSet } = useLibraryStore.getState();
      const newSet = await createDownloadSet({
        type: 'playlist',
        name: setName,
        trackCount: assets.length,
        quality: 'high',
      });

      // Add tracks
      const { tracks } = useLibraryStore.getState();
      const trackCollection = (await import('@/models')).database.get('tracks');

      await (await import('@/models')).database.write(async () => {
        for (let i = 0; i < assets.length; i++) {
          const asset = assets[i];
          await trackCollection.create((t) => {
            t.id = crypto.randomUUID();
            t.downloadSetId = newSet.id;
            t.position = i;
            t.title = asset.name?.split('.').slice(0, -1).join('.') || `Track ${i + 1}`;
            t.durationMs = 0; // Will be read from metadata
            t.status = 'pending';
            t.quality = 'high';
            t.createdAt = Date.now();
            t.updatedAt = Date.now();
          });
        }
      });

      loadLibrary();
    } catch (error) {
      console.error('Import failed:', error);
    }
  };

  const renderItem = ({ item }: { item: typeof downloadSets[0] }) => (
    <Pressable
      onPress={() => router.push(`/library/${item.id}`)}
      style={['flex-row items-center gap-3 p-3 rounded-lg active:bg-surface-hover', 'w-full']}
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.type}, ${item.displayStatus}`}
    >
      <Avatar
        source={item.artUri ? { uri: item.artUri } : undefined}
        fallback={item.type[0].toUpperCase()}
        size="lg"
        shape="square"
      />
      <View style="flex-1 min-w-0 gap-1">
        <View style="flex-row items-center gap-2">
          <Text style="text-headline-sm text-text-primary truncate">{item.name}</Text>
          <Badge variant="outline" size="sm">{item.type}</Badge>
        </View>
        <Text style="text-body-sm text-text-tertiary">
          {item.trackCount} tracks · {item.downloadedCount} downloaded
        </Text>
        {item.status === 'downloading' && (
          <ProgressBar progress={item.progress} height={3} variant="downloading" showLabel={false} />
        )}
      </View>
      <View style="flex-row items-center gap-2">
        {item.status === 'completed' && <Icons.CheckCircle size="lg" color="var(--color-success-primary)" />}
        {item.status === 'downloading' && <Icons.Loader size="lg" color="var(--color-accent-primary)" style={{ animation: 'spin 1s linear infinite' }} />}
        {item.status === 'error' && <Icons.AlertCircle size="lg" color="var(--color-danger-primary)" />}
        {item.status === 'idle' && item.downloadedCount === 0 && <Icons.Download size="lg" color="var(--color-icon-tertiary)" />}
        <Icons.ChevronRight size="md" color="var(--color-icon-tertiary)" />
      </View>
    </Pressable>
  );

  const renderSkeleton = () => (
    <View style="p-3" key={Math.random()}>
      <Skeleton variant="rectangular" width="100%" height={56} />
    </View>
  );

  if (isLoading) {
    return (
      <View style="flex-1 p-4">
        <FlatList
          data={Array(6)}
          renderItem={renderSkeleton}
          keyExtractor={(_, i) => `skeleton-${i}`}
          ListHeaderComponent={
            <View style="flex-row justify-between items-center mb-4 px-4">
              <Text style="text-display-md">Library</Text>
              <Pressable onPress={handleImport} style="flex-row items-center gap-2 px-3 py-2 bg-accent-primary text-onAccent rounded-button">
                <Icons.Plus size="sm" />
                <Text style="text-title-md">Import</Text>
              </Pressable>
            </View>
          }
        />
      </View>
    );
  }

  return (
    <View style="flex-1 bg-bg-primary">
      <FlatList
        data={filteredSets}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style="flex-row justify-between items-center mb-4 px-4">
            <Text style="text-display-md">Library</Text>
            <Pressable onPress={handleImport} style="flex-row items-center gap-2 px-3 py-2 bg-accent-primary text-onAccent rounded-button">
              <Icons.Plus size="sm" />
              <Text style="text-title-md">Import</Text>
            </Pressable>
          </View>
        }
        ListFooterComponent={<View style="h-24" />}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadLibrary} colors={['var(--color-accent-primary)']} />
        }
        ListEmptyComponent={
          <EmptyState
            variant="first-launch"
            title="No downloads yet"
            description="Import your music files to start listening offline"
            actionLabel="Import Music"
            onAction={handleImport}
          />
        }
      />
    </View>
  );
}