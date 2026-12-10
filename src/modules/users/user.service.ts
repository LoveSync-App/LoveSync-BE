import { InjectModel } from '@nestjs/mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { Model } from 'mongoose';
import {
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UpdateMeDto } from './dto/update-me.dto';
import { UserStatus } from './enum/user-role.enum';
import { AuthSessionService } from '../auth/auth-session.service';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name)
    private userModel: Model<UserDocument>,
    @Inject(forwardRef(() => AuthSessionService))
    private readonly authSessionService: AuthSessionService,
  ) {}

  async getById(id: string): Promise<object> {
    const user = await this.userModel.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.toUserResponse(user);
  }

  async updateMe(id: string, updateMeDto: UpdateMeDto): Promise<object> {
    const updateData: Partial<User> = {};

    if (updateMeDto.name !== undefined) {
      updateData.name = updateMeDto.name.trim();
    }

    if (updateMeDto.phone !== undefined) {
      const phone = updateMeDto.phone.trim();
      updateData.phone = phone || undefined;
    }

    if (updateMeDto.avatar !== undefined) {
      updateData.avatar = updateMeDto.avatar.trim();
    }

    const user = await this.userModel.findByIdAndUpdate(
      id,
      { $set: updateData },
      { returnDocument: 'after', runValidators: true },
    );

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.toUserResponse(user);
  }

  async deleteMe(id: string): Promise<object> {
    const user = await this.userModel.findByIdAndUpdate(
      id,
      { $set: { status: UserStatus.INACTIVE } },
      { returnDocument: 'after' },
    );

    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.authSessionService.revokeUserSessions(
      id,
      'ACCOUNT_DELETED',
      'Tài khoản đã bị vô hiệu hóa',
      { clearDevices: true },
    );

    return this.toUserResponse(user);
  }

  private toUserResponse(user: UserDocument): object {
    return {
      id: user._id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      status: user.status,
      avatar: user.avatar,
    };
  }
}
