import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

export type SettingsKey =
  | 'download_quality'
  | 'wifi_only'
  | 'cache_limit_mb'
  | 'auto_remove_played'
  | 'last_license_check'
  | 'license_expires_at'
  | 'device_id';

export const DEFAULT_SETTINGS: Record<SettingsKey, string> = {
  download_quality: 'high',
  wifi_only: 'true',
  cache_limit_mb: '',
  auto_remove_played: 'false',
  last_license_check: '',
  license_expires_at: '',
  device_id: '',
};

export type DownloadQuality = 'normal' | 'high' | 'very_high';

export default class Settings extends Model {
  static table = 'settings';

  @text('key') key!: SettingsKey;
  @text('value') value!: string;
  @field('updated_at') updatedAt!: number;

  get typedValue(): string | boolean | number {
    if (this.key === 'wifi_only' || this.key === 'auto_remove_played') {
      return this.value === 'true';
    }
    if (this.key === 'cache_limit_mb' || this.key === 'last_license_check' || this.key === 'license_expires_at') {
      return this.value ? parseInt(this.value, 10) : null;
    }
    return this.value;
  }
}