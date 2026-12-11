import { ConfigService } from '@nestjs/config';
import type Redis from 'ioredis';
import {
  AiMatchmakerService,
  CandidateProfileSummary,
} from './ai-matchmaker.service';

describe('AiMatchmakerService', () => {
  const makeConfig = (values: Record<string, string | undefined>) =>
    ({
      get: jest.fn((key: string) => values[key]),
    }) as unknown as ConfigService;

  const makeRedis = () => {
    const getMock = jest.fn().mockResolvedValue(null);
    const setMock = jest.fn().mockResolvedValue('OK');
    return {
      redis: { get: getMock, set: setMock } as unknown as Redis,
      getMock,
      setMock,
    };
  };

  const viewer: CandidateProfileSummary = {
    userId: '507f1f77bcf86cd799439011',
    name: 'An',
    bio: 'Thích cà phê và du lịch',
    interests: ['Cà phê', 'Du lịch', 'Âm nhạc'],
    province: 'TP. Hồ Chí Minh',
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'quality_time',
        answerText: 'Dành trọn thời gian chất lượng bên nhau',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'coffee_talk',
        answerText: 'Quán cà phê yên tĩnh',
      },
    ],
  };

  const candidate: CandidateProfileSummary = {
    userId: '507f1f77bcf86cd799439012',
    name: 'Minh',
    bio: 'Mê cà phê và phượt cuối tuần',
    interests: ['Cà phê', 'Du lịch', 'Chụp ảnh'],
    province: 'TP. Hồ Chí Minh',
    distanceKm: 5,
    quizAnswers: [
      {
        questionId: 'love_language',
        answerKey: 'quality_time',
        answerText: 'Dành trọn thời gian chất lượng bên nhau',
      },
      {
        questionId: 'ideal_date',
        answerKey: 'coffee_talk',
        answerText: 'Quán cà phê yên tĩnh',
      },
    ],
  };

  it('generates a deterministic fallback persona when AI_API_KEY is empty', async () => {
    const { redis } = makeRedis();
    const service = new AiMatchmakerService(makeConfig({}), redis);
    const persona = await service.generateVibePersona({
      bio: viewer.bio,
      interests: viewer.interests,
      quizAnswers: viewer.quizAnswers,
    });

    expect(persona.vibeTitle).toBeTruthy();
    expect(persona.vibeSummary).toContain('Cà phê');
    expect(persona.loveLanguage).toBe('Trân trọng thời gian bên nhau');
  });

  it('returns cached compatibility score from Redis without recomputing', async () => {
    const { redis, getMock, setMock } = makeRedis();
    getMock.mockResolvedValueOnce(
      JSON.stringify({ score: 94, reason: 'Cached AI reason' }),
    );
    const service = new AiMatchmakerService(makeConfig({}), redis);

    const scores = await service.scoreCandidates(viewer, [candidate]);
    expect(scores.get(candidate.userId)).toEqual({
      score: 94,
      reason: 'Cached AI reason',
    });
    expect(setMock).not.toHaveBeenCalled();
  });

  it('computes high rule-based score and caches it in Redis on cache miss', async () => {
    const { redis, setMock } = makeRedis();
    const service = new AiMatchmakerService(makeConfig({}), redis);

    const scores = await service.scoreCandidates(viewer, [candidate]);
    const res = scores.get(candidate.userId);

    expect(res).toBeDefined();
    expect(res.score).toBeGreaterThanOrEqual(75);
    expect(res.reason).toContain('Cà phê');
    expect(setMock).toHaveBeenCalledTimes(1);
  });

  it('generates 3 personalized fallback icebreakers referencing shared interests', async () => {
    const { redis } = makeRedis();
    const service = new AiMatchmakerService(makeConfig({}), redis);
    const icebreakers = await service.generateIcebreakers(viewer, candidate);

    expect(icebreakers).toHaveLength(3);
    expect(icebreakers[0]).toContain('Cà phê');
  });
});
