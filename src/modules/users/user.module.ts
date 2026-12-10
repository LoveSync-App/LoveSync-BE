import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './schemas/user.schema';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { UploadModule } from '../uploads/upload.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    UploadModule,
    forwardRef(() => AuthModule),
    MongooseModule.forFeature([
      {
        name: User.name,
        schema: UserSchema,
      },
    ]),
  ],
  exports: [MongooseModule, UserService],
  controllers: [UserController],
  providers: [UserService],
})
export class UserModule {}
