import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { DatabaseHealthController } from './health/database-health.controller.js';
import { PrismaService } from './prisma/prisma.service.js';

@Module({
  controllers: [AppController, DatabaseHealthController],
  providers: [PrismaService],
  exports: [PrismaService],
})
export class AppModule {}
