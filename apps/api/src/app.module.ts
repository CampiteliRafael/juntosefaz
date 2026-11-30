import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { Argon2AdmissionService } from './auth/argon2-admission.service.js';
import { AuthIdentifierService } from './auth/auth-identifier.service.js';
import { AuthAttemptTransactionService } from './auth/auth-attempt-transaction.service.js';
import { AuthAttemptStateService } from './auth/auth-attempt-state.service.js';
import { SessionService } from './auth/session.service.js';
import { AuthRetentionService } from './auth/auth-retention.service.js';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';
import { PasswordHasherService } from './auth/password-hasher.service.js';
import { ProgressiveLoginDelayService } from './auth/progressive-login-delay.service.js';
import { DatabaseHealthController } from './health/database-health.controller.js';
import { PrismaService } from './prisma/prisma.service.js';
import { UserProfileService } from './users/user-profile.service.js';
import { AccountStatusService } from './users/account-status.service.js';
import { AccountAdminController } from './users/account-admin.controller.js';
import { SecurityAlertController } from './users/security-alert.controller.js';
import { EmailVerificationService } from './users/email-verification.service.js';

@Module({
  controllers: [
    AppController,
    DatabaseHealthController,
    AuthController,
    AccountAdminController,
    SecurityAlertController,
  ],
  providers: [
    PrismaService,
    {
      provide: Argon2AdmissionService,
      useFactory: () => new Argon2AdmissionService(),
    },
    PasswordHasherService,
    AuthIdentifierService,
    AuthAttemptTransactionService,
    AuthAttemptStateService,
    AuthRetentionService,
    SessionService,
    AuthService,
    ProgressiveLoginDelayService,
    UserProfileService,
    AccountStatusService,
    EmailVerificationService,
  ],
  exports: [
    PrismaService,
    Argon2AdmissionService,
    PasswordHasherService,
    AuthIdentifierService,
    AuthAttemptTransactionService,
    AuthAttemptStateService,
    AuthRetentionService,
    SessionService,
    AuthService,
    ProgressiveLoginDelayService,
    UserProfileService,
    AccountStatusService,
    EmailVerificationService,
  ],
})
export class AppModule {}
