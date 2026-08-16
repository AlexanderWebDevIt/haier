// Синхронизирует файлы из uploads/works с БД:
// каждый файл (кроме .gitkeep), у которого нет записи Work с этим imageUrl,
// добавляется в галерею. Повторный запуск безопасен (idempotent).
import { config } from 'dotenv';
config({ path: '.env', override: true });

import { readdirSync } from 'fs';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const UPLOAD_DIR = 'uploads/works';

async function main() {
  const files = readdirSync(UPLOAD_DIR)
    .filter((f) => f !== '.gitkeep')
    .sort((a, b) => a.localeCompare(b, 'ru'));

  const existing = await prisma.work.findMany({ select: { imageUrl: true } });
  const existingUrls = new Set(existing.map((w) => w.imageUrl));

  let created = 0;
  for (const file of files) {
    const imageUrl = `/uploads/works/${file}`;
    if (existingUrls.has(imageUrl)) continue;
    const title = file.replace(/\.[^.]+$/, '');
    await prisma.work.create({
      data: { title, imageUrl, sortOrder: created },
    });
    created++;
  }

  console.log(`Найдено файлов: ${files.length}, добавлено записей: ${created}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
