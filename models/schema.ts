import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'download_sets',
      columns: [
        { name: 'type', type: 'string' }, // 'playlist' | 'album' | 'show'
        { name: 'name', type: 'string' },
        { name: 'art_uri', type: 'string', isOptional: true },
        { name: 'track_count', type: 'number' },
        { name: 'downloaded_count', type: 'number' },
        { name: 'total_size_bytes', type: 'number' },
        { name: 'quality', type: 'string' }, // 'normal' | 'high' | 'very_high'
        { name: 'status', type: 'string' }, // 'idle' | 'downloading' | 'completed' | 'partial' | 'error'
        { name: 'last_synced_at', type: 'number', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'tracks',
      columns: [
        { name: 'download_set_id', type: 'string', isIndexed: true },
        { name: 'position', type: 'number' },
        { name: 'title', type: 'string' },
        { name: 'artist', type: 'string', isOptional: true },
        { name: 'album', type: 'string', isOptional: true },
        { name: 'duration_ms', type: 'number' },
        { name: 'art_uri', type: 'string', isOptional: true },
        { name: 'file_path', type: 'string', isOptional: true },
        { name: 'status', type: 'string' }, // 'pending' | 'downloading' | 'downloaded' | 'failed'
        { name: 'error_code', type: 'string', isOptional: true },
        { name: 'quality', type: 'string' },
        { name: 'episode_number', type: 'number', isOptional: true },
        { name: 'release_date', type: 'number', isOptional: true },
        { name: 'played_position_ms', type: 'number' },
        { name: 'is_played', type: 'number' }, // boolean as 0/1
        { name: 'chapters_json', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'settings',
      columns: [
        { name: 'key', type: 'string', isPrimary: true },
        { name: 'value', type: 'string' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'license_state',
      columns: [
        { name: 'id', type: 'number', isPrimary: true }, // singleton: id = 1
        { name: 'last_verified_at', type: 'number' },
        { name: 'expires_at', type: 'number' },
        { name: 'device_id', type: 'string' },
        { name: 'account_id', type: 'string', isOptional: true },
        { name: 'status', type: 'string' }, // 'valid' | 'expiring' | 'expired'
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'storage_snapshots',
      columns: [
        { name: 'timestamp', type: 'number', isIndexed: true },
        { name: 'downloads_bytes', type: 'number' },
        { name: 'cache_bytes', type: 'number' },
        { name: 'other_bytes', type: 'number' },
        { name: 'free_bytes', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'play_queue',
      columns: [
        { name: 'track_id', type: 'string', isIndexed: true },
        { name: 'position', type: 'number', isIndexed: true },
        { name: 'source', type: 'string' }, // 'offline' | 'manual'
        { name: 'created_at', type: 'number' },
      ],
    }),
  ],
});