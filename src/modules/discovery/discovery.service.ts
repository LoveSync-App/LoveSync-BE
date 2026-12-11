import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Couple, CoupleDocument } from '../couples/schemas/couple.schema';
import { CoupleStatus } from '../couples/enum/couple-status.enum';
import { Device, DeviceDocument } from '../device/schema/device.schema';
import { NotificationService } from '../notifications/notification_service';
import { User, UserDocument } from '../users/schemas/user.schema';
import {
  DISCOVERY_INTEREST_SUGGESTIONS,
  DISCOVERY_QUIZ_QUESTIONS,
} from './constants/quiz-questions.constant';
import {
  CreateSwipeDto,
  UpdateDiscoveryLocationDto,
  UpdatePreferencesDto,
  UpsertDiscoveryProfileDto,
} from './dto/discovery.dto';
import {
  DiscoveryGender,
  DiscoveryProfile,
  DiscoveryProfileDocument,
} from './schemas/discovery-profile.schema';
import { Match, MatchDocument, MatchStatus } from './schemas/match.schema';
import { Swipe, SwipeAction, SwipeDocument } from './schemas/swipe.schema';
import {
  AiMatchmakerService,
  CandidateProfileSummary,
} from './services/ai-matchmaker.service';

export interface FeedCandidateDto {
  userId: string;
  name: string;
  avatar: string;
  age: number;
  gender: DiscoveryGender;
  bio: string;
  photos: string[];
  interests: string[];
  province: string;
  distanceKm: number | null;
  aiPersona?: {
    vibeTitle: string;
    vibeSummary: string;
    communicationStyle: string;
    loveLanguage: string;
  };
  compatibilityScore: number;
  compatibilityReason: string;
  sharedInterests: string[];
}

