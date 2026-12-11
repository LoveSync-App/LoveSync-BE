import type { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';

const LOCAL_DEV_ORIGIN_PATTERN =
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

/**
 * Phân tích danh sách origin hợp lệ từ biến môi trường CORS_ORIGINS (phân tách bằng dấu phẩy).
 */
export function parseCorsOrigins(raw = process.env.CORS_ORIGINS): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/**
 * Kiểm tra origin có nằm trong danh sách cho phép hay không.
 * Request không có Origin (app mobile native, server-to-server) luôn được cho phép.
 */
export function isOriginAllowed(
  origin: string | undefined,
  allowedOrigins: readonly string[] = parseCorsOrigins(),
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;

  const isProduction = (nodeEnv || '').toLowerCase() === 'production';
  if (!isProduction && allowedOrigins.length === 0) {
    return LOCAL_DEV_ORIGIN_PATTERN.test(origin);
  }

  return false;
}

/**
 * Tạo cấu hình CORS dùng chung cho HTTP và Socket.IO Gateways.
 */
export function createCorsOptions(
  overrides: Partial<CorsOptions> = {},
): CorsOptions {
  return {
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    ...overrides,
  };
}
