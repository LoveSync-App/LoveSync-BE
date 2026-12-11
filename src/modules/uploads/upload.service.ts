import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import {
  createMinioClient,
  getMinioConfig,
  MinioConfig,
} from '../../config/minio.config';

export interface UploadedFilePayload {
  buffer: Buffer;
  originalname?: string;
  mimetype?: string;
}

export interface UploadResult {
  url: string;
  key: string;
  secure_url: string;
  public_id: string;
}

export type UploadFolder = 'avatars' | 'memories' | 'chat';

/**
 * Dịch vụ lưu trữ tệp tin đa phương tiện lên MinIO (S3-compatible).
 */
@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private client: S3Client | null = null;
  private bucketReadyPromise: Promise<void> | null = null;

  constructor() {}

  /**
   * Tải ảnh lên MinIO theo thư mục phân tách (mặc định `memories`).
   */
  async uploadImage(
    file: UploadedFilePayload,
    folder: UploadFolder = 'memories',
  ): Promise<UploadResult> {
    return this.putObject(file, folder);
  }

  /**
   * Tải tệp đính kèm lên MinIO trong thư mục `chat` (hoặc thư mục chỉ định).
   */
  async uploadFile(
    file: UploadedFilePayload,
    folder: UploadFolder = 'chat',
  ): Promise<UploadResult> {
    return this.putObject(file, folder);
  }

  /**
   * Tải buffer lên MinIO bucket và trả về URL công khai cùng object key.
   */
  private async putObject(
    file: UploadedFilePayload,
    folder: UploadFolder,
  ): Promise<UploadResult> {
    if (!file || !file.buffer) {
      throw new BadRequestException('File buffer is required');
    }

    const config = getMinioConfig();
    const client = this.getClient(config);

    try {
      await this.ensureBucketReady(client, config);

      const key = this.buildObjectKey(folder, file.originalname, file.mimetype);
      await client.send(
        new PutObjectCommand({
          Bucket: config.bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype || 'application/octet-stream',
        }),
      );

      const url = `${config.publicUrl}/${config.bucket}/${key}`;
      return {
        url,
        key,
        secure_url: url,
        public_id: key,
      };
    } catch (error) {
      this.logger.error(
        `Failed to upload object to MinIO bucket "${config.bucket}": ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      throw new InternalServerErrorException(
        'Failed to upload file to storage',
      );
    }
  }

  private getClient(config: MinioConfig): S3Client {
    if (!this.client) {
      this.client = createMinioClient(config);
    }
    return this.client;
  }

  private async ensureBucketReady(
    client: S3Client,
    config: MinioConfig,
  ): Promise<void> {
    if (this.bucketReadyPromise === null) {
      this.bucketReadyPromise = (async () => {
        try {
          await client.send(new HeadBucketCommand({ Bucket: config.bucket }));
        } catch {
          await client.send(new CreateBucketCommand({ Bucket: config.bucket }));
          const publicReadPolicy = {
            Version: '2012-10-17',
            Statement: [
              {
                Effect: 'Allow',
                Principal: { AWS: ['*'] },
                Action: ['s3:GetObject'],
                Resource: [`arn:aws:s3:::${config.bucket}/*`],
              },
            ],
          };
          await client.send(
            new PutBucketPolicyCommand({
              Bucket: config.bucket,
              Policy: JSON.stringify(publicReadPolicy),
            }),
          );
          this.logger.log(
            `Created MinIO bucket "${config.bucket}" with public-read policy`,
          );
        }
      })().catch((err) => {
        this.bucketReadyPromise = null;
        throw err;
      });
    }

    await this.bucketReadyPromise;
  }

  private buildObjectKey(
    folder: UploadFolder,
    originalname?: string,
    mimetype?: string,
  ): string {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const rawExt = originalname ? extname(originalname).toLowerCase() : '';
    const safeExt = /^[.][a-z0-9]{1,10}$/.test(rawExt)
      ? rawExt
      : this.extensionFromMime(mimetype);

    return `${folder}/${year}/${month}/${randomUUID()}${safeExt}`;
  }

  private extensionFromMime(mimetype?: string): string {
    if (!mimetype) return '';
    const map: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
      'image/gif': '.gif',
      'image/heic': '.heic',
      'application/pdf': '.pdf',
      'video/mp4': '.mp4',
      'audio/mpeg': '.mp3',
      'audio/mp4': '.m4a',
      'text/plain': '.txt',
    };
    return map[mimetype.toLowerCase()] ?? '';
  }
}
