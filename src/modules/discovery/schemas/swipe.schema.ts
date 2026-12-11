import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type SwipeDocument = HydratedDocument<Swipe>;

export enum SwipeAction {
  LIKE = 'LIKE',
  PASS = 'PASS',
}

@Schema({ timestamps: true, collection: 'discovery_swipes' })
export class Swipe {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  swiperId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  targetId: Types.ObjectId;

  @Prop({ type: String, enum: SwipeAction, required: true })
  action: SwipeAction;
}

export const SwipeSchema = SchemaFactory.createForClass(Swipe);

SwipeSchema.index({ swiperId: 1, targetId: 1 }, { unique: true });
SwipeSchema.index({ targetId: 1, action: 1, createdAt: -1 });
