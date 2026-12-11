import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type MatchMessageDocument = HydratedDocument<MatchMessage>;

export enum MatchMessageType {
  TEXT = 'TEXT',
  IMAGE = 'IMAGE',
  SYSTEM = 'SYSTEM',
}

@Schema({ timestamps: true, collection: 'discovery_match_messages' })
export class MatchMessage {
  @Prop({ type: Types.ObjectId, ref: 'Match', required: true, index: true })
  matchId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  senderId: Types.ObjectId;

  @Prop({
    type: String,
    enum: MatchMessageType,
    default: MatchMessageType.TEXT,
  })
  type: MatchMessageType;

  @Prop({ type: String, trim: true, maxlength: 2000, default: '' })
  content: string;

  @Prop({ type: String, trim: true, default: '' })
  imageUrl?: string;

  @Prop({ type: Date, required: false })
  readAt?: Date;
}

export const MatchMessageSchema = SchemaFactory.createForClass(MatchMessage);

MatchMessageSchema.index({ matchId: 1, createdAt: -1 });
