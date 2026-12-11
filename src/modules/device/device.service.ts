import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Device } from './schema/device.schema';
import { Model, Types } from 'mongoose';
import { User } from '../users/schemas/user.schema';

@Injectable()
export class DeviceService {
  constructor(
    @InjectModel(Device.name)
    private readonly deviceModel: Model<Device>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
  ) {}

  async registerDevice(userId: string, token: string): Promise<Device> {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('Invalid user id');
    }
    const normalizedToken = token.trim();
    if (!normalizedToken) {
      throw new BadRequestException('Device token is required');
    }

    const objectUserId = new Types.ObjectId(userId);
    const user = await this.userModel.findById(objectUserId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.deviceModel.findOneAndUpdate(
      { user: objectUserId },
      { $set: { token: normalizedToken } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
}
