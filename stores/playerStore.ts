import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { Audio } from 'expo-av';
import { Track, type TrackStatus } from '@/models';
import { useLibraryStore } from './libraryStore';

interface PlayerState {
  // Current track
  currentTrack: Track | null;
  currentTrackId: string | null;

  // Playback state
  isPlaying: boolean;
  position: number; // milliseconds
  duration: number; // milliseconds
  buffered: number; // milliseconds

  // Queue
  queue: Track[];
  queueIndex: number;
  repeatMode: 'off' | 'all' | 'one';
  shuffleEnabled: boolean;

  // Audio settings
  volume: number; // 0-1
  speed: number; // 0.5 - 3.5
  sleepTimerEndAt: number | null; // timestamp when timer ends

  // Audio object
  sound: Audio.Sound | null;

  // Actions
  loadTrack: (track: Track, queueContext?: Track[]) => Promise<void>;
  play: () => Promise<void>;
  pause: () => Promise<void>;
  togglePlay: () => Promise<void>;
  seek: (positionMs: number) => Promise<void>;
  skipNext: () => Promise<void>;
  skipPrevious: () => Promise<void>;
  setVolume: (volume: number) => Promise<void>;
  setSpeed: (speed: number) => Promise<void>;
  setRepeatMode: (mode: 'off' | 'all' | 'one') => void;
  toggleShuffle: () => void;
  setQueue: (tracks: Track[], startIndex?: number) => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
  setSleepTimer: (minutes: number | null) => void;
  cleanup: () => Promise<void>;
  updatePosition: (position: number) => void;
}

const DEFAULT_SPEED = 1;
const SPEED_PRESETS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5];

