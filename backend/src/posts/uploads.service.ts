import {
  Injectable,
  NotFoundException,
  StreamableFile,
  UnsupportedMediaTypeException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { access, mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import exifr from 'exifr';

export type UploadedImage = {
  buffer: Buffer;
  mimetype: string;
  originalname: string;
  size: number;
};

type StoredImage = {
  storagePath: string;
  capturedAt: Date | null;
  exifLatitude: number | null;
  exifLongitude: number | null;
};

const imageTypes = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
} as const;
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

@Injectable()
export class UploadsService {
  private readonly uploadDir: string;

  constructor(config: ConfigService) {
    this.uploadDir = resolve(config.getOrThrow<string>('UPLOAD_DIR'));
  }

  async store(file: UploadedImage): Promise<StoredImage> {
    const extension = detectExtension(file.buffer);
    if (!extension) {
      throw new UnsupportedMediaTypeException({
        code: 'INVALID_IMAGE_TYPE',
        message: 'JPEG, PNG 또는 WebP 이미지만 업로드할 수 있습니다.',
      });
    }

    await mkdir(this.uploadDir, { recursive: true });
    const filename = `${randomUUID()}.${extension}`;
    await writeFile(resolve(this.uploadDir, filename), file.buffer, {
      flag: 'wx',
    });

    const [metadata, coordinates] = await Promise.all([
      exifr.parse(file.buffer, ['DateTimeOriginal']).catch(() => undefined),
      exifr.gps(file.buffer).catch(() => undefined),
    ]);
    const capturedAt = readCapturedAt(metadata);
    const latitude = validLatitude(coordinates?.latitude)
      ? coordinates.latitude
      : null;
    const longitude = validLongitude(coordinates?.longitude)
      ? coordinates.longitude
      : null;

    return {
      storagePath: `uploads/${filename}`,
      capturedAt,
      exifLatitude: latitude,
      exifLongitude: longitude,
    };
  }

  async remove(storagePath: string): Promise<void> {
    const filename = storagePath.split('/').at(-1);
    if (!filename || !isSafeFilename(filename)) return;
    await unlink(resolve(this.uploadDir, filename)).catch((error: unknown) => {
      if (!isMissingFileError(error)) throw error;
    });
  }

  async open(filename: string): Promise<StreamableFile> {
    if (!isSafeFilename(filename)) throw new NotFoundException();
    const extension = extname(filename).slice(1) as keyof typeof imageTypes;
    const path = resolve(this.uploadDir, filename);
    await access(path).catch(() => {
      throw new NotFoundException();
    });
    return new StreamableFile(createReadStream(path), {
      type: imageTypes[extension],
      disposition: `inline; filename="${filename}"`,
    });
  }
}

function detectExtension(buffer: Buffer): keyof typeof imageTypes | null {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  )
    return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(pngSignature))
    return 'png';
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  )
    return 'webp';
  return null;
}

function isSafeFilename(filename: string): boolean {
  return /^[0-9a-f-]{36}\.(?:jpg|png|webp)$/.test(filename);
}

function readCapturedAt(metadata: unknown): Date | null {
  if (
    !metadata ||
    typeof metadata !== 'object' ||
    !('DateTimeOriginal' in metadata)
  )
    return null;
  const value = metadata.DateTimeOriginal;
  if (value instanceof Date && Number.isFinite(value.getTime())) return value;
  return null;
}

function validLatitude(value: unknown): value is number {
  return typeof value === 'number' && value >= -90 && value <= 90;
}

function validLongitude(value: unknown): value is number {
  return typeof value === 'number' && value >= -180 && value <= 180;
}

function isMissingFileError(error: unknown): boolean {
  return Boolean(
    error &&
    typeof error === 'object' &&
    'code' in error &&
    error.code === 'ENOENT',
  );
}
