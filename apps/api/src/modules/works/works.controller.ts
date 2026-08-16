import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UnprocessableEntityException,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { Public } from '../../common/decorators/public.decorator';
import { CreateWorkDto, UpdateWorkDto } from './dto/work.dto';
import { WorksService, UPLOAD_DIR } from './works.service';

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function makeFilename(file: Express.Multer.File): string {
  const ext = EXT[file.mimetype] ?? 'jpg';
  const base = file.originalname
    .replace(/\.[^.]+$/, '')
    .replace(/[^\wа-яА-ЯёЁ-]+/gi, '-')
    .slice(0, 40) || 'photo';
  return `${Date.now()}-${base}-${Math.round(Math.random() * 1e6)}.${ext}`;
}

@Controller('works')
export class WorksController {
  constructor(private readonly worksService: WorksService) {}

  @Public()
  @Get()
  findAll(@Query('all') all?: string) {
    return this.worksService.findAll(all === 'true');
  }

  @Post()
  create(@Body() dto: CreateWorkDto) {
    return this.worksService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateWorkDto) {
    return this.worksService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.worksService.remove(id);
  }

  @Post(':id/image')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: join(process.cwd(), UPLOAD_DIR),
        filename: (_req, file, cb) => cb(null, makeFilename(file)),
      }),
    }),
  )
  async uploadImage(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    if (!file) {
      throw new UnprocessableEntityException('Файл не передан');
    }
    try {
      return await this.worksService.attachImage(id, file);
    } catch (err) {
      await unlink(join(process.cwd(), UPLOAD_DIR, file.filename)).catch(() => {});
      if (err instanceof NotFoundException) throw err;
      throw err;
    }
  }

  @Delete(':id/image')
  removeImage(@Param('id', ParseIntPipe) id: number) {
    return this.worksService.removeImage(id);
  }
}