export const usePlayerStore = create<PlayerState>((set, get) => ({
  // Initial state
  currentTrack: null,
  currentTrackId: null,
  isPlaying: false,
  position: 0,
  duration: 0,
  buffered: 0,
  queue: [],
  queueIndex: -1,
  repeatMode: 'off',
  shuffleEnabled: false,
  volume: 1,
  speed: DEFAULT_SPEED,
  sleepTimerEndAt: null,
  sound: null,

  // Load a track and optionally set queue context
  loadTrack: async (track, queueContext) => {
    const { sound, cleanup } = get();

    // Cleanup existing sound
    if (sound) {
      try {
        await sound.unloadAsync();
      } catch (e) {
        console.warn('Error unloading sound:', e);
      }
    }

    if (!track.filePath) {
      console.error('Track has no file path:', track.id);
      return;
    }

    try {
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: track.filePath },
        { shouldPlay: false, volume: get().volume, rate: get().speed, isLooping: false },
        (status) => {
          if (status.isLoaded) {
            set({
              duration: status.durationMillis || 0,
              buffered: status.bufferedMillis || 0,
            });
          }
          if (status.didJustFinish && !status.isLooping) {
            get().skipNext();
          }
          if (status.isLoaded) {
            set({ position: status.positionMillis || 0 });
          }
        }
      );

      // Set queue if provided
      if (queueContext && queueContext.length > 0) {
        const startIndex = queueContext.findIndex((t) => t.id === track.id);
        set({
          queue: queueContext,
          queueIndex: startIndex >= 0 ? startIndex : 0,
        });
      }

      set({
        currentTrack: track,
        currentTrackId: track.id,
        sound: newSound,
        isPlaying: false,
        position: 0,
      });

      // Auto-play
      await newSound.playAsync();
      set({ isPlaying: true });

      // Update played position in database
      const libraryStore = useLibraryStore.getState();
      const dbTrack = libraryStore.tracks.get(track.downloadSetId)?.find((t) => t.id === track.id);
      if (dbTrack) {
        // Update played position periodically
      }
    } catch (error) {
      console.error('Error loading track:', error);
      set({ currentTrack: null, currentTrackId: null, sound: null });
    }
  },

  play: async () => {
    const { sound } = get();
    if (sound) {
      await sound.playAsync();
      set({ isPlaying: true });
    }
  },

  pause: async () => {
    const { sound } = get();
    if (sound) {
      await sound.pauseAsync();
      set({ isPlaying: false });
    }
  },

  togglePlay: async () => {
    const { isPlaying } = get();
    if (isPlaying) {
      await get().pause();
    } else {
      await get().play();
    }
  },

  seek: async (positionMs) => {
    const { sound, duration } = get();
    if (sound) {
      const clampedPosition = Math.max(0, Math.min(positionMs, duration));
      await sound.setPositionAsync(clampedPosition);
      set({ position: clampedPosition });
    }
  },

  skipNext: async () => {
    const { queue, queueIndex, repeatMode, shuffleEnabled, loadTrack } = get();
    if (queue.length === 0) return;

    let nextIndex = queueIndex + 1;

    if (nextIndex >= queue.length) {
      if (repeatMode === 'all') {
        nextIndex = 0;
      } else {
        // End of queue
        set({ isPlaying: false });
        return;
      }
    }

    if (shuffleEnabled && queue.length > 1) {
      // Simple shuffle: pick random next (not current)
      let randomIndex = Math.floor(Math.random() * queue.length);
      while (randomIndex === queueIndex && queue.length > 1) {
        randomIndex = Math.floor(Math.random() * queue.length);
      }
      nextIndex = randomIndex;
    }

    const nextTrack = queue[nextIndex];
    if (nextTrack) {
      set({ queueIndex: nextIndex });
      await loadTrack(nextTrack);
    }
  },

  skipPrevious: async () => {
    const { queue, queueIndex, position, loadTrack } = get();
    if (queue.length === 0) return;

    // If more than 3 seconds in, restart current track
    if (position > 3000) {
      await get().seek(0);
      return;
    }

    let prevIndex = queueIndex - 1;
    if (prevIndex < 0) {
      prevIndex = queue.length - 1;
    }

    const prevTrack = queue[prevIndex];
    if (prevTrack) {
      set({ queueIndex: prevIndex });
      await loadTrack(prevTrack);
    }
  },

  setVolume: async (volume) => {
    const { sound } = get();
    const clampedVolume = Math.max(0, Math.min(1, volume));
    if (sound) {
      await sound.setVolumeAsync(clampedVolume);
    }
    set({ volume: clampedVolume });
  },

  setSpeed: async (speed) => {
    const { sound } = get();
    const clampedSpeed = Math.max(0.5, Math.min(3.5, speed));
    if (sound) {
      await sound.setRateAsync(clampedSpeed, false);
    }
    set({ speed: clampedSpeed });
  },

  setRepeatMode: (mode) => set({ repeatMode: mode }),

  toggleShuffle: () => set((state) => ({ shuffleEnabled: !state.shuffleEnabled })),

  setQueue: (tracks, startIndex = 0) => {
    const clampedIndex = Math.max(0, Math.min(startIndex, tracks.length - 1));
    set({
      queue: tracks,
      queueIndex: clampedIndex,
    });
    if (tracks[clampedIndex]) {
      get().loadTrack(tracks[clampedIndex], tracks);
    }
  },

  addToQueue: (track) => {
    set((state) => ({
      queue: [...state.queue, track],
    }));
  },

  removeFromQueue: (index) => {
    set((state) => {
      const newQueue = state.queue.filter((_, i) => i !== index);
      let newIndex = state.queueIndex;
      if (index < state.queueIndex) {
        newIndex = state.queueIndex - 1;
      } else if (index === state.queueIndex && newQueue.length > 0) {
        newIndex = Math.min(state.queueIndex, newQueue.length - 1);
      }
      return {
        queue: newQueue,
        queueIndex: newIndex,
      };
    });
  },

  reorderQueue: (fromIndex, toIndex) => {
    set((state) => {
      const newQueue = [...state.queue];
      const [removed] = newQueue.splice(fromIndex, 1);
      newQueue.splice(toIndex, 0, removed);

      let newIndex = state.queueIndex;
      if (state.queueIndex === fromIndex) {
        newIndex = toIndex;
      } else if (fromIndex < state.queueIndex && toIndex >= state.queueIndex) {
        newIndex = state.queueIndex - 1;
      } else if (fromIndex > state.queueIndex && toIndex <= state.queueIndex) {
        newIndex = state.queueIndex + 1;
      }

      return {
        queue: newQueue,
        queueIndex: newIndex,
      };
    });
  },

  clearQueue: () => set({ queue: [], queueIndex: -1 }),

  setSleepTimer: (minutes) => {
    if (minutes === null) {
      set({ sleepTimerEndAt: null });
    } else {
      set({ sleepTimerEndAt: Date.now() + minutes * 60 * 1000 });
    }
  },

  cleanup: async () => {
    const { sound, sleepTimerEndAt } = get();
    if (sound) {
      try {
        await sound.unloadAsync();
      } catch (e) {
        console.warn('Error cleaning up sound:', e);
      }
    }
    set({
      currentTrack: null,
      currentTrackId: null,
      sound: null,
      isPlaying: false,
      position: 0,
      duration: 0,
      sleepTimerEndAt: null,
    });
  },

  updatePosition: (position) => set({ position }),
}));

// Selectors
export const usePlayer = () =>
  usePlayerStore(
    useShallow((state) => ({
      currentTrack: state.currentTrack,
      isPlaying: state.isPlaying,
      position: state.position,
      duration: state.duration,
      buffered: state.buffered,
      volume: state.volume,
      speed: state.speed,
      repeatMode: state.repeatMode,
      shuffleEnabled: state.shuffleEnabled,
      queue: state.queue,
      queueIndex: state.queueIndex,
      sleepTimerEndAt: state.sleepTimerEndAt,
      progress: state.duration > 0 ? state.position / state.duration : 0,
    }))
  );

export const usePlayerActions = () =>
  usePlayerStore(
    useShallow((state) => ({
      play: state.play,
      pause: state.pause,
      togglePlay: state.togglePlay,
      seek: state.seek,
      skipNext: state.skipNext,
      skipPrevious: state.skipPrevious,
      setVolume: state.setVolume,
      setSpeed: state.setSpeed,
      setRepeatMode: state.setRepeatMode,
      toggleShuffle: state.toggleShuffle,
      setQueue: state.setQueue,
      addToQueue: state.addToQueue,
      removeFromQueue: state.removeFromQueue,
      reorderQueue: state.reorderQueue,
      clearQueue: state.clearQueue,
      setSleepTimer: state.setSleepTimer,
      loadTrack: state.loadTrack,
    }))
  );