import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type MatchDocument = HydratedDocument<Match>;

export enum MatchStatus {
  ACTIVE = 'ACTIVE',
  UPGRADED_TO_COUPLE = 'UPGRADED_TO_COUPLE',
  UNMATCHED = 'UNMATCHED',
  ARCHIVED = 'ARCHIVED',
}

@Schema({ timestamps: true, collection: 'discovery_matches' })
export class Match {
  @Prop({
    type: [{ type: Types.ObjectId, ref: 'User' }],
    required: true,
    index: true,
  })
  users: Types.ObjectId[];

  @Prop({ type: String, required: true, unique: true, index: true })
  pairKey: string;

  @Prop({
    type: String,
    enum: MatchStatus,
    default: MatchStatus.ACTIVE,
    index: true,
  })
  status: MatchStatus;

  @Prop({ type: Number, default: 75, min: 0, max: 100 })
  compatibilityScore: number;

  @Prop({ type: String, default: '' })
  compatibilityReason: string;

  @Prop({ type: [String], default: [] })
  aiIcebreakers: string[];

  @Prop({ type: Types.ObjectId, ref: 'User', required: false })
  coupleRequestBy?: Types.ObjectId;

  @Prop({ type: Date, required: false })
  lastMessageAt?: Date;

  @Prop({ type: String, default: '' })
  lastMessagePreview?: string;
}

export const MatchSchema = SchemaFactory.createForClass(Match);
