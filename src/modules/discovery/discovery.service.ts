import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { CoupleService } from '../couples/couple.service';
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
  SendMatchMessageDto,
  UpdateDiscoveryLocationDto,
  UpdatePreferencesDto,
  UpsertDiscoveryProfileDto,
} from './dto/discovery.dto';
import { DiscoveryGateway } from './discovery.gateway';
import {
  DiscoveryGender,
  DiscoveryProfile,
  DiscoveryProfileDocument,
} from './schemas/discovery-profile.schema';
import { Match, MatchDocument, MatchStatus } from './schemas/match.schema';
import {
  MatchMessage,
  MatchMessageDocument,
  MatchMessageType,
} from './schemas/match-message.schema';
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
    @InjectModel(MatchMessage.name)
    private readonly matchMessageModel: Model<MatchMessageDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(Couple.name)
    private readonly coupleModel: Model<CoupleDocument>,
    @InjectModel(Device.name)
    private readonly deviceModel: Model<DeviceDocument>,
    @InjectConnection()
    private readonly connection: Connection,
    private readonly aiMatchmaker: AiMatchmakerService,
    private readonly notificationService: NotificationService,
    private readonly coupleService: CoupleService,
    private readonly discoveryGateway: DiscoveryGateway,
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
        { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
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
        { returnDocument: 'after' },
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
      { upsert: true, returnDocument: 'after' },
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

      try {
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
      } catch (err) {
        const code = (err as { code?: number })?.code;
        if (code === 11000) {
          match = await this.matchModel.findOne({ pairKey }).exec();
        }
        if (!match) throw err;
      }

      // Emit realtime match event + fire-and-forget FCM push
      this.discoveryGateway.emitToUsers(
        [userId, dto.targetUserId],
        'match:created',
        {
          matchId: match._id.toString(),
          compatibilityScore: match.compatibilityScore,
        },
      );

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

  /**
   * Sprint 6: List users who liked the current user and haven't been swiped back yet.
   */
  public async getLikesReceived(userId: string) {
    const objectUserId = this.toObjectId(userId, 'userId');
    const [incomingLikes, mySwipes, activeCouples, viewerProfile, viewerUser] =
      await Promise.all([
        this.swipeModel
          .find({ targetId: objectUserId, action: SwipeAction.LIKE })
          .sort({ createdAt: -1 })
          .limit(30)
          .lean()
          .exec(),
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
        this.profileModel.findOne({ userId: objectUserId }).lean().exec(),
        this.userModel.findById(objectUserId).select('name').lean().exec(),
      ]);

    const excluded = new Set<string>([userId]);
    for (const s of mySwipes) excluded.add(s.targetId.toString());
    for (const c of activeCouples) {
      excluded.add(c.user_1.toString());
      excluded.add(c.user_2.toString());
    }

    const pendingSenderIds = incomingLikes
      .map((l) => l.swiperId.toString())
      .filter((id) => !excluded.has(id));

    if (pendingSenderIds.length === 0) return [];

    const senderObjectIds = pendingSenderIds.map(
      (id) => new Types.ObjectId(id),
    );
    const [profiles, users] = await Promise.all([
      this.profileModel
        .find({ userId: { $in: senderObjectIds }, isVisible: true })
        .lean()
        .exec(),
      this.userModel
        .find({ _id: { $in: senderObjectIds } })
        .select('name avatar')
        .lean()
        .exec(),
    ]);

    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));
    const currentYear = new Date().getFullYear();

    const viewerSummary: CandidateProfileSummary = {
      userId,
      name: viewerUser?.name || '',
      bio: viewerProfile?.bio || '',
      interests: viewerProfile?.interests || [],
      province: viewerProfile?.province || '',
      quizAnswers: viewerProfile?.quizAnswers || [],
      aiPersona: viewerProfile?.aiPersona,
    };

    const summaries: CandidateProfileSummary[] = [];
    for (const sid of pendingSenderIds) {
      const p = profileMap.get(sid);
      const u = userMap.get(sid);
      if (!p || !u) continue;
      summaries.push({
        userId: sid,
        name: u.name,
        bio: p.bio || '',
        interests: p.interests || [],
        province: p.province || '',
        quizAnswers: p.quizAnswers || [],
        aiPersona: p.aiPersona,
      });
    }

    const compatMap = await this.aiMatchmaker.scoreCandidates(
      viewerSummary,
      summaries,
    );

    return summaries.map((s) => {
      const p = profileMap.get(s.userId);
      const u = userMap.get(s.userId);
      const compat = compatMap.get(s.userId) || {
        score: 80,
        reason: 'Người này đã thích bạn — thử làm quen nhé!',
      };
      return {
        userId: s.userId,
        name: u.name,
        avatar: u.avatar || p.photos?.[0] || '',
        age: currentYear - p.birthYear,
        province: p.province || '',
        bio: p.bio || '',
        interests: p.interests || [],
        compatibilityScore: compat.score,
        compatibilityReason: compat.reason,
      };
    });
  }

  /**
   * Sprint 6: List active matches for current user.
   */
  public async getMatches(userId: string) {
    const objectUserId = this.toObjectId(userId, 'userId');
    const matches = await this.matchModel
      .find({
        users: objectUserId,
        status: MatchStatus.ACTIVE,
      })
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .lean()
      .exec();

    if (matches.length === 0) return [];

    const partnerIds = matches
      .map(
        (m) =>
          m.users.find((uid) => uid.toString() !== userId)?.toString() || '',
      )
      .filter(Boolean);

    const partnerObjectIds = partnerIds.map((id) => new Types.ObjectId(id));
    const [users, profiles] = await Promise.all([
      this.userModel
        .find({ _id: { $in: partnerObjectIds } })
        .select('name avatar')
        .lean()
        .exec(),
      this.profileModel
        .find({ userId: { $in: partnerObjectIds } })
        .select('userId photos province birthYear')
        .lean()
        .exec(),
    ]);

    const userMap = new Map(users.map((u) => [u._id.toString(), u]));
    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));
    const currentYear = new Date().getFullYear();

    return matches.map((m) => {
      const partnerId =
        m.users.find((uid) => uid.toString() !== userId)?.toString() || '';
      const u = userMap.get(partnerId);
      const p = profileMap.get(partnerId);
      return {
        id: m._id.toString(),
        partnerId,
        partnerName: u?.name || 'Người dùng LoveSync',
        partnerAvatar: u?.avatar || p?.photos?.[0] || '',
        partnerAge: p ? currentYear - p.birthYear : null,
        partnerProvince: p?.province || '',
        compatibilityScore: m.compatibilityScore,
        compatibilityReason: m.compatibilityReason,
        aiIcebreakers: m.aiIcebreakers || [],
        coupleRequestBy: m.coupleRequestBy?.toString() || null,
        lastMessagePreview: m.lastMessagePreview || '',
        lastMessageAt: m.lastMessageAt ? m.lastMessageAt.toISOString() : null,
      };
    });
  }

  /**
   * Sprint 6: Fetch match chat history + AI Icebreakers & couple request state.
   */
  public async getMatchMessages(userId: string, matchId: string, limit = 50) {
    const match = await this.findAuthorizedMatch(userId, matchId);
    const safeLimit = Math.max(1, Math.min(100, limit));

    const messages = await this.matchMessageModel
      .find({ matchId: match._id })
      .sort({ createdAt: -1 })
      .limit(safeLimit)
      .lean()
      .exec();

    const ordered = messages.reverse().map((msg) => {
      const createdAt = (msg as unknown as { createdAt?: Date }).createdAt;
      return {
        id: msg._id.toString(),
        matchId: msg.matchId.toString(),
        senderId: msg.senderId.toString(),
        type: msg.type,
        content: msg.content,
        imageUrl: msg.imageUrl || '',
        createdAt: createdAt
          ? createdAt.toISOString()
          : new Date().toISOString(),
      };
    });

    return {
      matchId: match._id.toString(),
      status: match.status,
      coupleRequestBy: match.coupleRequestBy?.toString() || null,
      aiIcebreakers: match.aiIcebreakers || [],
      messages: ordered,
    };
  }

  /**
   * Sprint 6: Send a text/image message in Match Chat, broadcast via Socket.IO & FCM.
   */
  public async sendMatchMessage(
    userId: string,
    matchId: string,
    dto: SendMatchMessageDto,
  ) {
    const match = await this.findAuthorizedMatch(userId, matchId);
    if (match.status !== MatchStatus.ACTIVE) {
      throw new BadRequestException('This match is no longer active');
    }

    const type = dto.type || MatchMessageType.TEXT;
    const content = dto.content?.trim() || '';
    const imageUrl = dto.imageUrl?.trim() || '';

    if (type === MatchMessageType.TEXT && !content) {
      throw new BadRequestException('Message content is required');
    }
    if (type === MatchMessageType.IMAGE && !imageUrl) {
      throw new BadRequestException('Image URL is required');
    }

    const senderObjectId = this.toObjectId(userId, 'userId');
    const created = await this.matchMessageModel.create({
      matchId: match._id,
      senderId: senderObjectId,
      type,
      content,
      imageUrl,
    });

    const preview =
      type === MatchMessageType.IMAGE ? '[Hình ảnh]' : content.slice(0, 120);
    const now = new Date();
    match.lastMessageAt = now;
    match.lastMessagePreview = preview;
    await match.save();

    const messagePayload = {
      id: created._id.toString(),
      matchId: match._id.toString(),
      senderId: userId,
      type: created.type,
      content: created.content,
      imageUrl: created.imageUrl || '',
      createdAt: now.toISOString(),
    };

    const partnerId =
      match.users.find((u) => u.toString() !== userId)?.toString() || '';

    this.discoveryGateway.emitToMatch(
      match._id.toString(),
      'match:new_message',
      messagePayload,
    );
    if (partnerId) {
      this.discoveryGateway.emitToUsers(
        [partnerId],
        'match:new_message',
        messagePayload,
      );
      this.sendPushToUser(
        partnerId,
        'Tin nhắn làm quen mới 💬',
        'Bạn có tin nhắn mới',
      );
    }

    return messagePayload;
  }

  /**
   * Sprint 6: Unmatch an active match.
   */
  public async unmatch(userId: string, matchId: string) {
    const match = await this.findAuthorizedMatch(userId, matchId);
    match.status = MatchStatus.UNMATCHED;
    await match.save();

    const partnerId =
      match.users.find((u) => u.toString() !== userId)?.toString() || '';
    if (partnerId) {
      this.discoveryGateway.emitToUsers([partnerId], 'match:unmatched', {
        matchId: match._id.toString(),
      });
    }

    return { matchId: match._id.toString(), status: match.status };
  }

  /**
   * Sprint 6: Two-step mutual confirmation to upgrade a Match into an official Couple Space.
   * When both users agree, executes a MongoDB Transaction to create the Couple,
   * hide both DiscoveryProfiles, and archive all remaining single Matches.
   */
  public async requestOfficialCouple(userId: string, matchId: string) {
    const match = await this.findAuthorizedMatch(userId, matchId);
    if (match.status !== MatchStatus.ACTIVE) {
      throw new BadRequestException('This match is no longer active');
    }

    const actorObjectId = this.toObjectId(userId, 'userId');
    const partnerObjectId = match.users.find((u) => !u.equals(actorObjectId));
    if (!partnerObjectId) {
      throw new BadRequestException('Match partner not found');
    }
    const partnerId = partnerObjectId.toString();

    const actorUser = await this.userModel
      .findById(actorObjectId)
      .select('name')
      .lean()
      .exec();
    const actorName = actorUser?.name || 'Người ấy';

    // Step 1: First person requests official couple
    if (!match.coupleRequestBy) {
      match.coupleRequestBy = actorObjectId;
      await match.save();

      const sysMsg = await this.matchMessageModel.create({
        matchId: match._id,
        senderId: actorObjectId,
        type: MatchMessageType.SYSTEM,
        content: `${actorName} muốn chính thức ghép đôi cùng bạn 💕`,
      });

      const payload = {
        matchId: match._id.toString(),
        coupleRequestBy: userId,
        systemMessage: {
          id: sysMsg._id.toString(),
          matchId: match._id.toString(),
          senderId: userId,
          type: MatchMessageType.SYSTEM,
          content: sysMsg.content,
          imageUrl: '',
          createdAt: new Date().toISOString(),
        },
      };

      this.discoveryGateway.emitToMatch(
        match._id.toString(),
        'match:couple_request',
        payload,
      );
      this.discoveryGateway.emitToUsers(
        [partnerId],
        'match:couple_request',
        payload,
      );
      this.sendPushToUser(
        partnerId,
        'Lời mời chính thức ghép đôi 💕',
        `${actorName} muốn mở không gian Couple Space cùng bạn!`,
      );

      return {
        upgraded: false,
        coupleRequestBy: userId,
      };
    }

    // Same user pressed again -> idempotent pending response
    if (match.coupleRequestBy.equals(actorObjectId)) {
      return {
        upgraded: false,
        coupleRequestBy: userId,
      };
    }

    // Step 2: Partner already requested -> Run MongoDB Transaction to upgrade to Couple!
    const session = await this.connection.startSession();
    session.startTransaction();
    try {
      const couple = await this.coupleService.activateCouplePairInSession(
        partnerObjectId,
        actorObjectId,
        actorObjectId,
        session,
      );

      await this.matchModel
        .updateOne(
          { _id: match._id },
          { $set: { status: MatchStatus.UPGRADED_TO_COUPLE } },
        )
        .session(session);

      await this.matchModel
        .updateMany(
          {
            _id: { $ne: match._id },
            status: MatchStatus.ACTIVE,
            users: { $in: [actorObjectId, partnerObjectId] },
          },
          { $set: { status: MatchStatus.ARCHIVED } },
        )
        .session(session);

      await this.profileModel
        .updateMany(
          { userId: { $in: [actorObjectId, partnerObjectId] } },
          { $set: { isVisible: false } },
        )
        .session(session);

      await session.commitTransaction();

      const upgradedPayload = {
        matchId: match._id.toString(),
        coupleId: couple._id.toString(),
      };
      this.discoveryGateway.emitToMatch(
        match._id.toString(),
        'match:couple_upgraded',
        upgradedPayload,
      );
      this.discoveryGateway.emitToUsers(
        [userId, partnerId],
        'match:couple_upgraded',
        upgradedPayload,
      );
      this.sendPushToUser(
        partnerId,
        'Chính thức thành cặp đôi! 🎉',
        `${actorName} đã đồng ý — không gian Couple Space của hai bạn đã sẵn sàng!`,
      );

      return {
        upgraded: true,
        coupleId: couple._id.toString(),
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      await session.endSession();
    }
  }

  private async findAuthorizedMatch(
    userId: string,
    matchId: string,
  ): Promise<MatchDocument> {
    const objectUserId = this.toObjectId(userId, 'userId');
    const objectMatchId = this.toObjectId(matchId, 'matchId');
    const match = await this.matchModel.findById(objectMatchId).exec();
    if (!match) {
      throw new NotFoundException('Match not found');
    }
    const isMember = match.users.some((u) => u.equals(objectUserId));
    if (!isMember) {
      throw new ForbiddenException('You are not a participant of this match');
    }
    return match;
  }

  private sendPushToUser(userId: string, title: string, body: string) {
    if (!Types.ObjectId.isValid(userId)) return;
    this.deviceModel
      .findOne({ user: new Types.ObjectId(userId) })
      .then((device) => {
        if (device?.token) {
          void this.notificationService.sendNotification(
            device.token,
            title,
            body,
          );
        }
      })
      .catch(() => {
        // Ignore FCM delivery errors
      });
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
