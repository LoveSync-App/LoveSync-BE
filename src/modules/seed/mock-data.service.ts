import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model, Types } from 'mongoose';
import { AuthProvider } from '../auth/enum/auth-provider.enum';
import {
  DiscoveryProfile,
  DiscoveryProfileDocument,
} from '../discovery/schemas/discovery-profile.schema';
import {
  Match,
  MatchDocument,
  MatchStatus,
} from '../discovery/schemas/match.schema';
import {
  MatchMessage,
  MatchMessageDocument,
  MatchMessageType,
} from '../discovery/schemas/match-message.schema';
import {
  Swipe,
  SwipeAction,
  SwipeDocument,
} from '../discovery/schemas/swipe.schema';
import { UserStatus } from '../users/enum/user-role.enum';
import { User, UserDocument } from '../users/schemas/user.schema';
import {
  MOCK_DEMO_PASSWORD,
  MOCK_DEMO_USER,
  MOCK_DISCOVERY_USERS,
  MockDiscoverySeedUser,
} from './mock-data.constants';

@Injectable()
export class MockDataService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MockDataService.name);

  constructor(
    private readonly configService: ConfigService,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
    @InjectModel(DiscoveryProfile.name)
    private readonly profileModel: Model<DiscoveryProfileDocument>,
    @InjectModel(Swipe.name)
    private readonly swipeModel: Model<SwipeDocument>,
    @InjectModel(Match.name)
    private readonly matchModel: Model<MatchDocument>,
    @InjectModel(MatchMessage.name)
    private readonly matchMessageModel: Model<MatchMessageDocument>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.seedIfEnabled();
  }

  public async seedIfEnabled(): Promise<{
    ran: boolean;
    createdUsers: number;
    createdProfiles: number;
    createdSwipes: number;
    createdMatches: number;
  }> {
    const rawFlag = this.configService.get<string>('ENABLE_MOCK_DATA')?.trim();
    const isEnabled = rawFlag?.toLowerCase() === 'true';
    const nodeEnv = this.configService
      .get<string>('NODE_ENV')
      ?.trim()
      .toLowerCase();

    if (!isEnabled) {
      return {
        ran: false,
        createdUsers: 0,
        createdProfiles: 0,
        createdSwipes: 0,
        createdMatches: 0,
      };
    }

    if (nodeEnv === 'production') {
      this.logger.warn(
        'ENABLE_MOCK_DATA=true ignored because NODE_ENV=production.',
      );
      return {
        ran: false,
        createdUsers: 0,
        createdProfiles: 0,
        createdSwipes: 0,
        createdMatches: 0,
      };
    }

    const passwordHash = await bcrypt.hash(MOCK_DEMO_PASSWORD, 10);
    const allSeedUsers: MockDiscoverySeedUser[] = [
      MOCK_DEMO_USER,
      ...MOCK_DISCOVERY_USERS,
    ];

    let createdUsers = 0;
    let createdProfiles = 0;
    let createdSwipes = 0;
    let createdMatches = 0;

    const userIdByEmail = new Map<string, Types.ObjectId>();

    // 1. Idempotently ensure each mock User & DiscoveryProfile exists
    for (const seed of allSeedUsers) {
      const existingUser = await this.userModel
        .findOne({ email: seed.email })
        .select('_id')
        .lean()
        .exec();

      let userId: Types.ObjectId;
      if (!existingUser) {
        const created = await this.userModel.create({
          email: seed.email,
          name: seed.name,
          password: passwordHash,
          avatar: seed.avatar,
          code: seed.code,
          authProviders: [AuthProvider.PASSWORD],
          status: UserStatus.ACTIVE,
        });
        userId = new Types.ObjectId(created._id.toString());
        createdUsers++;
      } else {
        userId = new Types.ObjectId(existingUser._id.toString());
      }

      userIdByEmail.set(seed.email, userId);

      const existingProfile = await this.profileModel
        .findOne({ userId })
        .select('_id')
        .lean()
        .exec();

      if (!existingProfile) {
        await this.profileModel.create({
          userId,
          isVisible: true,
          gender: seed.gender,
          interestedIn: seed.interestedIn,
          birthYear: seed.birthYear,
          bio: seed.bio,
          photos: seed.photos,
          interests: seed.interests,
          province: seed.province,
          location: {
            type: 'Point',
            coordinates: seed.coordinates,
          },
          preferences: {
            minAge: 18,
            maxAge: 38,
            maxDistanceKm: 500,
          },
          quizAnswers: seed.quizAnswers,
          aiPersona: seed.aiPersona,
        });
        createdProfiles++;
      }
    }

    // 2. Idempotently seed 3 incoming LIKEs + 1 sample Match Chat for the fixed demo account
    const demoUserId = userIdByEmail.get(MOCK_DEMO_USER.email);
    if (demoUserId) {
      // 3 incoming LIKEs (so "Ai đã thích bạn" is populated immediately on demo login)
      const incomingLikerEmails = [
        'thao.vy@mock.lovesync.dev',
        'ha.my@mock.lovesync.dev',
        'ngoc.anh@mock.lovesync.dev',
      ];
      for (const email of incomingLikerEmails) {
        const likerId = userIdByEmail.get(email);
        if (!likerId) continue;
        const exists = await this.swipeModel
          .findOne({ swiperId: likerId, targetId: demoUserId })
          .select('_id')
          .lean()
          .exec();
        if (!exists) {
          await this.swipeModel.create({
            swiperId: likerId,
            targetId: demoUserId,
            action: SwipeAction.LIKE,
          });
          createdSwipes++;
        }
      }

      // 1 pre-built active Match with Khánh Linh + sample messages
      const matchedPartnerId = userIdByEmail.get(
        'linh.nguyen@mock.lovesync.dev',
      );
      if (matchedPartnerId) {
        for (const [swiperId, targetId] of [
          [demoUserId, matchedPartnerId],
          [matchedPartnerId, demoUserId],
        ]) {
          const exists = await this.swipeModel
            .findOne({ swiperId, targetId })
            .select('_id')
            .lean()
            .exec();
          if (!exists) {
            await this.swipeModel.create({
              swiperId,
              targetId,
              action: SwipeAction.LIKE,
            });
            createdSwipes++;
          }
        }

        const sortedIds = [
          demoUserId.toString(),
          matchedPartnerId.toString(),
        ].sort();
        const pairKey = `${sortedIds[0]}:${sortedIds[1]}`;

        let match = await this.matchModel.findOne({ pairKey }).exec();
        if (!match) {
          const now = new Date();
          match = await this.matchModel.create({
            users: [
              new Types.ObjectId(sortedIds[0]),
              new Types.ObjectId(sortedIds[1]),
            ],
            pairKey,
            status: MatchStatus.ACTIVE,
            compatibilityScore: 94,
            compatibilityReason:
              'Cùng mê cà phê, chụp ảnh và chung ngôn ngữ yêu thương thời gian chất lượng.',
            aiIcebreakers: [
              'Chào Linh! Thấy tụi mình cùng mê cà phê — quán ruột gần đây của bạn là quán nào thế?',
              'Nghe bảo bạn thích chụp ảnh film, cuộn film gần nhất bạn chụp là ở đâu vậy?',
              'Cuối tuần này nếu có một buổi chiều rảnh, bạn thích đi cà phê yên tĩnh hay dạo phố hoàng hôn hơn?',
            ],
            lastMessageAt: now,
            lastMessagePreview:
              'Chào Khôi! Rất vui được hợp gu với bạn, cuối tuần này bạn có hay đi cà phê không?',
          });
          createdMatches++;
        }

        const existingMsgCount = await this.matchMessageModel
          .countDocuments({ matchId: match._id })
          .exec();
        if (existingMsgCount === 0) {
          await this.matchMessageModel.create({
            matchId: match._id,
            senderId: matchedPartnerId,
            type: MatchMessageType.TEXT,
            content:
              'Chào Khôi! Rất vui được hợp gu với bạn, cuối tuần này bạn có hay đi cà phê không?',
          });
        }
      }
    }

    this.logger.log(
      `Mock seed check complete (ENABLE_MOCK_DATA=true): createdUsers=${createdUsers}, createdProfiles=${createdProfiles}, createdSwipes=${createdSwipes}, createdMatches=${createdMatches}`,
    );

    return {
      ran: true,
      createdUsers,
      createdProfiles,
      createdSwipes,
      createdMatches,
    };
  }
}
