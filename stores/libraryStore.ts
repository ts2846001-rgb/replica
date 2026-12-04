import { create } from 'zustand';
import { database, DownloadSet, Track, type DownloadSetType, type DownloadQuality } from '@/models';
import { observe } from '@nozbe/watermelondb';
import { useShallow } from 'zustand/react/shallow';

interface LibraryState {
  // Data
  downloadSets: DownloadSet[];
  tracks: Map<string, Track[]>; // key: downloadSetId
  isLoading: boolean;
  error: string | null;

  // Filters
  filterType: DownloadSetType | 'all';
  searchQuery: string;
  sortBy: 'recent' | 'name' | 'size';
  sortOrder: 'asc' | 'desc';

  // Actions
  setFilterType: (type: DownloadSetType | 'all') => void;
  setSearchQuery: (query: string) => void;
  setSort: (by: 'recent' | 'name' | 'size', order?: 'asc' | 'desc') => void;

  // Data operations
  loadLibrary: () => Promise<void>;
  subscribeToLibrary: () => () => void;
  createDownloadSet: (data: CreateDownloadSetData) => Promise<DownloadSet>;
  updateDownloadSet: (id: string, updates: Partial<DownloadSet>) => Promise<void>;
  deleteDownloadSet: (id: string) => Promise<void>;
  startDownload: (setId: string) => Promise<void>;
  cancelDownload: (setId: string) => Promise<void>;
  removeDownload: (setId: string) => Promise<void>;
  getDownloadProgress: (setId: string) => { total: number; completed: number; currentTrack: Track | null };
}

interface CreateDownloadSetData {
  type: DownloadSetType;
  name: string;
  artUri?: string;
  trackCount: number;
  quality: DownloadQuality;
}

const STORAGE_DIR = 'downloads';

