import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

export type LicenseStatus = 'valid' | 'expiring' | 'expired';

export const LICENSE_DURATION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const LICENSE_WARNING_MS = 5 * 24 * 60 * 60 * 1000; // 5 days warning

export default class LicenseState extends Model {
  static table = 'license_state';

  @field('last_verified_at') lastVerifiedAt!: number;
  @field('expires_at') expiresAt!: number;
  @text('device_id') deviceId!: string;
  @text('account_id') accountId!: string | undefined;
  @text('status') status!: LicenseStatus;
  @field('updated_at') updatedAt!: number;

  get isExpired(): boolean {
    return Date.now() >= this.expiresAt;
  }

  get isExpiring(): boolean {
    return Date.now() >= this.expiresAt - LICENSE_WARNING_MS && !this.isExpired;
  }

  get daysRemaining(): number {
    const remaining = this.expiresAt - Date.now();
    return Math.max(0, Math.ceil(remaining / (24 * 60 * 60 * 1000)));
  }

  get shouldWarn(): boolean {
    return this.isExpiring && this.status !== 'expiring';
  }

  get canPlayOffline(): boolean {
    return this.status !== 'expired';
  }
}