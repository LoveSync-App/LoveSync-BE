import { ConfigService } from '@nestjs/config';
import { Types } from 'mongoose';
import { MockDataService } from './mock-data.service';

describe('MockDataService', () => {
  const makeConfig = (values: Record<string, string | undefined>) =>
    ({
      get: jest.fn((key: string) => values[key]),
    }) as unknown as ConfigService;

  const makeLeanQuery = <T>(value: T) => ({
    select: jest.fn().mockReturnThis(),
    lean: jest.fn().mockReturnThis(),
    exec: jest.fn().mockResolvedValue(value),
  });

  const makeModels = () => {
    const userModel = {
      findOne: jest.fn(),
      create: jest.fn(),
    };
    const profileModel = {
      findOne: jest.fn(),
      create: jest.fn(),
    };
    const swipeModel = {
      findOne: jest.fn(),
      create: jest.fn(),
    };
    const matchModel = {
      findOne: jest.fn(),
      create: jest.fn(),
    };
    const matchMessageModel = {
      countDocuments: jest.fn(),
      create: jest.fn(),
    };
    return {
      userModel,
      profileModel,
      swipeModel,
      matchModel,
      matchMessageModel,
    };
  };

  it('does nothing when ENABLE_MOCK_DATA is false', async () => {
    const m = makeModels();
    const service = new MockDataService(
      makeConfig({ ENABLE_MOCK_DATA: 'false', NODE_ENV: 'development' }),
      m.userModel as never,
      m.profileModel as never,
      m.swipeModel as never,
      m.matchModel as never,
      m.matchMessageModel as never,
    );

    const res = await service.seedIfEnabled();
    expect(res.ran).toBe(false);
    expect(m.userModel.findOne).not.toHaveBeenCalled();
  });

  it('refuses to run when NODE_ENV is production even if ENABLE_MOCK_DATA=true', async () => {
    const m = makeModels();
    const service = new MockDataService(
      makeConfig({ ENABLE_MOCK_DATA: 'true', NODE_ENV: 'production' }),
      m.userModel as never,
      m.profileModel as never,
      m.swipeModel as never,
      m.matchModel as never,
      m.matchMessageModel as never,
    );

    const res = await service.seedIfEnabled();
    expect(res.ran).toBe(false);
    expect(m.userModel.findOne).not.toHaveBeenCalled();
  });

  it('skips creating any records when mock data already exists (idempotent)', async () => {
    const m = makeModels();
    m.userModel.findOne.mockImplementation(() =>
      makeLeanQuery({ _id: new Types.ObjectId() }),
    );
    m.profileModel.findOne.mockImplementation(() =>
      makeLeanQuery({ _id: new Types.ObjectId() }),
    );
    m.swipeModel.findOne.mockImplementation(() =>
      makeLeanQuery({ _id: new Types.ObjectId() }),
    );
    m.matchModel.findOne.mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: new Types.ObjectId() }),
    });
    m.matchMessageModel.countDocuments.mockReturnValue({
      exec: jest.fn().mockResolvedValue(2),
    });

    const service = new MockDataService(
      makeConfig({ ENABLE_MOCK_DATA: 'true', NODE_ENV: 'development' }),
      m.userModel as never,
      m.profileModel as never,
      m.swipeModel as never,
      m.matchModel as never,
      m.matchMessageModel as never,
    );

    const res = await service.seedIfEnabled();
    expect(res).toEqual({
      ran: true,
      createdUsers: 0,
      createdProfiles: 0,
      createdSwipes: 0,
      createdMatches: 0,
    });
    expect(m.userModel.create).not.toHaveBeenCalled();
    expect(m.profileModel.create).not.toHaveBeenCalled();
    expect(m.swipeModel.create).not.toHaveBeenCalled();
    expect(m.matchModel.create).not.toHaveBeenCalled();
    expect(m.matchMessageModel.create).not.toHaveBeenCalled();
  });
});
