import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

export interface StorageBreakdown {
  downloadsBytes: number;
  cacheBytes: number;
  otherBytes: number;
  freeBytes: number;
  totalBytes: number;
  bySet: Array<{
    id: string;
    name: string;
    type: string;
    sizeBytes: number;
  }>;
}

export default class StorageSnapshot extends Model {
  static table = 'storage_snapshots';

  @field('timestamp') timestamp!: number;
  @field('downloads_bytes') downloadsBytes!: number;
  @field('cache_bytes') cacheBytes!: number;
  @field('other_bytes') otherBytes!: number;
  @field('free_bytes') freeBytes!: number;

  get totalBytes(): number {
    return this.downloadsBytes + this.cacheBytes + this.otherBytes + this.freeBytes;
  }

  get downloadsPercent(): number {
    return this.totalBytes > 0 ? (this.downloadsBytes / this.totalBytes) * 100 : 0;
  }

  get cachePercent(): number {
    return this.totalBytes > 0 ? (this.cacheBytes / this.totalBytes) * 100 : 0;
  }

  get freePercent(): number {
    return this.totalBytes > 0 ? (this.freeBytes / this.totalBytes) * 100 : 0;
  }

  formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }
}