import { Model } from '@nozbe/watermelondb';
import { field, date, readonly, text } from '@nozbe/watermelondb/decorators';
import { Associations } from '@nozbe/watermelondb/Model';

export type TrackStatus = 'pending' | 'downloading' | 'downloaded' | 'failed';
export type DownloadQuality = 'normal' | 'high' | 'very_high';

export interface Chapter {
  startTime: number;
  title: string;
  imageUrl?: string;
}

export default class Track extends Model {
  static table = 'tracks';
  static associations: Associations = {
    downloadSet: { type: 'belongs_to', key: 'download_set_id' },
  };

  @text('download_set_id') downloadSetId!: string;
  @field('position') position!: number;
  @text('title') title!: string;
  @text('artist') artist!: string | undefined;
  @text('album') album!: string | undefined;
  @field('duration_ms') durationMs!: number;
  @text('art_uri') artUri!: string | undefined;
  @text('file_path') filePath!: string | undefined;
  @text('status') status!: TrackStatus;
  @text('error_code') errorCode!: string | undefined;
  @text('quality') quality!: DownloadQuality;
  @field('episode_number') episodeNumber!: number | undefined;
  @field('release_date') releaseDate!: number | undefined;
  @field('played_position_ms') playedPositionMs!: number;
  @field('is_played') isPlayed!: number; // 0 or 1
  @text('chapters_json') chaptersJson!: string | undefined;
  @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;

  @readonly @date('created_at') createdAtRaw!: number;
  @readonly @date('updated_at') updatedAtRaw!: number;

  get chapters(): Chapter[] {
    if (!this.chaptersJson) return [];
    try {
      return JSON.parse(this.chaptersJson);
    } catch {
      return [];
    }
  }

  get isDownloaded(): boolean {
    return this.status === 'downloaded' && !!this.filePath;
  }

  get isDownloading(): boolean {
    return this.status === 'downloading';
  }

  get hasError(): boolean {
    return this.status === 'failed';
  }

  get displayArtist(): string {
    return this.artist || this.album || 'Unknown Artist';
  }

  get formattedDuration(): string {
    const mins = Math.floor(this.durationMs / 60000);
    const secs = Math.floor((this.durationMs % 60000) / 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  get formattedPlayedPosition(): string {
    const mins = Math.floor(this.playedPositionMs / 60000);
    const secs = Math.floor((this.playedPositionMs % 60000) / 1000);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  get progress(): number {
    if (this.durationMs === 0) return 0;
    return this.playedPositionMs / this.durationMs;
  }
}