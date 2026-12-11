import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import OpenAI from 'openai';
import { DISCOVERY_QUIZ_QUESTIONS } from '../constants/quiz-questions.constant';
import {
  DiscoveryAiPersona,
  DiscoveryProfile,
} from '../schemas/discovery-profile.schema';

export interface CompatibilityResult {
  score: number;
  reason: string;
}

export interface CandidateProfileSummary {
  userId: string;
  name: string;
  bio: string;
  interests: string[];
  province: string;
  distanceKm?: number | null;
  quizAnswers: { questionId: string; answerKey: string; answerText: string }[];
  aiPersona?: DiscoveryAiPersona;
}

@Injectable()
export class AiMatchmakerService {
  private readonly logger = new Logger(AiMatchmakerService.name);
  private readonly client: OpenAI | null;
  private readonly model: string;
  private readonly cacheTtlSeconds = 60 * 60 * 24; // 24 hours

  constructor(
    private readonly configService: ConfigService,
    @Inject('REDIS_CONFIG')
    private readonly redis: Redis,
  ) {
    const apiKey = this.configService.get<string>('AI_API_KEY')?.trim();
    const baseURL =
      this.configService.get<string>('AI_BASE_URL')?.trim() ||
      'https://api.openai.com/v1';
    this.model =
      this.configService.get<string>('AI_MODEL')?.trim() || 'gpt-4o-mini';
    const timeout = Number(
      this.configService.get<string>('AI_TIMEOUT_MS') || 12000,
    );

    if (apiKey) {
      this.client = new OpenAI({
        apiKey,
        baseURL,
        timeout: Number.isFinite(timeout) ? timeout : 12000,
      });
      this.logger.log(
        `AI Matchmaker enabled (model=${this.model}, baseURL=${baseURL})`,
      );
    } else {
      this.client = null;
      this.logger.warn(
        'AI_API_KEY is not set — using deterministic rule-based matchmaking fallback.',
      );
    }
  }

  /**
   * Layer 1: Generate a concise Vietnamese Vibe Persona from quiz answers + interests + bio.
   * Called once when the user saves/updates their Discovery Profile.
   */
  public async generateVibePersona(
    profile: Pick<DiscoveryProfile, 'bio' | 'interests' | 'quizAnswers'>,
  ): Promise<DiscoveryAiPersona> {
    const fallback = this.buildFallbackPersona(profile);
    if (!this.client) {
      return fallback;
    }

    try {
      const quizSummary = profile.quizAnswers
        .map((a) => `- ${a.questionId}: ${a.answerText}`)
        .join('\n');

      const response = await this.client.chat.completions.create({
        model: this.model,
        temperature: 0.6,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Bạn là chuyên gia tâm lý hẹn hò của ứng dụng LoveSync. Hãy phân tích hồ sơ ngắn gọn, ấm áp bằng tiếng Việt và trả về đúng JSON với 4 khóa string: vibeTitle (3-6 từ), vibeSummary (1-2 câu dưới 28 từ), communicationStyle (3-6 từ), loveLanguage (3-6 từ).',
          },
          {
            role: 'user',
            content: `Bio: ${profile.bio || '(chưa có)'}\nSở thích: ${(profile.interests || []).join(', ') || '(chưa chọn)'}\nQuiz:\n${quizSummary || '(chưa trả lời)'}`,
          },
        ],
      });

      const raw = response.choices?.[0]?.message?.content;
      if (!raw) return fallback;

      const parsed = JSON.parse(raw) as Partial<DiscoveryAiPersona>;
      if (!parsed.vibeTitle || !parsed.vibeSummary) {
        return fallback;
      }

