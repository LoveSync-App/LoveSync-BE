import { S3Client } from '@aws-sdk/client-s3';

export interface MinioConfig {
  endpoint: string;
  port: number;
  useSSL: boolean;
  accessKey: string;
  secretKey: string;
  bucket: string;
  publicUrl: string;
  region: string;
}

/**
 * Đọc cấu hình kết nối MinIO từ biến môi trường.
 */
export function getMinioConfig(): MinioConfig {
  const endpoint = (process.env.MINIO_ENDPOINT || 'localhost').trim();
  const parsedPort = Number(process.env.MINIO_PORT || 9000);
  const port =
    Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 9000;
  const useSSL =
    String(process.env.MINIO_USE_SSL || 'false').toLowerCase() === 'true';
  const accessKey = (process.env.MINIO_ACCESS_KEY || '').trim();
  const secretKey = (process.env.MINIO_SECRET_KEY || '').trim();
  const bucket = (process.env.MINIO_BUCKET || 'lovesync').trim();
  const protocol = useSSL ? 'https' : 'http';
  const defaultPublicUrl = `${protocol}://${endpoint}:${port}`;
  const publicUrl = (process.env.MINIO_PUBLIC_URL || defaultPublicUrl)
    .trim()
    .replace(/\/+$/, '');
  const region = (process.env.MINIO_REGION || 'us-east-1').trim();

  return {
    endpoint,
    port,
    useSSL,
    accessKey,
    secretKey,
    bucket,
    publicUrl,
    region,
  };
}

/**
 * Khởi tạo S3Client tương thích với MinIO (bật forcePathStyle).
 */
export function createMinioClient(
  config: MinioConfig = getMinioConfig(),
): S3Client {
  if (!config.accessKey || !config.secretKey) {
    throw new Error(
      'MinIO credentials are missing. Please configure MINIO_ACCESS_KEY and MINIO_SECRET_KEY.',
    );
  }

  const protocol = config.useSSL ? 'https' : 'http';
  return new S3Client({
    region: config.region,
    endpoint: `${protocol}://${config.endpoint}:${config.port}`,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKey,
      secretAccessKey: config.secretKey,
    },
  });
}
