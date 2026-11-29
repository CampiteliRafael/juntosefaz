import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { PasswordHasherService } from './auth/password-hasher.service.js';
import { DatabaseHealthController } from './health/database-health.controller.js';
import { PrismaService } from './prisma/prisma.service.js';
import { UserProfileService } from './users/user-profile.service.js';
import { EmailVerificationService } from './users/email-verification.service.js';

@Module({
  controllers: [AppController, DatabaseHealthController],
  providers: [
    PrismaService,
    PasswordHasherService,
    UserProfileService,
    EmailVerificationService,
  ],
  exports: [
    PrismaService,
    PasswordHasherService,
    UserProfileService,
    EmailVerificationService,
  ],
})
export class AppModule {}