export const useLibraryStore = create<LibraryState>((set, get) => ({
  // Initial state
  downloadSets: [],
  tracks: new Map(),
  isLoading: true,
  error: null,
  filterType: 'all',
  searchQuery: '',
  sortBy: 'recent',
  sortOrder: 'desc',

  // Filter actions
  setFilterType: (type) => set({ filterType: type }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setSort: (by, order = 'desc') => set({ sortBy: by, sortOrder: order }),

  // Load library from database
  loadLibrary: async () => {
    set({ isLoading: true, error: null });
    try {
      const setsCollection = database.get<DownloadSet>('download_sets');
      const tracksCollection = database.get<Track>('tracks');

      const sets = await setsCollection.query().fetch();
      const allTracks = await tracksCollection.query().fetch();

      // Group tracks by download_set_id
      const tracksMap = new Map<string, Track[]>();
      allTracks.forEach((track) => {
        const existing = tracksMap.get(track.downloadSetId) || [];
        existing.push(track);
        tracksMap.set(track.downloadSetId, existing);
      });

      // Sort tracks within each set by position
      tracksMap.forEach((tracks) => {
        tracks.sort((a, b) => a.position - b.position);
      });

      set({ downloadSets: sets, tracks: tracksMap, isLoading: false });
    } catch (error) {
      set({ error: String(error), isLoading: false });
    }
  },

  // Subscribe to real-time updates
  subscribeToLibrary: () => {
    const setsCollection = database.get<DownloadSet>('download_sets');
    const tracksCollection = database.get<Track>('tracks');

    const setsSubscription = setsCollection.query().observe().subscribe((sets) => {
      set({ downloadSets: sets });
    });

    const tracksSubscription = tracksCollection.query().observe().subscribe((tracks) => {
      const tracksMap = new Map<string, Track[]>();
      tracks.forEach((track) => {
        const existing = tracksMap.get(track.downloadSetId) || [];
        existing.push(track);
        tracksMap.set(track.downloadSetId, existing);
      });
      tracksMap.forEach((t) => t.sort((a, b) => a.position - b.position));
      set({ tracks: tracksMap });
    });

    return () => {
      setsSubscription.unsubscribe();
      tracksSubscription.unsubscribe();
    };
  },

  // Create a new download set (import media)
  createDownloadSet: async (data) => {
    const now = Date.now();
    const setId = crypto.randomUUID();

    await database.write(async () => {
      const setsCollection = database.get<DownloadSet>('download_sets');
      const tracksCollection = database.get<Track>('tracks');

      await setsCollection.create((s) => {
        s.id = setId;
        s.type = data.type;
        s.name = data.name;
        s.artUri = data.artUri;
        s.trackCount = data.trackCount;
        s.downloadedCount = 0;
        s.totalSizeBytes = 0;
        s.quality = data.quality;
        s.status = 'idle';
        s.createdAt = now;
        s.updatedAt = now;
      });

      // Tracks will be added separately via import flow
    });

    const newSet = await database.get<DownloadSet>('download_sets').find(setId);
    get().loadLibrary();
    return newSet;
  },

  // Update download set
  updateDownloadSet: async (id, updates) => {
    await database.write(async () => {
      const collection = database.get<DownloadSet>('download_sets');
      const record = await collection.find(id);
      await record.update((r) => {
        Object.entries(updates).forEach(([key, value]) => {
          if (key in r) {
            (r as any)[key] = value;
          }
        });
        r.updatedAt = Date.now();
      });
    });
    get().loadLibrary();
  },

  // Delete download set and its tracks
  deleteDownloadSet: async (id) => {
    await database.write(async () => {
      const setsCollection = database.get<DownloadSet>('download_sets');
      const tracksCollection = database.get<Track>('tracks');

      const setRecord = await setsCollection.find(id);
      const trackRecords = await tracksCollection.query().fetch();
      const setTracks = trackRecords.filter((t) => t.downloadSetId === id);

      // Delete files from filesystem
      for (const track of setTracks) {
        if (track.filePath) {
          try {
            await FileSystem.deleteAsync(track.filePath, { idempotent: true });
          } catch (e) {
            console.warn('Failed to delete file:', track.filePath, e);
          }
        }
      }

      // Delete tracks
      for (const track of setTracks) {
        await track.destroyPermanently();
      }

      // Delete set
      await setRecord.destroyPermanently();
    });
    get().loadLibrary();
  },

  // Start download simulation
  startDownload: async (setId) => {
    await get().updateDownloadSet(setId, { status: 'downloading' });

    const { tracks } = get();
    const setTracks = tracks.get(setId) || [];
    const pendingTracks = setTracks.filter((t) => t.status === 'pending' || t.status === 'failed');

    // Simulate download progress
    for (let i = 0; i < pendingTracks.length; i++) {
      const track = pendingTracks[i];

      // Update track to downloading
      await database.write(async () => {
        const trackCollection = database.get<Track>('tracks');
        const trackRecord = await trackCollection.find(track.id);
        await trackRecord.update((t) => {
          t.status = 'downloading';
          t.updatedAt = Date.now();
        });
      });

      // Simulate download time
      await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 1000));

      // Simulate file path (in real app, this would be actual file copy)
      const fileName = `${track.id}.mp3`;
      const filePath = `${FileSystem.documentDirectory}${STORAGE_DIR}/${setId}/${fileName}`;

      // Update track to downloaded
      await database.write(async () => {
        const trackCollection = database.get<Track>('tracks');
        const trackRecord = await trackCollection.find(track.id);
        await trackRecord.update((t) => {
          t.status = 'downloaded';
          t.filePath = filePath;
          t.updatedAt = Date.now();
        });

        // Update set counts
        const setCollection = database.get<DownloadSet>('download_sets');
        const setRecord = await setCollection.find(setId);
        await setRecord.update((s) => {
          s.downloadedCount = s.downloadedCount + 1;
          s.totalSizeBytes = s.totalSizeBytes + 5000000; // ~5MB per track
          s.updatedAt = Date.now();
          if (s.downloadedCount >= s.trackCount) {
            s.status = 'completed';
          } else {
            s.status = 'partial';
          }
        });
      });
    }

    // Final check
    const finalSet = await database.get<DownloadSet>('download_sets').find(setId);
    if (finalSet.downloadedCount === finalSet.trackCount) {
      await get().updateDownloadSet(setId, { status: 'completed' });
    } else if (finalSet.downloadedCount > 0) {
      await get().updateDownloadSet(setId, { status: 'partial' });
    }

    get().loadLibrary();
  },

  // Cancel download
  cancelDownload: async (setId) => {
    await get().updateDownloadSet(setId, { status: 'idle' });

    const { tracks } = get();
    const setTracks = tracks.get(setId) || [];
    const downloadingTracks = setTracks.filter((t) => t.status === 'downloading');

    await database.write(async () => {
      const trackCollection = database.get<Track>('tracks');
      for (const track of downloadingTracks) {
        const trackRecord = await trackCollection.find(track.id);
        await trackRecord.update((t) => {
          t.status = 'pending';
          t.updatedAt = Date.now();
        });
      }
    });

    get().loadLibrary();
  },

  // Remove download (delete files, keep metadata)
  removeDownload: async (setId) => {
    const { tracks } = get();
    const setTracks = tracks.get(setId) || [];
    const downloadedTracks = setTracks.filter((t) => t.status === 'downloaded');

    await database.write(async () => {
      const trackCollection = database.get<Track>('tracks');
      for (const track of downloadedTracks) {
        if (track.filePath) {
          try {
            await FileSystem.deleteAsync(track.filePath, { idempotent: true });
          } catch (e) {
            console.warn('Failed to delete file:', track.filePath, e);
          }
        }
        const trackRecord = await trackCollection.find(track.id);
        await trackRecord.update((t) => {
          t.status = 'pending';
          t.filePath = undefined;
          t.updatedAt = Date.now();
        });
      }

      const setCollection = database.get<DownloadSet>('download_sets');
      const setRecord = await setCollection.find(setId);
      await setRecord.update((s) => {
        s.downloadedCount = 0;
        s.totalSizeBytes = 0;
        s.status = 'idle';
        s.updatedAt = Date.now();
      });
    });

    get().loadLibrary();
  },

  // Get download progress
  getDownloadProgress: (setId) => {
    const { tracks, downloadSets } = get();
    const setTracks = tracks.get(setId) || [];
    const set = downloadSets.find((s) => s.id === setId);

    const completed = setTracks.filter((t) => t.status === 'downloaded').length;
    const currentTrack = setTracks.find((t) => t.status === 'downloading') || null;

    return {
      total: set?.trackCount || setTracks.length,
      completed,
      currentTrack,
    };
  },
}));

