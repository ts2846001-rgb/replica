import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

export type QueueSource = 'offline' | 'manual';

export default class PlayQueue extends Model {
  static table = 'play_queue';

  @text('track_id') trackId!: string;
  @field('position') position!: number;
  @text('source') source!: QueueSource;
  @field('created_at') createdAt!: number;
}