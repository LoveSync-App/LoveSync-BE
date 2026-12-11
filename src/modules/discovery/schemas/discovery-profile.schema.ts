import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type DiscoveryProfileDocument = HydratedDocument<DiscoveryProfile>;

export enum DiscoveryGender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

@Schema({ _id: false })
export class DiscoveryGeoLocation {
  @Prop({ type: String, enum: ['Point'], default: 'Point' })
  type: 'Point';

  /** GeoJSON order: [longitude, latitude] */
  @Prop({ type: [Number], required: true })
  coordinates: [number, number];
}

@Schema({ _id: false })
export class DiscoveryPreferences {
  @Prop({ type: Number, default: 18, min: 18, max: 80 })
  minAge: number;

  @Prop({ type: Number, default: 35, min: 18, max: 80 })
  maxAge: number;

  @Prop({ type: Number, default: 50, min: 1, max: 500 })
  maxDistanceKm: number;
}

@Schema({ _id: false })
export class DiscoveryQuizAnswer {
  @Prop({ required: true, trim: true })
  questionId: string;

  @Prop({ required: true, trim: true })
  answerKey: string;

  @Prop({ required: true, trim: true })
  answerText: string;
}

@Schema({ _id: false })
export class DiscoveryAiPersona {
  @Prop({ required: true, trim: true })
  vibeTitle: string;

  @Prop({ required: true, trim: true })
  vibeSummary: string;

  @Prop({ required: true, trim: true })
  communicationStyle: string;

  @Prop({ required: true, trim: true })
  loveLanguage: string;

  @Prop({ type: Date, default: () => new Date() })
  updatedAt: Date;
}

@Schema({ timestamps: true, collection: 'discovery_profiles' })
export class DiscoveryProfile {
  @Prop({
    type: Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  })
  userId: Types.ObjectId;

  @Prop({ type: Boolean, default: true, index: true })
  isVisible: boolean;

  @Prop({
    type: String,
    enum: DiscoveryGender,
    required: true,
    index: true,
  })
  gender: DiscoveryGender;

  @Prop({
    type: [String],
    enum: DiscoveryGender,
    default: [DiscoveryGender.MALE, DiscoveryGender.FEMALE],
  })
  interestedIn: DiscoveryGender[];

  @Prop({ type: Number, required: true, min: 1940, max: 2010, index: true })
  birthYear: number;

  @Prop({ type: String, trim: true, maxlength: 400, default: '' })
  bio: string;

  @Prop({ type: [String], default: [] })
  photos: string[];

  @Prop({ type: [String], default: [] })
  interests: string[];

  @Prop({ type: String, trim: true, default: '' })
  province: string;

  @Prop({ type: DiscoveryGeoLocation, required: false })
  location?: DiscoveryGeoLocation;

  @Prop({
    type: DiscoveryPreferences,
    default: () => ({ minAge: 18, maxAge: 35, maxDistanceKm: 50 }),
  })
  preferences: DiscoveryPreferences;

  @Prop({ type: [DiscoveryQuizAnswer], default: [] })
  quizAnswers: DiscoveryQuizAnswer[];

  @Prop({ type: DiscoveryAiPersona, required: false })
  aiPersona?: DiscoveryAiPersona;
}

export const DiscoveryProfileSchema =
  SchemaFactory.createForClass(DiscoveryProfile);

DiscoveryProfileSchema.index({ location: '2dsphere' }, { sparse: true });
