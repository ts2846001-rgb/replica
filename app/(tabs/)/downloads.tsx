'use client';

import { View, Text, FlatList, Pressable, TextInput, ViewStyle } from 'react-native';
import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { useFilteredLibrary, useLibraryStore } from '@/stores';
import { Card, Badge, ProgressBar, Icons, Avatar } from '@/components/primitives';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

type FilterType = 'all' | 'playlist' | 'album' | 'show';
type SortOption = 'recent' | 'name' | 'size';

const FILTERS: { value: FilterType; label: string; icon: typeof Icons.Playlist }[] = [
  { value: 'all', label: 'All', icon: Icons.Library },
  { value: 'playlist', label: 'Playlists', icon: Icons.Playlist },
  { value: 'album', label: 'Albums', icon: Icons.Album },
  { value: 'show', label: 'Podcasts', icon: Icons.Podcast },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'recent', label: 'Recently Added' },
  { value: 'name', label: 'Name' },
  { value: 'size', label: 'Size' },
];

export default function DownloadsScreen() {
  const router = useRouter();
  const { downloadSets, isLoading, loadLibrary, subscribeToLibrary, setFilterType, setSearchQuery, setSort } = useLibraryStore();
  const filteredSets = useFilteredLibrary();

  const [searchQuery, setSearchQueryState] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadLibrary();
    const unsubscribe = subscribeToLibrary();
    return unsubscribe;
  }, [loadLibrary, subscribeToLibrary]);

  useEffect(() => {
    setFilterType(activeFilter);
    setSearchQuery(searchQuery);
    setSort(sortBy, 'desc');
  }, [activeFilter, searchQuery, sortBy, setFilterType, setSearchQuery, setSort]);

  const handleSearchChange = (text: string) => {
    setSearchQueryState(text);
  };

  const handleFilterPress = (filter: FilterType) => {
    setActiveFilter(filter);
    setShowFilters(false);
  };

  const handleSortPress = (sort: SortOption) => {
    setSortBy(sort);
    setShowFilters(false);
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
        <View style="flex-row items-center gap-2 flex-wrap">
          <Text style="text-headline-sm text-text-primary truncate">{item.name}</Text>
          <Badge variant="outline" size="sm">{item.type}</Badge>
          {item.status !== 'idle' && item.status !== 'completed' && (
            <Badge variant={item.status === 'downloading' ? 'accent' : item.status === 'error' ? 'danger' : 'warning'} size="sm">
              {item.displayStatus}
            </Badge>
          )}
        </View>
        <Text style="text-body-sm text-text-tertiary">
          {item.trackCount} tracks · {item.downloadedCount} downloaded
        </Text>
        {item.status === 'downloading' && (
          <ProgressBar progress={item.progress} height={3} variant="downloading" showLabel={false} />
        )}
        {item.status === 'partial' && (
          <ProgressBar progress={item.progress} height={3} variant="downloading" showLabel={false} />
        )}
      </View>
      <View style="flex-row items-center gap-2">
        {item.status === 'completed' && <Icons.CheckCircle size="lg" color="var(--color-success-primary)" />}
        {item.status === 'downloading' && <Icons.Loader size="lg" color="var(--color-accent-primary)" />}
        {item.status === 'error' && <Icons.AlertCircle size="lg" color="var(--color-danger-primary)" />}
        {item.status === 'idle' && item.downloadedCount === 0 && <Icons.Download size="lg" color="var(--color-icon-tertiary)" />}
        <Icons.ChevronRight size="md" color="var(--color-icon-tertiary)" />
      </View>
    </Pressable>
  );

  const renderSkeleton = () => (
    <View style="p-3" key={Math.random()}>
      <Skeleton variant="rectangular" width="100%" height={64} />
    </View>
  );

  // Group by type for section headers
  const groupedSets = useMemo(() => {
    const groups: Record<string, typeof downloadSets> = {};
    filteredSets.forEach((set) => {
      if (!groups[set.type]) groups[set.type] = [];
      groups[set.type].push(set);
    });
    return groups;
  }, [filteredSets]);

  if (isLoading) {
    return (
      <View style="flex-1 p-4">
        <FlatList
          data={Array(6)}
          renderItem={renderSkeleton}
          keyExtractor={(_, i) => `skeleton-${i}`}
          ListHeaderComponent={<DownloadsHeader onFilterPress={() => setShowFilters(true)} searchQuery={searchQuery} onSearchChange={handleSearchChange} />}
        />
      </View>
    );
  }

  if (filteredSets.length === 0) {
    return (
      <View style="flex-1">
        <DownloadsHeader onFilterPress={() => setShowFilters(true)} searchQuery={searchQuery} onSearchChange={handleSearchChange} />
        <EmptyState
          variant={searchQuery ? 'search-empty' : 'first-launch'}
          title={searchQuery ? 'No results' : 'No downloads yet'}
          description={searchQuery ? 'Try different search terms' : 'Import music to start downloading'}
          actionLabel={searchQuery ? undefined : 'Import Music'}
          onAction={searchQuery ? undefined : () => router.push('/library')}
        />
      </View>
    );
  }

  return (
    <View style="flex-1 bg-bg-primary">
      <DownloadsHeader onFilterPress={() => setShowFilters(true)} searchQuery={searchQuery} onSearchChange={handleSearchChange} />
      <FlatList
        data={Object.entries(groupedSets)}
        renderItem={({ item }) => {
          const [type, sets] = item;
          return (
            <View key={type} style="mb-6">
              <Text style="text-title-md text-text-secondary px-4 mb-3 uppercase tracking-wide">{type}s</Text>
              <FlatList
                data={sets}
                renderItem={renderItem}
                keyExtractor={(s) => s.id}
                nestedScrollEnabled={false}
              />
            </View>
          );
        }}
        keyExtractor={(item) => item[0]}
        ListFooterComponent={<View style="h-24" />}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={loadLibrary} colors={['var(--color-accent-primary)']} />
        }
      />
    </View>
  );
}

function DownloadsHeader({
  onFilterPress,
  searchQuery,
  onSearchChange,
}: { onFilterPress: () => void; searchQuery: string; onSearchChange: (text: string) => void }) {
  return (
    <View style="p-4 gap-3">
      <View style="flex-row justify-between items-center">
        <Text style="text-display-md">Downloads</Text>
        <Pressable onPress={onFilterPress} style="flex-row items-center gap-2 px-3 py-2 bg-surface-secondary rounded-lg active:bg-surface-hover">
          <Icons.Filter size="sm" color="var(--color-icon-secondary)" />
          <Text style="text-title-md text-text-secondary">Filters</Text>
        </Pressable>
      </View>
      <View style="relative">
        <Icons.Search size="md" color="var(--color-icon-tertiary)" style="absolute left-3 top-1/2 -translate-y-1/2" />
        <TextInput
          placeholder="Search downloads..."
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholderTextColor="var(--color-text-disabled)"
          style="w-full bg-surface-primary border-input rounded-input px-10 py-2 pl-10 text-text-primary font-body-md focus:border-focus focus:shadow-focus"
        />
      </View>
    </View>
  );
}