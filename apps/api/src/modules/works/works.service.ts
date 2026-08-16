import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { mkdirSync } from 'fs';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateWorkDto, UpdateWorkDto } from './dto/work.dto';

export const UPLOAD_DIR = 'uploads/works';

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

@Injectable()
export class WorksService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(includeInactive = false) {
    return this.prisma.work.findMany({
      where: includeInactive ? {} : { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { id: 'desc' }],
    });
  }

  async findOne(id: number) {
    const work = await this.prisma.work.findUnique({ where: { id } });
    if (!work) {
      throw new NotFoundException(`Работа ${id} не найдена`);
    }
    return work;
  }

  create(dto: CreateWorkDto) {
    return this.prisma.work.create({
      data: {
        title: dto.title,
        category: dto.category ?? null,
        sortOrder: dto.sortOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async update(id: number, dto: UpdateWorkDto) {
    await this.findOne(id);
    return this.prisma.work.update({
      where: { id },
      data: {
        title: dto.title,
        category: dto.category,
        sortOrder: dto.sortOrder,
        isActive: dto.isActive,
      },
    });
  }

  async remove(id: number) {
    const work = await this.findOne(id);
    await this.deleteImageFile(work.imageUrl);
    await this.prisma.work.delete({ where: { id } });
    return { success: true };
  }

  // ===== Загрузка изображения =====
  saveImage(file: Express.Multer.File): { path: string } {
    if (!file) {
      throw new BadRequestException('Файл не передан');
    }
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException('Допустимы только JPG, PNG, WebP, GIF');
    }
    return { path: `/uploads/works/${file.filename}` };
  }

  async attachImage(id: number, file: Express.Multer.File) {
    const work = await this.findOne(id);
    const { path } = this.saveImage(file);
    const updated = await this.prisma.work.update({
      where: { id },
      data: { imageUrl: path },
    });
    // Старый файл удаляем после успешного сохранения нового пути.
    if (work.imageUrl && work.imageUrl !== path) {
      await this.deleteImageFile(work.imageUrl);
    }
    return updated;
  }

  async removeImage(id: number) {
    const work = await this.findOne(id);
    await this.deleteImageFile(work.imageUrl);
    return this.prisma.work.update({
      where: { id },
      data: { imageUrl: null },
    });
  }

  private async deleteImageFile(url: string | null) {
    if (!url) return;
    const filename = url.split('/').pop();
    if (!filename) return;
    const fullPath = join(process.cwd(), UPLOAD_DIR, filename);
    try {
      await unlink(fullPath);
    } catch {
      // файл уже отсутствует — игнорируем
    }
  }

  static ensureDir() {
    mkdirSync(join(process.cwd(), UPLOAD_DIR), { recursive: true });
  }
}
