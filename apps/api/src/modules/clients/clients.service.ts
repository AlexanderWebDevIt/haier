import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateClientDto, UpdateClientDto } from './dto/client.dto';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: { q?: string }) {
    const q = query.q?.trim();
    return this.prisma.client.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q } },
            ],
          }
        : {},
      include: { _count: { select: { bookings: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
  }

  async findOne(id: number) {
    const client = await this.prisma.client.findUnique({
      where: { id },
      include: {
        bookings: {
          include: { service: true },
          orderBy: { startAt: 'desc' },
        },
      },
    });
    if (!client) throw new NotFoundException('Клиент не найден');
    return client;
  }

  create(dto: CreateClientDto) {
    return this.prisma.client.create({
      data: {
        name: dto.name.trim(),
        phone: dto.phone.trim(),
        email: dto.email ?? null,
        notes: dto.notes ?? null,
      },
    });
  }

  async update(id: number, dto: UpdateClientDto) {
    await this.ensureExists(id);
    return this.prisma.client.update({
      where: { id },
      data: {
        name: dto.name?.trim(),
        phone: dto.phone?.trim(),
        email: dto.email,
        notes: dto.notes,
      },
    });
  }

  async remove(id: number) {
    await this.ensureExists(id);
    await this.prisma.client.delete({ where: { id } });
    return { success: true };
  }

  private async ensureExists(id: number) {
    const client = await this.prisma.client.findUnique({ where: { id } });
    if (!client) throw new NotFoundException('Клиент не найден');
  }
}
