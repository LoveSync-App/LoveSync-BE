import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { UploadService } from './upload.service';

describe('UploadService (MinIO)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      MINIO_ENDPOINT: 'localhost',
      MINIO_PORT: '9000',
      MINIO_USE_SSL: 'false',
      MINIO_ACCESS_KEY: 'minioadmin',
      MINIO_SECRET_KEY: 'minioadmin',
      MINIO_BUCKET: 'lovesync-test',
      MINIO_PUBLIC_URL: 'http://localhost:9000',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('uploads image to memories/ prefix and returns public URL + key', async () => {
    const service = new UploadService();
    const sendMock = jest
      .fn<Promise<unknown>, [unknown]>()
      .mockResolvedValue({});
    (service as unknown as { client: { send: jest.Mock } }).client = {
      send: sendMock,
    };

    const result = await service.uploadImage({
      buffer: Buffer.from('fake-image'),
      originalname: 'photo.jpg',
      mimetype: 'image/jpeg',
    });

    expect(result.key).toMatch(/^memories\/\d{4}\/\d{2}\/[0-9a-f-]+\.jpg$/);
    expect(result.url).toBe(
      `http://localhost:9000/lovesync-test/${result.key}`,
    );
    expect(result.secure_url).toBe(result.url);
    expect(result.public_id).toBe(result.key);
    expect(sendMock.mock.calls[0][0]).toBeInstanceOf(HeadBucketCommand);
    expect(sendMock.mock.calls[1][0]).toBeInstanceOf(PutObjectCommand);
  });

  it('creates bucket with public-read policy when HeadBucket fails and supports avatars/chat prefixes', async () => {
    const service = new UploadService();
    const sendMock = jest
      .fn<Promise<unknown>, [unknown]>()
      .mockRejectedValueOnce(new Error('NotFound'))
      .mockResolvedValue({});
    (service as unknown as { client: { send: jest.Mock } }).client = {
      send: sendMock,
    };

    const avatarResult = await service.uploadImage(
      {
        buffer: Buffer.from('avatar'),
        originalname: 'me.png',
        mimetype: 'image/png',
      },
      'avatars',
    );
    const chatResult = await service.uploadFile({
      buffer: Buffer.from('pdf-data'),
      originalname: 'doc.pdf',
      mimetype: 'application/pdf',
    });

    expect(avatarResult.key).toMatch(
      /^avatars\/\d{4}\/\d{2}\/[0-9a-f-]+\.png$/,
    );
    expect(chatResult.key).toMatch(/^chat\/\d{4}\/\d{2}\/[0-9a-f-]+\.pdf$/);
    expect(sendMock.mock.calls[0][0]).toBeInstanceOf(HeadBucketCommand);
    expect(sendMock.mock.calls[1][0]).toBeInstanceOf(CreateBucketCommand);
    expect(sendMock.mock.calls[2][0]).toBeInstanceOf(PutBucketPolicyCommand);
    expect(sendMock.mock.calls[3][0]).toBeInstanceOf(PutObjectCommand);
    expect(sendMock.mock.calls[4][0]).toBeInstanceOf(PutObjectCommand);
  });
});
