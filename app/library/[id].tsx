'use client';

import { View, Text, FlatList, Pressable, Image, ViewStyle } from 'react-native';
import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useDownloadSet } from '@/stores';
import { Card, Button, Badge, ProgressBar, Icons, Avatar } from '@/components/primitives';
import { Sheet, ActionSheet } from '@/components/primitives';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

export default function LibraryDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { set, tracks, progress, loadLibrary } = useDownloadSet(id as string);
  const [showDownloadSheet, setShowDownloadSheet] = useState(false);
  const [showOptionsSheet, setShowOptionsSheet] = useState(false);

  const { startDownload, cancelDownload, removeDownload, updateDownloadSet } = useLibraryStore.getState();

  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);

  if (!set) {
    return (
      <View style="flex-1 items-center justify-center bg-bg-primary">
        <Text style="text-display-sm">Loading...</Text>
      </View>
    );
  }

  const handleDownloadPress = async () => {
    if (set.status === 'idle' || set.status === 'error') {
      await startDownload(set.id);
    } else if (set.status === 'downloading') {
      await cancelDownload(set.id);
    } else if (set.status === 'completed' || set.status === 'partial') {
      setShowDownloadSheet(true);
    }
  };

  const renderTrack = ({ item }: { item: typeof tracks[0] }) => (
    <Pressable
      onPress={() => {
        const { setQueue, loadTrack } = usePlayerStore.getState();
        const queueTracks = tracks.map(t => ({ ...t, filePath: t.filePath }));
        setQueue(queueTracks, tracks.indexOf(item));
      }}
      style={[
        'flex-row items-center gap-3 py-2 px-3 rounded-lg',
        'active:bg-surface-hover',
        item.status === 'downloaded' && 'bg-surface-hover',
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${item.title} by ${item.displayArtist}, ${item.formattedDuration}`}
      accessibilityState={{ selected: item.isPlayed === 1 }}
    >
      <View style="flex-row items-center gap-3 flex-1 min-w-0">
        {item.status === 'downloading' && (
          <ProgressRing progress={0.5} size={32} strokeWidth={3} variant="downloading" indeterminate />
        )}
        {item.status === 'downloaded' && <Icons.CheckCircle size="md" color="var(--color-success-primary)" />}
        {item.status === 'error' && <Icons.AlertCircle size="md" color="var(--color-danger-primary)" />}
        {item.status === 'pending' && <Icons.Music size="md" color="var(--color-icon-tertiary)" />}

        <View style="flex-1 min-w-0 gap-1">
          <View style="flex-row items-center gap-2 flex-wrap">
            <Text style="text-headline-sm text-text-primary truncate" numberOfLines={1}>{item.title}</Text>
            {item.episodeNumber && <Badge variant="outline" size="xs">Ep {item.episodeNumber}</Badge>}
            {item.isPlayed && <Icons.Check size="xs" color="var(--color-success-primary)" />}
          </View>
          <Text style="text-body-sm text-text-tertiary truncate">{item.displayArtist}</Text>
        </View>
      </View>
      <View style="flex-row items-center gap-3">
        <Text style="text-mono-md text-text-tertiary">{item.formattedDuration}</Text>
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            setShowOptionsSheet(true);
          }}
          style="p-2 -m-2"
          accessibilityLabel="More options"
        >
          <Icons.MoreVertical size="md" color="var(--color-icon-tertiary)" />
        </Pressable>
      </View>
    </Pressable>
  );

  const renderSkeleton = () => (
    <View style="py-2 px-3" key={Math.random()}>
      <SkeletonTrackRow />
    </View>
  );

  return (
    <View style="flex-1 bg-bg-primary">
      <FlatList
        data={tracks}
        renderItem={renderTrack}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={
          <View style="p-4 gap-4">
            {/* Header with artwork */}
            <View style="flex-row gap-4">
              <Avatar
                source={set.artUri ? { uri: set.artUri } : undefined}
                fallback={set.name[0].toUpperCase()}
                size="2xl"
                shape="square"
              />
              <View style="flex-1 min-w-0 gap-2">
                <View style="flex-row items-center gap-2 flex-wrap">
                  <Text style="text-display-sm text-text-primary truncate">{set.name}</Text>
                  <Badge variant="outline" size="sm">{set.type}</Badge>
                </View>
                <Text style="text-body-md text-text-secondary">
                  {set.trackCount} tracks · {set.downloadedCount} downloaded
                </Text>
                {set.status === 'downloading' && (
                  <ProgressBar progress={set.progress} height={4} variant="downloading" showLabel={false} />
                )}
                {set.status === 'partial' && (
                  <ProgressBar progress={set.progress} height={4} variant="downloading" showLabel={false} />
                )}
              </View>
            </View>

            {/* Download Toggle */}
            <View style="flex-row items-center justify-between">
              <View style="flex-1">
                <Text style="text-headline-md text-text-primary">
                  {set.status === 'completed' ? 'Downloaded' : set.status === 'downloading' ? 'Downloading...' : 'Not Downloaded'}
                </Text>
                <Text style="text-body-sm text-text-secondary mt-1">
                  {set.status === 'completed'
                    ? 'Available offline'
                    : set.status === 'downloading'
                    ? `${progress?.completed || 0}/${progress?.total || set.trackCount} tracks`
                    : set.status === 'partial'
                    ? `${set.downloadedCount}/${set.trackCount} tracks downloaded`
                    : 'Tap to download for offline listening'}
                </Text>
              </View>
              <Pressable
                onPress={handleDownloadPress}
                disabled={set.status === 'downloading' && progress?.currentTrack}
                style={[
                  'flex-row items-center gap-2 px-4 py-2 rounded-button',
                  set.status === 'completed' && 'bg-success-subtle',
                  set.status === 'downloading' && 'bg-accent-subtle',
                  set.status === 'error' && 'bg-danger-subtle',
                  (set.status === 'idle' || set.status === 'partial') && 'bg-surface-secondary',
                ]}
              >
                {set.status === 'downloading' && (
                  <Icons.Loader size="md" color="var(--color-accent-primary)" />
                )}
                {set.status === 'completed' && <Icons.Check size="md" color="var(--color-success-primary)" />}
                {set.status === 'error' && <Icons.AlertCircle size="md" color="var(--color-danger-primary)" />}
                {set.status === 'idle' && <Icons.Download size="md" color="var(--color-accent-primary)" />}
                {set.status === 'partial' && <Icons.DownloadCloud size="md" color="var(--color-accent-primary)" />}
                <Text style={[
                  'text-title-md font-semibold',
                  set.status === 'completed' && 'text-success-primary',
                  set.status === 'downloading' && 'text-accent-primary',
                  set.status === 'error' && 'text-danger-primary',
                  (set.status === 'idle' || set.status === 'partial') && 'text-accent-primary',
                ]}>
                  {set.status === 'completed'
                    ? 'Downloaded'
                    : set.status === 'downloading'
                    ? 'Downloading...'
                    : set.status === 'error'
                    ? 'Retry'
                    : 'Download'}
                </Text>
              </Pressable>
            </View>
          </View>
        }
        ListFooterComponent={<View style="h-100" />}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={loadLibrary} colors={['var(--color-accent-primary)']} />
        }
        ListEmptyComponent={
          <EmptyState
            variant="first-launch"
            title="No tracks"
            description="This playlist/album has no tracks yet"
          />
        }
      />

      {/* Download Options Sheet */}
      <Sheet
        isOpen={showDownloadSheet}
        onClose={() => setShowDownloadSheet(false)}
        title={set.status === 'completed' ? 'Downloaded' : 'Download Options'}
        size="md"
      >
        <View style="gap-2">
          {set.status === 'completed' && (
            <Pressable
              onPress={() => {
                setShowDownloadSheet(false);
                router.push(`/library/${set.id}`); // Navigate to play
              }}
              style="flex-row items-center gap-3 p-4 rounded-lg active:bg-surface-hover"
            >
              <Icons.Play size="lg" color="var(--color-accent-primary)" />
              <Text style="text-body-lg text-text-primary">Play Offline</Text>
            </Pressable>
          )}
          {set.status === 'partial' && (
            <Pressable
              onPress={() => { setShowDownloadSheet(false); startDownload(set.id); }}
              style="flex-row items-center gap-3 p-4 rounded-lg active:bg-surface-hover"
            >
              <Icons.DownloadCloud size="lg" color="var(--color-accent-primary)" />
              <Text style="text-body-lg text-text-primary">Download Remaining</Text>
            </Pressable>
          )}
          <Pressable
            onPress={() => { setShowDownloadSheet(false); removeDownload(set.id); }}
            style="flex-row items-center gap-3 p-4 rounded-lg active:bg-surface-hover"
          >
            <Icons.Trash size="lg" color="var(--color-danger-primary)" />
            <Text style="text-body-lg text-danger-primary">Remove Download</Text>
          </Pressable>
        </View>
      </Sheet>

      {/* Track Options Sheet */}
      <ActionSheet
        isOpen={showOptionsSheet}
        onClose={() => setShowOptionsSheet(false)}
        title="Track Options"
        options={[
          { label: 'Play', onPress: () => { setShowOptionsSheet(false); }, icon: <Icons.Play size="md" color="var(--color-accent-primary)" /> },
          { label: 'Add to Queue', onPress: () => { setShowOptionsSheet(false); }, icon: <Icons.Plus size="md" color="var(--color-icon-secondary)" /> },
          { label: 'View Album', onPress: () => { setShowOptionsSheet(false); }, icon: <Icons.Album size="md" color="var(--color-icon-secondary)" /> },
          { label: 'View Artist', onPress: () => { setShowOptionsSheet(false); }, icon: <Icons.User size="md" color="var(--color-icon-secondary)" /> },
          { label: 'Share', onPress: () => { setShowOptionsSheet(false); }, icon: <Icons.Share size="md" color="var(--color-icon-secondary)" /> },
        ]}
      />
    </View>
  );
}

// Need to import useLibraryStore and usePlayerStore
import { useLibraryStore, usePlayerStore } from '@/stores';
import { ProgressRing } from '@/components/primitives';