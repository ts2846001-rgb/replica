'use client';

import { View, Text, Pressable, Animated, ViewStyle, Image, StyleSheet } from 'react-native';
import { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { usePlayerStore, usePlayer, usePlayerActions } from '@/stores';
import { Icons, ProgressBar, Button } from '@/components/primitives';
import { Sheet } from '@/components/primitives';

interface MiniPlayerContextValue {
  isExpanded: boolean;
  expand: () => void;
  collapse: () => void;
  toggle: () => void;
}

const MiniPlayerContext = createContext<MiniPlayerContextValue | null>(null);

export function MiniPlayerProvider({ children }: { children: ReactNode }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const translateY = useRef(new Animated.Value(0)).current;

  const expand = () => {
    setIsExpanded(true);
    Animated.timing(translateY, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const collapse = () => {
    setIsExpanded(false);
    Animated.timing(translateY, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  };

  const toggle = () => {
    if (isExpanded) collapse();
    else expand();
  };

  return (
    <MiniPlayerContext.Provider value={{ isExpanded, expand, collapse, toggle }}>
      {children}
      <MiniPlayer translateY={translateY} onExpand={expand} onCollapse={collapse} />
      {isExpanded && <FullPlayer onCollapse={collapse} />}
    </MiniPlayerContext.Provider>
  );
}

export function useMiniPlayer() {
  const context = useContext(MiniPlayerContext);
  if (!context) {
    throw new Error('useMiniPlayer must be used within a MiniPlayerProvider');
  }
  return context;
}

function MiniPlayer({ translateY, onExpand, onCollapse }: { translateY: Animated.Value; onExpand: () => void; onCollapse: () => void }) {
  const { currentTrack, isPlaying, progress, position, duration } = usePlayer();
  const { togglePlay, skipNext, skipPrevious } = usePlayerActions();

  if (!currentTrack) return null;

  const animatedStyle = {
    transform: [{ translateY: translateY.interpolate({ inputRange: [0, 1], outputRange: [0, 80] }) }],
  };

  return (
    <Animated.View style={[{ position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 500 }, animatedStyle]}>
      <Pressable onPress={onExpand} style="bg-surface-primary border-t border-border-divider shadow-player">
        <View style="flex-row items-center justify-between px-4 py-3 h-18">
          {/* Track Info */}
          <Pressable onPress={onExpand} style="flex-row items-center gap-3 flex-1 min-w-0">
            <View style="w-14 h-14 rounded-sm bg-surface-secondary overflow-hidden flex-shrink-0">
              {currentTrack.artUri ? (
                <Image source={{ uri: currentTrack.artUri }} style="w-full h-full" resizeMode="cover" />
              ) : (
                <View style="w-full h-full bg-surface-tertiary items-center justify-center">
                  <Icons.Music size="lg" color="var(--color-icon-tertiary)" />
                </View>
              )}
            </View>
            <View style="flex-1 min-w-0 gap-1">
              <Text style="text-body-md text-text-primary truncate">{currentTrack.title}</Text>
              <Text style="text-body-sm text-text-tertiary truncate">{currentTrack.displayArtist}</Text>
            </View>
          </Pressable>

          {/* Controls */}
          <View style="flex-row items-center gap-4">
            <Pressable onPress={skipPrevious} style="p-2 -m-2" accessibilityLabel="Previous">
              <Icons.SkipBack size="lg" color="var(--color-icon-primary)" />
            </Pressable>
            <Pressable onPress={togglePlay} style="p-2 -m-2" accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
              {isPlaying ? (
                <Icons.Pause size="xl" color="var(--color-icon-primary)" />
              ) : (
                <Icons.Play size="xl" color="var(--color-icon-primary)" />
              )}
            </Pressable>
            <Pressable onPress={skipNext} style="p-2 -m-2" accessibilityLabel="Next">
              <Icons.SkipForward size="lg" color="var(--color-icon-primary)" />
            </Pressable>
          </View>
        </View>

        {/* Progress Bar */}
        <ProgressBar
          progress={progress}
          height={2}
          variant="downloading"
          showLabel={false}
          style="px-4 pb-2"
        />
      </Pressable>
    </Animated.View>
  );
}

function FullPlayer({ onCollapse }: { onCollapse: () => void }) {
  const {
    currentTrack,
    isPlaying,
    position,
    duration,
    volume,
    speed,
    repeatMode,
    shuffleEnabled,
    queue,
    queueIndex,
    sleepTimerEndAt,
  } = usePlayer();
  const {
    togglePlay,
    seek,
    skipNext,
    skipPrevious,
    setVolume,
    setSpeed,
    setRepeatMode,
    toggleShuffle,
    setSleepTimer,
    removeFromQueue,
    reorderQueue,
  } = usePlayerActions();

  if (!currentTrack) return null;

  const formatTime = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    const secs = Math.floor((ms % 60000) / 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleProgressPress = (e: any) => {
    const { locationX, layout } = e.nativeEvent;
    const progress = locationX / layout.width;
    seek(progress * duration);
  };

  return (
    <Sheet
      isOpen={true}
      onClose={onCollapse}
      size="full"
      showHandle={true}
      closeOnOverlayPress={false}
    >
      <View style="flex-1 gap-6 px-6 pb-8">
        {/* Artwork */}
        <View style="items-center">
          <View style="w-80 h-80 rounded-lg overflow-hidden shadow-xl bg-surface-secondary">
            {currentTrack.artUri ? (
              <Image source={{ uri: currentTrack.artUri }} style="w-full h-full" resizeMode="cover" />
            ) : (
              <View style="w-full h-full items-center justify-center">
                <Icons.Music size="2xl" color="var(--color-icon-tertiary)" />
              </View>
            )}
          </View>
        </View>

        {/* Track Info */}
        <View style="items-center text-center gap-2">
          <Text style="text-headline-lg text-text-primary truncate w-full">{currentTrack.title}</Text>
          <Text style="text-body-md text-text-secondary truncate w-full">{currentTrack.displayArtist}</Text>
          {currentTrack.album && currentTrack.album !== currentTrack.displayArtist && (
            <Text style="text-body-sm text-text-tertiary">{currentTrack.album}</Text>
          )}
          <View style="flex-row items-center gap-2 mt-2">
            <Badge variant={currentTrack.isDownloaded ? 'success' : 'outline'} size="sm">
              {currentTrack.isDownloaded ? 'Offline' : 'Online'}
            </Badge>
          </View>
        </View>

        {/* Progress */}
        <View style="gap-2">
          <Pressable onPress={handleProgressPress} style="h-12">
            <ProgressBar
              progress={duration > 0 ? position / duration : 0}
              height={4}
              variant="downloading"
              showLabel={false}
              style="mt-4"
            />
          </Pressable>
          <View style="flex-row justify-between px-2">
            <Text style="text-mono-sm text-text-secondary">{formatTime(position)}</Text>
            <Text style="text-mono-sm text-text-secondary">{formatTime(duration)}</Text>
          </View>
        </View>

        {/* Main Controls */}
        <View style="flex-row items-center justify-center gap-6">
          {/* Shuffle */}
          <Pressable onPress={toggleShuffle} style={[
            'p-2 -m-2',
            shuffleEnabled && 'text-accent-primary',
          ]} accessibilityLabel="Shuffle">
            <Icons.Shuffle size="lg" color={shuffleEnabled ? 'var(--color-accent-primary)' : 'var(--color-icon-secondary)'} />
          </Pressable>

          {/* Previous */}
          <Pressable onPress={skipPrevious} style="p-2 -m-2" accessibilityLabel="Previous">
            <Icons.SkipBack size="xl" color="var(--color-icon-primary)" />
          </Pressable>

          {/* Play/Pause */}
          <Pressable onPress={togglePlay} style="p-4 -m-4" accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
            <View style="w-16 h-16 rounded-full bg-accent-primary items-center justify-center shadow-lg">
              {isPlaying ? (
                <Icons.Pause size="2xl" color="var(--color-onAccent)" />
              ) : (
                <Icons.Play size="2xl" color="var(--color-onAccent)" style={{ marginLeft: 2 }} />
              )}
            </View>
          </Pressable>

          {/* Next */}
          <Pressable onPress={skipNext} style="p-2 -m-2" accessibilityLabel="Next">
            <Icons.SkipForward size="xl" color="var(--color-icon-primary)" />
          </Pressable>

          {/* Repeat */}
          <Pressable onPress={() => setRepeatMode(repeatMode === 'off' ? 'all' : repeatMode === 'all' ? 'one' : 'off')} style={[
            'p-2 -m-2',
            repeatMode !== 'off' && 'text-accent-primary',
          ]} accessibilityLabel={`Repeat: ${repeatMode}`}>
            {repeatMode === 'one' ? (
              <Icons.Repeat1 size="lg" color="var(--color-accent-primary)" />
            ) : repeatMode === 'all' ? (
              <Icons.Repeat size="lg" color="var(--color-accent-primary)" />
            ) : (
              <Icons.Repeat size="lg" color="var(--color-icon-secondary)" />
            )}
          </Pressable>
        </View>

        {/* Secondary Controls */}
        <View style="flex-row items-center justify-center gap-8 mt-6">
          {/* Speed */}
          <Pressable onPress={() => setShowSpeedSheet(true)} style="flex-row items-center gap-2 p-2 rounded-lg active:bg-surface-hover">
            <Icons.Zap size="md" color="var(--color-icon-secondary)" />
            <Text style="text-title-md text-text-primary">{speed}x</Text>
          </Pressable>

          {/* Sleep Timer */}
          <Pressable onPress={() => setShowSleepSheet(true)} style="flex-row items-center gap-2 p-2 rounded-lg active:bg-surface-hover">
            <Icons.Moon size="md" color="var(--color-icon-secondary)" />
            {sleepTimerEndAt ? (
              <Text style="text-title-md text-accent-primary">{formatTime(sleepTimerEndAt - Date.now())}</Text>
            ) : (
              <Text style="text-title-md text-text-secondary">Off</Text>
            )}
          </Pressable>

          {/* Queue */}
          <Pressable onPress={() => setShowQueueSheet(true)} style="flex-row items-center gap-2 p-2 rounded-lg active:bg-surface-hover">
            <Icons.List size="md" color="var(--color-icon-secondary)" />
            <Text style="text-title-md text-text-primary">{queue.length}</Text>
          </Pressable>
        </View>

        {/* Queue Sheet */}
        <QueueSheet queue={queue} queueIndex={queueIndex} onClose={() => setShowQueueSheet(false)} onRemove={removeFromQueue} onReorder={reorderQueue} />

        {/* Speed Sheet */}
        <SpeedSheet speed={speed} onClose={() => setShowSpeedSheet(false)} onSelect={setSpeed} />

        {/* Sleep Sheet */}
        <SleepSheet timerEndAt={sleepTimerEndAt} onClose={() => setShowSleepSheet(false)} onSelect={setSleepTimer} />
      </View>
    </Sheet>
  );
}

// Queue Sheet
function QueueSheet({
  queue,
  queueIndex,
  onClose,
  onRemove,
  onReorder,
}: {
  queue: any[];
  queueIndex: number;
  onClose: () => void;
  onRemove: (index: number) => void;
  onReorder: (from: number, to: number) => void;
}) {
  const [showQueue, setShowQueue] = useState(false);

  return (
    <>
      <Pressable onPress={() => setShowQueue(true)} style="absolute bottom-0 left-0 right-0" />
      <Sheet
        isOpen={showQueue}
        onClose={() => setShowQueue(false)}
        title="Play Queue"
        size="lg"
      >
        {queue.length === 0 ? (
          <EmptyState variant="no-results" title="Queue is empty" description="Add tracks to play next" />
        ) : (
          <FlatList
            data={queue}
            renderItem={({ item, index }) => (
              <Pressable
                style={[
                  'flex-row items-center gap-3 py-3 px-2 rounded-lg',
                  'active:bg-surface-hover',
                  index === queueIndex && 'bg-accent-subtle',
                ]}
                onPress={() => {}}
              >
                <Text style="text-mono-sm text-text-tertiary w-8 text-right">{index + 1}.</Text>
                <View style="w-10 h-10 rounded-sm bg-surface-secondary overflow-hidden flex-shrink-0">
                  {item.artUri ? (
                    <Image source={{ uri: item.artUri }} style="w-full h-full" resizeMode="cover" />
                  ) : (
                    <Icons.Music size="md" color="var(--color-icon-tertiary)" />
                  )}
                </View>
                <View style="flex-1 min-w-0 gap-1">
                  <Text style="text-body-md text-text-primary truncate">{item.title}</Text>
                  <Text style="text-body-sm text-text-tertiary truncate">{item.displayArtist}</Text>
                </View>
                <Pressable onPress={() => onRemove(index)} style="p-2 -m-2">
                  <Icons.Close size="md" color="var(--color-icon-tertiary)" />
                </Pressable>
              </Pressable>
            )}
            keyExtractor={(item) => item.id}
            ListFooterComponent={<View style="h-24" />}
          />
        )}
      </Sheet>
    </>
  );
}

// Speed Sheet
function SpeedSheet({
  speed,
  onClose,
  onSelect,
}: {
  speed: number;
  onClose: () => void;
  onSelect: (speed: number) => void;
}) {
  const [showSpeed, setShowSpeed] = useState(false);
  const presets = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5];

  return (
    <>
      <Pressable onPress={() => setShowSpeed(true)} style="absolute" />
      <Sheet
        isOpen={showSpeed}
        onClose={() => setShowSpeed(false)}
        title="Playback Speed"
        size="md"
      >
        <View style="gap-2">
          {presets.map((preset) => (
            <Pressable
              key={preset}
              onPress={() => { onSelect(preset); setShowSpeed(false); }}
              style={[
                'flex-row items-center justify-between p-4 rounded-lg',
                'active:bg-surface-hover',
                speed === preset && 'bg-accent-subtle',
              ]}
              accessibilityRole="radio"
              accessibilityState={{ checked: speed === preset }}
            >
              <Text style="text-body-lg text-text-primary">{preset}x</Text>
              {speed === preset && <Icons.CheckCircle size="lg" color="var(--color-accent-primary)" />}
            </Pressable>
          ))}
        </View>
      </Sheet>
    </>
  );
}

// Sleep Sheet
function SleepSheet({
  timerEndAt,
  onClose,
  onSelect,
}: {
  timerEndAt: number | null;
  onClose: () => void;
  onSelect: (minutes: number | null) => void;
}) {
  const [showSleep, setShowSleep] = useState(false);
  const presets = [
    { value: 15, label: '15 minutes' },
    { value: 30, label: '30 minutes' },
    { value: 45, label: '45 minutes' },
    { value: 60, label: '1 hour' },
    { value: null, label: 'End of episode' },
  ];

  return (
    <>
      <Pressable onPress={() => setShowSleep(true)} style="absolute" />
      <Sheet
        isOpen={showSleep}
        onClose={() => setShowSleep(false)}
        title="Sleep Timer"
        size="md"
      >
        <View style="gap-2">
          {presets.map((preset) => (
            <Pressable
              key={preset.value}
              onPress={() => { onSelect(preset.value); setShowSleep(false); }}
              style={[
                'flex-row items-center justify-between p-4 rounded-lg',
                'active:bg-surface-hover',
                (timerEndAt && preset.value && timerEndAt - Date.now() <= preset.value * 60 * 1000) && 'bg-accent-subtle',
              ]}
              accessibilityRole="radio"
              accessibilityState={{ checked: timerEndAt && preset.value && timerEndAt - Date.now() <= preset.value * 60 * 1000 }}
            >
              <Text style="text-body-lg text-text-primary">{preset.label}</Text>
              {(timerEndAt && preset.value && timerEndAt - Date.now() <= preset.value * 60 * 1000) && (
                <Icons.CheckCircle size="lg" color="var(--color-accent-primary)" />
              )}
            </Pressable>
          ))}
          <View style="pt-2 border-t border-border-divider" />
          <Pressable
            onPress={() => { onSelect(null); setShowSleep(false); }}
            style="flex-row items-center justify-center p-4 rounded-lg active:bg-surface-hover"
          >
            <Text style="text-body-md text-danger-primary">Cancel Timer</Text>
          </Pressable>
        </View>
      </Sheet>
    </>
  );
}