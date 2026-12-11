import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { CoupleModule } from '../couples/couple.module';
import { Couple, CoupleSchema } from '../couples/schemas/couple.schema';
import { Device, DeviceSchema } from '../device/schema/device.schema';
import { NotificationModule } from '../notifications/notification.module';
import { User, UserSchema } from '../users/schemas/user.schema';
import { DiscoveryController } from './discovery.controller';
import { DiscoveryGateway } from './discovery.gateway';
import { DiscoveryService } from './discovery.service';
import {
  DiscoveryProfile,
  DiscoveryProfileSchema,
} from './schemas/discovery-profile.schema';
import { Match, MatchSchema } from './schemas/match.schema';
import {
  MatchMessage,
  MatchMessageSchema,
} from './schemas/match-message.schema';
import { Swipe, SwipeSchema } from './schemas/swipe.schema';
import { AiMatchmakerService } from './services/ai-matchmaker.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: DiscoveryProfile.name, schema: DiscoveryProfileSchema },
      { name: Swipe.name, schema: SwipeSchema },
      { name: Match.name, schema: MatchSchema },
      { name: MatchMessage.name, schema: MatchMessageSchema },
      { name: User.name, schema: UserSchema },
      { name: Couple.name, schema: CoupleSchema },
      { name: Device.name, schema: DeviceSchema },
    ]),
    AuthModule,
    CoupleModule,
    NotificationModule,
  ],
  controllers: [DiscoveryController],
  providers: [DiscoveryService, AiMatchmakerService, DiscoveryGateway],
  exports: [DiscoveryService, AiMatchmakerService],
})
export class DiscoveryModule {}
