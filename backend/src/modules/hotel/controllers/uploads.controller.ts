import {
  BadRequestException,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { JwtAuthGuard } from '../../../auth/guards/jwt-auth.guard';
import { ApiResponse } from '../../../common/dto/api-response.dto';

interface UploadedImage {
  buffer: Buffer;
  mimetype: string;
  size: number;
}

const IMAGE_TYPES: Record<string, { extension: string; contentType: string }> = {
  'image/jpeg': { extension: '.jpg', contentType: 'image/jpeg' },
  'image/png': { extension: '.png', contentType: 'image/png' },
  'image/webp': { extension: '.webp', contentType: 'image/webp' },
};
const UPLOAD_DIRECTORY = resolve(process.cwd(), 'uploads', 'hotel-images');

function hasValidImageSignature(file: UploadedImage): boolean {
  const bytes = file.buffer;
  if (file.mimetype === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (file.mimetype === 'image/png') {
    return bytes
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (file.mimetype === 'image/webp') {
    return (
      bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP'
    );
  }
  return false;
}

@Controller('uploads')
export class UploadsController {
  @Post('hotel-images')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024, files: 1 },
      fileFilter: (_request, file, callback) =>
        callback(null, Object.hasOwn(IMAGE_TYPES, file.mimetype)),
    }),
  )
  async uploadHotelImage(
    @UploadedFile() file?: UploadedImage,
  ): Promise<ApiResponse<{ url: string }>> {
    const imageType = file && IMAGE_TYPES[file.mimetype];
    if (!file || !imageType || !hasValidImageSignature(file)) {
      throw new BadRequestException('Envie uma imagem JPEG, PNG ou WebP de até 5 MB.');
    }

    await mkdir(UPLOAD_DIRECTORY, { recursive: true });
    const fileName = `${randomUUID()}${imageType.extension}`;
    await writeFile(resolve(UPLOAD_DIRECTORY, fileName), file.buffer, { flag: 'wx' });

    return new ApiResponse(
      { url: `/api/uploads/hotel-images/${fileName}` },
      HttpStatus.CREATED,
      'Imagem enviada com sucesso',
    );
  }

  @Get('hotel-images/:fileName')
  @Header('Cache-Control', 'public, max-age=31536000, immutable')
  @Header('X-Content-Type-Options', 'nosniff')
  async getHotelImage(@Param('fileName') fileName: string): Promise<StreamableFile> {
    if (!/^[0-9a-f-]+\.(jpg|png|webp)$/.test(fileName)) {
      throw new NotFoundException('Imagem não encontrada.');
    }

    try {
      const buffer = await readFile(resolve(UPLOAD_DIRECTORY, fileName));
      const extension = extname(fileName);
      const contentType =
        Object.values(IMAGE_TYPES).find((type) => type.extension === extension)?.contentType ??
        'application/octet-stream';
      return new StreamableFile(buffer, { type: contentType });
    } catch {
      throw new NotFoundException('Imagem não encontrada.');
    }
  }
}