@Injectable()
export class DiscoveryService {
  constructor(
    @InjectModel(DiscoveryProfile.name)
    private readonly profileModel: Model<DiscoveryProfileDocument>,
    @InjectModel(Swipe.name)
    private readonly swipeModel: Model<SwipeDocument>,
    @InjectModel(Match.name)
    private readonly matchModel: Model<MatchDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Couple.name)
    private readonly coupleModel: Model<CoupleDocument>,
    @InjectModel(Device.name)
    private readonly deviceModel: Model<DeviceDocument>,
    private readonly aiMatchmaker: AiMatchmakerService,
    private readonly notificationService: NotificationService,
  ) {}

  public getQuizQuestions() {
    return {
      questions: DISCOVERY_QUIZ_QUESTIONS,
      interests: DISCOVERY_INTEREST_SUGGESTIONS,
    };
  }

  public async getMyProfile(userId: string) {
    const objectUserId = this.toObjectId(userId, 'userId');
    const [profile, user] = await Promise.all([
      this.profileModel.findOne({ userId: objectUserId }).lean().exec(),
      this.userModel.findById(objectUserId).select('name avatar').lean().exec(),
    ]);

    if (!profile) {
      return {
        hasProfile: false,
        profile: null,
        user: user
          ? { name: user.name, avatar: user.avatar || '' }
          : { name: '', avatar: '' },
      };
    }

    return {
      hasProfile: true,
      profile: {
        ...profile,
        userId: profile.userId.toString(),
        name: user?.name || '',
        avatar: user?.avatar || '',
        age: new Date().getFullYear() - profile.birthYear,
      },
    };
  }

  public async upsertMyProfile(userId: string, dto: UpsertDiscoveryProfileDto) {
    const objectUserId = this.toObjectId(userId, 'userId');
    const user = await this.userModel
      .findById(objectUserId)
      .select('name avatar')
      .lean()
      .exec();
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const normalizedQuiz = (dto.quizAnswers || []).map((ans) => {
      const q = DISCOVERY_QUIZ_QUESTIONS.find(
        (item) => item.id === ans.questionId,
      );
      const opt = q?.options.find((o) => o.key === ans.answerKey);
      return {
        questionId: ans.questionId,
        answerKey: ans.answerKey,
        answerText: ans.answerText?.trim() || opt?.label || ans.answerKey,
      };
    });

    const sanitizedInterests = Array.from(
      new Set((dto.interests || []).map((i) => i.trim()).filter(Boolean)),
    ).slice(0, 10);

    const sanitizedPhotos = (dto.photos || [])
      .map((p) => p.trim())
      .filter(Boolean)
      .slice(0, 6);

    const aiPersona = await this.aiMatchmaker.generateVibePersona({
      bio: dto.bio?.trim() || '',
      interests: sanitizedInterests,
      quizAnswers: normalizedQuiz,
    });

    const minAge = dto.preferences?.minAge ?? 18;
    const maxAge = Math.max(minAge, dto.preferences?.maxAge ?? 35);
    const maxDistanceKm = dto.preferences?.maxDistanceKm ?? 50;

    const updatePayload: Record<string, unknown> = {
      userId: objectUserId,
      gender: dto.gender,
      interestedIn: dto.interestedIn,
      birthYear: dto.birthYear,
      bio: dto.bio?.trim() || '',
      photos:
        sanitizedPhotos.length > 0
          ? sanitizedPhotos
          : user.avatar
            ? [user.avatar]
            : [],
      interests: sanitizedInterests,
      province: dto.province?.trim() || '',
      preferences: { minAge, maxAge, maxDistanceKm },
      quizAnswers: normalizedQuiz,
      aiPersona,
      isVisible: dto.isVisible ?? true,
    };

    if (typeof dto.latitude === 'number' && typeof dto.longitude === 'number') {
      updatePayload.location = {
        type: 'Point',
        coordinates: [dto.longitude, dto.latitude],
      };
    }

    const saved = await this.profileModel
      .findOneAndUpdate(
        { userId: objectUserId },
        { $set: updatePayload },
        { new: true, upsert: true, setDefaultsOnInsert: true },
      )
      .lean()
      .exec();

    return {
      hasProfile: true,
      profile: {
        ...saved,
        userId: saved.userId.toString(),
        name: user.name,
        avatar: user.avatar || '',
        age: new Date().getFullYear() - saved.birthYear,
      },
    };
  }

  public async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    const objectUserId = this.toObjectId(userId, 'userId');
    const existing = await this.profileModel
      .findOne({ userId: objectUserId })
      .exec();
    if (!existing) {
      throw new NotFoundException('Discovery profile not found');
    }

    if (dto.interestedIn) {
      existing.interestedIn = dto.interestedIn;
    }
    if (typeof dto.isVisible === 'boolean') {
      existing.isVisible = dto.isVisible;
    }
    if (typeof dto.province === 'string') {
      existing.province = dto.province.trim();
    }

    const nextMinAge = dto.minAge ?? existing.preferences?.minAge ?? 18;
    const nextMaxAge = Math.max(
      nextMinAge,
      dto.maxAge ?? existing.preferences?.maxAge ?? 35,
    );
    const nextDistance =
      dto.maxDistanceKm ?? existing.preferences?.maxDistanceKm ?? 50;

    existing.preferences = {
      minAge: nextMinAge,
      maxAge: nextMaxAge,
      maxDistanceKm: nextDistance,
    };

    const saved = await existing.save();
    return {
      interestedIn: saved.interestedIn,
      preferences: saved.preferences,
      isVisible: saved.isVisible,
      province: saved.province,
    };
  }

  public async updateLocation(userId: string, dto: UpdateDiscoveryLocationDto) {
    const objectUserId = this.toObjectId(userId, 'userId');
    const update: Record<string, unknown> = {
      location: {
        type: 'Point',
        coordinates: [dto.longitude, dto.latitude],
      },
    };
    if (dto.province?.trim()) {
      update.province = dto.province.trim();
    }

    const updated = await this.profileModel
      .findOneAndUpdate(
        { userId: objectUserId },
        { $set: update },
        { new: true },
      )
      .lean()
      .exec();

    if (!updated) {
      throw new NotFoundException('Discovery profile not found');
    }

    return {
      location: updated.location,
      province: updated.province,
    };
  }

  public async getFeed(
    userId: string,
    limit = 15,
  ): Promise<FeedCandidateDto[]> {
    const objectUserId = this.toObjectId(userId, 'userId');
    const safeLimit = Math.max(1, Math.min(30, limit));

    const [viewerProfile, viewerUser, activeCouple] = await Promise.all([
      this.profileModel.findOne({ userId: objectUserId }).lean().exec(),
      this.userModel.findById(objectUserId).select('name avatar').lean().exec(),
      this.coupleModel
        .findOne({
          $or: [{ user_1: objectUserId }, { user_2: objectUserId }],
          status: CoupleStatus.ACTIVE,
        })
        .select('_id')
        .lean()
        .exec(),
    ]);

    if (activeCouple) {
      throw new ConflictException(
        'Discovery is only available for single users',
      );
    }

    if (!viewerProfile) {
      throw new NotFoundException(
        'Please complete your Discovery profile first',
      );
    }

    // Collect excluded user IDs: self + already swiped + users currently in ACTIVE couples
    const [mySwipes, activeCouples] = await Promise.all([
      this.swipeModel
        .find({ swiperId: objectUserId })
        .select('targetId')
        .lean()
        .exec(),
      this.coupleModel
        .find({ status: CoupleStatus.ACTIVE })
        .select('user_1 user_2')
        .lean()
        .exec(),
    ]);

    const excludedIdStrings = new Set<string>([userId]);
    for (const swipe of mySwipes) {
      excludedIdStrings.add(swipe.targetId.toString());
    }
    for (const c of activeCouples) {
      excludedIdStrings.add(c.user_1.toString());
      excludedIdStrings.add(c.user_2.toString());
    }

    const excludedObjectIds = Array.from(excludedIdStrings).map(
      (id) => new Types.ObjectId(id),
    );

    const currentYear = new Date().getFullYear();
    const minAge = viewerProfile.preferences?.minAge ?? 18;
    const maxAge = viewerProfile.preferences?.maxAge ?? 35;
    const maxDistanceKm = viewerProfile.preferences?.maxDistanceKm ?? 50;

    const maxBirthYear = currentYear - minAge;
    const minBirthYear = currentYear - maxAge;

    const rawCandidates = await this.profileModel
      .find({
        userId: { $nin: excludedObjectIds },
        isVisible: true,
        gender: {
          $in: viewerProfile.interestedIn || [
            DiscoveryGender.MALE,
            DiscoveryGender.FEMALE,
          ],
        },
        interestedIn: viewerProfile.gender,
        birthYear: { $gte: minBirthYear, $lte: maxBirthYear },
      })
      .limit(safeLimit * 3)
      .lean()
      .exec();

    if (rawCandidates.length === 0) {
      return [];
    }

    // Compute distance & apply maxDistanceKm filter (< 500 means local radius, 500 = nationwide)
    const viewerCoords = viewerProfile.location?.coordinates;
    const filteredWithDistance = rawCandidates
      .map((candidate) => {
        const candCoords = candidate.location?.coordinates;
        let distanceKm: number | null = null;
        if (
          viewerCoords &&
          viewerCoords.length === 2 &&
          candCoords &&
          candCoords.length === 2
        ) {
          distanceKm = this.haversineKm(
            viewerCoords[1],
            viewerCoords[0],
            candCoords[1],
            candCoords[0],
          );
        }
        return { candidate, distanceKm };
      })
      .filter(({ distanceKm }) => {
        if (maxDistanceKm >= 500 || distanceKm === null) {
          return true;
        }
        return distanceKm <= maxDistanceKm;
      })
      .slice(0, safeLimit * 2);

    if (filteredWithDistance.length === 0) {
      return [];
    }

    const candidateUserIds = filteredWithDistance.map(
      (c) => c.candidate.userId,
    );
    const users = await this.userModel
      .find({ _id: { $in: candidateUserIds } })
      .select('name avatar')
      .lean()
      .exec();
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));

    const viewerSummary: CandidateProfileSummary = {
      userId,
      name: viewerUser?.name || '',
      bio: viewerProfile.bio || '',
      interests: viewerProfile.interests || [],
      province: viewerProfile.province || '',
      quizAnswers: viewerProfile.quizAnswers || [],
      aiPersona: viewerProfile.aiPersona,
    };

    const candidateSummaries: CandidateProfileSummary[] =
      filteredWithDistance.map(({ candidate, distanceKm }) => {
        const uid = candidate.userId.toString();
        const u = userMap.get(uid);
        return {
          userId: uid,
          name: u?.name || 'Người dùng LoveSync',
          bio: candidate.bio || '',
          interests: candidate.interests || [],
          province: candidate.province || '',
          distanceKm,
          quizAnswers: candidate.quizAnswers || [],
          aiPersona: candidate.aiPersona,
        };
      });

    const compatMap = await this.aiMatchmaker.scoreCandidates(
      viewerSummary,
      candidateSummaries,
    );

    const viewerInterestSet = new Set(
      (viewerProfile.interests || []).map((i) => i.toLowerCase()),
    );

    const feed: FeedCandidateDto[] = filteredWithDistance.map(
      ({ candidate, distanceKm }) => {
        const uid = candidate.userId.toString();
        const u = userMap.get(uid);
        const compat = compatMap.get(uid) || {
          score: 75,
          reason: 'Cùng chung nhiều điểm thú vị để bắt đầu trò chuyện.',
        };
        const sharedInterests = (candidate.interests || []).filter((i) =>
          viewerInterestSet.has(i.toLowerCase()),
        );
        const photos =
          candidate.photos && candidate.photos.length > 0
            ? candidate.photos
            : u?.avatar
              ? [u.avatar]
              : [];

        return {
          userId: uid,
          name: u?.name || 'Người dùng LoveSync',
          avatar: u?.avatar || photos[0] || '',
          age: currentYear - candidate.birthYear,
          gender: candidate.gender,
          bio: candidate.bio || '',
          photos,
          interests: candidate.interests || [],
          province: candidate.province || '',
          distanceKm:
            distanceKm !== null ? Math.max(1, Math.round(distanceKm)) : null,
          aiPersona: candidate.aiPersona
            ? {
                vibeTitle: candidate.aiPersona.vibeTitle,
                vibeSummary: candidate.aiPersona.vibeSummary,
                communicationStyle: candidate.aiPersona.communicationStyle,
                loveLanguage: candidate.aiPersona.loveLanguage,
              }
            : undefined,
          compatibilityScore: compat.score,
          compatibilityReason: compat.reason,
          sharedInterests,
        };
      },
    );

    feed.sort((a, b) => b.compatibilityScore - a.compatibilityScore);
    return feed.slice(0, safeLimit);
  }

  public async swipe(userId: string, dto: CreateSwipeDto) {
    const swiperId = this.toObjectId(userId, 'userId');
    const targetId = this.toObjectId(dto.targetUserId, 'targetUserId');

    if (swiperId.equals(targetId)) {
      throw new BadRequestException('You cannot swipe on yourself');
    }

    await this.swipeModel.findOneAndUpdate(
      { swiperId, targetId },
      { $set: { action: dto.action } },
      { upsert: true, new: true },
    );

    if (dto.action !== SwipeAction.LIKE) {
      return { matched: false };
    }

    const reciprocalLike = await this.swipeModel
      .findOne({
        swiperId: targetId,
        targetId: swiperId,
        action: SwipeAction.LIKE,
      })
      .lean()
      .exec();

    if (!reciprocalLike) {
      return { matched: false };
    }

    // Mutual LIKE -> Create or reuse Match
    const sortedIds = [userId, dto.targetUserId].sort();
    const pairKey = `${sortedIds[0]}:${sortedIds[1]}`;

    let match = await this.matchModel.findOne({ pairKey }).exec();

    const [profileA, profileB, userA, userB] = await Promise.all([
      this.profileModel.findOne({ userId: swiperId }).lean().exec(),
      this.profileModel.findOne({ userId: targetId }).lean().exec(),
      this.userModel.findById(swiperId).select('name avatar').lean().exec(),
      this.userModel.findById(targetId).select('name avatar').lean().exec(),
    ]);

    if (!match) {
      const summaryA: CandidateProfileSummary = {
        userId,
        name: userA?.name || '',
        bio: profileA?.bio || '',
        interests: profileA?.interests || [],
        province: profileA?.province || '',
        quizAnswers: profileA?.quizAnswers || [],
        aiPersona: profileA?.aiPersona,
      };
      const summaryB: CandidateProfileSummary = {
        userId: dto.targetUserId,
        name: userB?.name || '',
        bio: profileB?.bio || '',
        interests: profileB?.interests || [],
        province: profileB?.province || '',
        quizAnswers: profileB?.quizAnswers || [],
        aiPersona: profileB?.aiPersona,
      };

      const compatMap = await this.aiMatchmaker.scoreCandidates(summaryA, [
        summaryB,
      ]);
      const compat = compatMap.get(dto.targetUserId) || {
        score: 82,
        reason: 'Hai bạn có nhiều điểm đồng điệu tuyệt vời!',
      };
      const icebreakers = await this.aiMatchmaker.generateIcebreakers(
        summaryA,
        summaryB,
      );

      match = await this.matchModel.create({
        users: [
          new Types.ObjectId(sortedIds[0]),
          new Types.ObjectId(sortedIds[1]),
        ],
        pairKey,
        status: MatchStatus.ACTIVE,
        compatibilityScore: compat.score,
        compatibilityReason: compat.reason,
        aiIcebreakers: icebreakers,
      });

      // Fire-and-forget FCM push to target user
      this.deviceModel
        .findOne({ user: targetId })
        .then((device) => {
          if (device?.token) {
            void this.notificationService.sendNotification(
              device.token,
              'Hai bạn đã hợp gu! ✨',
              `${userA?.name || 'Ai đó'} cũng đã thích bạn — bắt đầu trò chuyện ngay nhé!`,
            );
          }
        })
        .catch(() => {
          // Ignore push notification errors
        });
    }

    return {
      matched: true,
      match: {
        id: match._id.toString(),
        partnerId: dto.targetUserId,
        partnerName: userB?.name || 'Người dùng LoveSync',
        partnerAvatar: userB?.avatar || profileB?.photos?.[0] || '',
        compatibilityScore: match.compatibilityScore,
        compatibilityReason: match.compatibilityReason,
        aiIcebreakers: match.aiIcebreakers,
      },
    };
  }

  private toObjectId(id: string, fieldName: string): Types.ObjectId {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException(`Invalid ${fieldName}`);
    }
    return new Types.ObjectId(id);
  }

  private haversineKm(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const earthRadiusKm = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
  }
}