      return {
        vibeTitle: String(parsed.vibeTitle).trim().slice(0, 60),
        vibeSummary: String(parsed.vibeSummary).trim().slice(0, 220),
        communicationStyle: String(
          parsed.communicationStyle || fallback.communicationStyle,
        )
          .trim()
          .slice(0, 60),
        loveLanguage: String(parsed.loveLanguage || fallback.loveLanguage)
          .trim()
          .slice(0, 60),
        updatedAt: new Date(),
      };
    } catch (error) {
      this.logger.warn(
        `generateVibePersona AI call failed, using fallback: ${(error as Error).message}`,
      );
      return fallback;
    }
  }

  /**
   * Layer 2: Score compatibility + generate a 1-sentence Vietnamese reason for candidates.
   * Uses Redis pair cache (24h TTL) to avoid redundant LLM calls.
   */
  public async scoreCandidates(
    viewer: CandidateProfileSummary,
    candidates: CandidateProfileSummary[],
  ): Promise<Map<string, CompatibilityResult>> {
    const results = new Map<string, CompatibilityResult>();
    if (candidates.length === 0) return results;

    const misses: CandidateProfileSummary[] = [];

    // 1. Check Redis cache first
    await Promise.all(
      candidates.map(async (candidate) => {
        const cacheKey = this.buildCompatCacheKey(
          viewer.userId,
          candidate.userId,
        );
        try {
          const cached = await this.redis.get(cacheKey);
          if (cached) {
            const parsed = JSON.parse(cached) as CompatibilityResult;
            if (typeof parsed.score === 'number' && parsed.reason) {
              results.set(candidate.userId, parsed);
              return;
            }
          }
        } catch {
          // Ignore Redis read error and compute fresh
        }
        misses.push(candidate);
      }),
    );

    if (misses.length === 0) return results;

    // 2. Compute deterministic baseline for every miss (guarantees instant fallback)
    const fallbackMap = new Map<string, CompatibilityResult>();
    for (const candidate of misses) {
      fallbackMap.set(
        candidate.userId,
        this.computeRuleBasedCompatibility(viewer, candidate),
      );
    }

    // 3. Batch enhance via OpenAI-compatible API if configured
    if (this.client) {
      try {
        const aiScores = await this.scoreBatchWithAi(viewer, misses);
        for (const [candidateId, res] of aiScores.entries()) {
          fallbackMap.set(candidateId, res);
        }
      } catch (error) {
        this.logger.warn(
          `scoreCandidates AI batch failed, using rule-based fallback: ${(error as Error).message}`,
        );
      }
    }

    // 4. Write to Redis cache & output map
    await Promise.all(
      misses.map(async (candidate) => {
        const computed = fallbackMap.get(candidate.userId);
        results.set(candidate.userId, computed);
        const cacheKey = this.buildCompatCacheKey(
          viewer.userId,
          candidate.userId,
        );
        try {
          await this.redis.set(
            cacheKey,
            JSON.stringify(computed),
            'EX',
            this.cacheTtlSeconds,
          );
        } catch {
          // Ignore Redis write error
        }
      }),
    );

    return results;
  }

  /**
   * Layer 3: Generate 3 personalized Vietnamese conversation starters (Icebreakers) when matched.
   */
  public async generateIcebreakers(
    userA: CandidateProfileSummary,
    userB: CandidateProfileSummary,
  ): Promise<string[]> {
    const fallback = this.buildFallbackIcebreakers(userA, userB);
    if (!this.client) return fallback;

    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        temperature: 0.8,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'Bạn là trợ lý mở lời tinh tế của LoveSync. Tạo 3 câu mở lời tiếng Việt tự nhiên, thân thiện (mỗi câu dưới 18 từ) để 2 người vừa match bắt đầu trò chuyện. KHÔNG gọi đích danh tên riêng (chỉ dùng "bạn" hoặc "cậu") để cả hai người đều bấm gửi được. Trả về JSON: { "icebreakers": ["...", "...", "..."] }.',
          },
          {
            role: 'user',
            content: `Người 1 (${userA.name}): sở thích [${userA.interests.join(', ')}], vibe: ${userA.aiPersona?.vibeTitle || userA.bio}\nNgười 2 (${userB.name}): sở thích [${userB.interests.join(', ')}], vibe: ${userB.aiPersona?.vibeTitle || userB.bio}`,
          },
        ],
      });

      const raw = response.choices?.[0]?.message?.content;
      if (!raw) return fallback;

      const parsed = JSON.parse(raw) as { icebreakers?: unknown };
      if (Array.isArray(parsed.icebreakers) && parsed.icebreakers.length > 0) {
        const cleaned = parsed.icebreakers
          .map((item) => String(item).trim())
          .filter((item) => item.length > 0)
          .slice(0, 3);
        if (cleaned.length > 0) return cleaned;
      }
      return fallback;
    } catch (error) {
      this.logger.warn(
        `generateIcebreakers AI call failed, using fallback: ${(error as Error).message}`,
      );
      return fallback;
    }
  }

  private async scoreBatchWithAi(
    viewer: CandidateProfileSummary,
    candidates: CandidateProfileSummary[],
  ): Promise<Map<string, CompatibilityResult>> {
    const map = new Map<string, CompatibilityResult>();
    if (!this.client) return map;

    const payload = candidates.slice(0, 10).map((c) => ({
      userId: c.userId,
      name: c.name,
      interests: c.interests,
      vibe: c.aiPersona?.vibeTitle || '',
      loveLanguage: c.aiPersona?.loveLanguage || '',
      province: c.province,
    }));

    const response = await this.client.chat.completions.create({
      model: this.model,
      temperature: 0.4,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'Bạn là AI Matchmaker của LoveSync. Chấm điểm hợp nhau (score 55-98) và viết 1 câu lý do hợp gu tiếng Việt ấm áp, tự nhiên (dưới 18 từ) cho từng ứng viên. Trả về JSON: { "results": [{ "userId": "...", "score": 88, "reason": "..." }] }.',
        },
        {
          role: 'user',
          content: `Người xem: sở thích [${viewer.interests.join(', ')}], vibe: ${viewer.aiPersona?.vibeTitle || ''}, loveLanguage: ${viewer.aiPersona?.loveLanguage || ''}, khu vực: ${viewer.province}\nỨng viên: ${JSON.stringify(payload)}`,
        },
      ],
    });

    const raw = response.choices?.[0]?.message?.content;
    if (!raw) return map;

    const parsed = JSON.parse(raw) as {
      results?: { userId?: string; score?: number; reason?: string }[];
    };
    if (!Array.isArray(parsed.results)) return map;

    for (const item of parsed.results) {
      if (!item?.userId || typeof item.score !== 'number' || !item.reason) {
        continue;
      }
      const clampedScore = Math.max(50, Math.min(99, Math.round(item.score)));
      map.set(String(item.userId), {
        score: clampedScore,
        reason: String(item.reason).trim().slice(0, 140),
      });
    }
    return map;
  }

  public computeRuleBasedCompatibility(
    viewer: CandidateProfileSummary,
    candidate: CandidateProfileSummary,
  ): CompatibilityResult {
    const viewerInterests = new Set(
      (viewer.interests || []).map((i) => i.toLowerCase()),
    );
    const sharedInterests = (candidate.interests || []).filter((i) =>
      viewerInterests.has(i.toLowerCase()),
    );

    const viewerQuiz = new Map(
      (viewer.quizAnswers || []).map((q) => [q.questionId, q.answerKey]),
    );
    let sharedQuizCount = 0;
    for (const ans of candidate.quizAnswers || []) {
      if (viewerQuiz.get(ans.questionId) === ans.answerKey) {
        sharedQuizCount++;
      }
    }

    const interestScore = Math.min(40, sharedInterests.length * 14);
    const quizScore = Math.min(40, sharedQuizCount * 10);
    let locationScore = 8;
    if (
      typeof candidate.distanceKm === 'number' &&
      candidate.distanceKm <= 15
    ) {
      locationScore = 18;
    } else if (
      viewer.province &&
      candidate.province &&
      viewer.province.toLowerCase() === candidate.province.toLowerCase()
    ) {
      locationScore = 15;
    }

    const rawScore =
      52 + Math.round((interestScore + quizScore + locationScore) * 0.45);
    const score = Math.max(58, Math.min(97, rawScore));

    let reason: string;
    if (sharedInterests.length >= 2) {
      reason = `Cùng chung niềm yêu thích ${sharedInterests.slice(0, 2).join(' & ')} và nhịp sống khá đồng điệu.`;
    } else if (sharedInterests.length === 1) {
      reason = `Cả hai đều thích ${sharedInterests[0]} và có nhiều điểm tương đồng trong gu hẹn hò.`;
    } else if (sharedQuizCount >= 2) {
      reason = `Cùng đồng điệu về ngôn ngữ yêu thương và cách chia sẻ cảm xúc.`;
    } else if (
      viewer.province &&
      candidate.province &&
      viewer.province.toLowerCase() === candidate.province.toLowerCase()
    ) {
      reason = `Cùng ở ${candidate.province} — rất dễ bắt đầu bằng một buổi cà phê nhẹ nhàng.`;
    } else {
      reason = `Phong cách trò chuyện bổ trợ cho nhau, hứa hẹn nhiều điều thú vị khi làm quen.`;
    }

    return { score, reason };
  }

  private buildFallbackPersona(
    profile: Pick<DiscoveryProfile, 'bio' | 'interests' | 'quizAnswers'>,
  ): DiscoveryAiPersona {
    const answerMap = new Map(
      (profile.quizAnswers || []).map((a) => [a.questionId, a.answerKey]),
    );

    const lookupTrait = (questionId: string, defaultValue: string): string => {
      const key = answerMap.get(questionId);
      const q = DISCOVERY_QUIZ_QUESTIONS.find((item) => item.id === questionId);
      const opt = q?.options.find((o) => o.key === key);
      return opt?.trait || defaultValue;
    };

    const loveLanguage = lookupTrait(
      'love_language',
      'Trân trọng thời gian bên nhau',
    );
    const communicationStyle = lookupTrait(
      'communication_pace',
      'Ấm áp và chân thành',
    );
    const weekendTrait = lookupTrait('weekend_rhythm', 'Cân bằng và tinh tế');
    const topInterests = (profile.interests || []).slice(0, 2);

    const vibeTitle =
      weekendTrait.length <= 32 ? weekendTrait : 'Tâm hồn ấm áp & tinh tế';
    const vibeSummary =
      topInterests.length > 0
        ? `Yêu thích ${topInterests.join(', ')}, đề cao sự chân thành và ${loveLanguage.toLowerCase()}.`
        : `Đề cao sự chân thành, ${loveLanguage.toLowerCase()} và những cuộc trò chuyện có chiều sâu.`;

    return {
      vibeTitle,
      vibeSummary,
      communicationStyle,
      loveLanguage,
      updatedAt: new Date(),
    };
  }

  private buildFallbackIcebreakers(
    userA: CandidateProfileSummary,
    userB: CandidateProfileSummary,
  ): string[] {
    const aInterests = new Set(userA.interests.map((i) => i.toLowerCase()));
    const shared = userB.interests.filter((i) =>
      aInterests.has(i.toLowerCase()),
    );

    const first =
      shared.length > 0
        ? `Chào ${userB.name}! Thấy tụi mình cùng thích ${shared[0]}, dạo này bạn có khám phá gì mới không?`
        : `Chào ${userB.name}! Rất vui được hợp gu với bạn, tuần này của bạn trôi qua thế nào rồi?`;

    const second = userB.aiPersona?.loveLanguage
      ? `Ấn tượng vibe "${userB.aiPersona.vibeTitle}" của bạn ghê — buổi hẹn cuối tuần lý tưởng của bạn là gì?`
      : `Nếu có một buổi chiều rảnh cuối tuần này, bạn thích đi cà phê yên tĩnh hay dạo phố ăn vặt hơn?`;

    const third = `Mình bắt đầu bằng một câu hỏi nhanh nhé: điều nhỏ xíu nào hôm nay khiến bạn mỉm cười?`;

    return [first, second, third];
  }

  private buildCompatCacheKey(userIdA: string, userIdB: string): string {
    const [first, second] = [userIdA, userIdB].sort();
    return `discovery:compat:${first}:${second}`;
  }
}