// Selectors for common use cases
export const useFilteredLibrary = () =>
  useLibraryStore(
    useShallow((state) => {
      let sets = state.downloadSets;

      // Filter by type
      if (state.filterType !== 'all') {
        sets = sets.filter((s) => s.type === state.filterType);
      }

      // Filter by search query
      if (state.searchQuery) {
        const query = state.searchQuery.toLowerCase();
        sets = sets.filter(
          (s) =>
            s.name.toLowerCase().includes(query) ||
            state.tracks.get(s.id)?.some((t) => t.title.toLowerCase().includes(query))
        );
      }

      // Sort
      sets.sort((a, b) => {
        let aVal: any, bVal: any;
        switch (state.sortBy) {
          case 'recent':
            aVal = a.updatedAtRaw;
            bVal = b.updatedAtRaw;
            break;
          case 'name':
            aVal = a.name.toLowerCase();
            bVal = b.name.toLowerCase();
            break;
          case 'size':
            aVal = a.totalSizeBytes;
            bVal = b.totalSizeBytes;
            break;
        }
        if (state.sortOrder === 'asc') {
          return aVal > bVal ? 1 : -1;
        }
        return aVal < bVal ? 1 : -1;
      });

      return sets;
    })
  );

export const useDownloadSet = (id: string | undefined) =>
  useLibraryStore(
    useShallow((state) => ({
      set: state.downloadSets.find((s) => s.id === id),
      tracks: id ? state.tracks.get(id) || [] : [],
      progress: id ? state.getDownloadProgress(id) : null,
    }))
  );