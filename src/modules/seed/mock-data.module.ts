import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  DiscoveryProfile,
  DiscoveryProfileSchema,
} from '../discovery/schemas/discovery-profile.schema';
import { Match, MatchSchema } from '../discovery/schemas/match.schema';
import {
  MatchMessage,
  MatchMessageSchema,
} from '../discovery/schemas/match-message.schema';
import { Swipe, SwipeSchema } from '../discovery/schemas/swipe.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { MockDataService } from './mock-data.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: DiscoveryProfile.name, schema: DiscoveryProfileSchema },
      { name: Swipe.name, schema: SwipeSchema },
      { name: Match.name, schema: MatchSchema },
      { name: MatchMessage.name, schema: MatchMessageSchema },
    ]),
  ],
  providers: [MockDataService],
  exports: [MockDataService],
})
export class MockDataModule {}
