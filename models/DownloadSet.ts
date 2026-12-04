import { Model } from '@nozbe/watermelondb';
import { field, date, readonly, text } from '@nozbe/watermelondb/decorators';
import { Associations } from '@nozbe/watermelondb/Model';

export type DownloadSetType = 'playlist' | 'album' | 'show';
export type DownloadSetStatus = 'idle' | 'downloading' | 'completed' | 'partial' | 'error';
export type DownloadQuality = 'normal' | 'high' | 'very_high';

export default class DownloadSet extends Model {
  static table = 'download_sets';
  static associations: Associations = {
    tracks: { type: 'has_many', foreignKey: 'download_set_id' },
  };

  @text('type') type!: DownloadSetType;
  @text('name') name!: string;
  @text('art_uri') artUri!: string | undefined;
  @field('track_count') trackCount!: number;
  @field('downloaded_count') downloadedCount!: number;
  @field('total_size_bytes') totalSizeBytes!: number;
  @text('quality') quality!: DownloadQuality;
  @text('status') status!: DownloadSetStatus;
  @field('last_synced_at') lastSyncedAt!: number | undefined;
  @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;

  @readonly @date('created_at') createdAtRaw!: number;
  @readonly @date('updated_at') updatedAtRaw!: number;

  get progress(): number {
    if (this.trackCount === 0) return 0;
    return this.downloadedCount / this.trackCount;
  }

  get isDownloaded(): boolean {
    return this.status === 'completed' || (this.status === 'partial' && this.downloadedCount > 0);
  }

  get displayStatus(): string {
    switch (this.status) {
      case 'completed': return 'Downloaded';
      case 'downloading': return 'Downloading...';
      case 'partial': return `${this.downloadedCount}/${this.trackCount} downloaded`;
      case 'error': return 'Download failed';
      default: return 'Not downloaded';
    }
  }
}