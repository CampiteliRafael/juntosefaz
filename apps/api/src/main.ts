import 'reflect-metadata';
import { config as loadEnv } from 'dotenv';
import { NestFactory } from '@nestjs/core';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppModule } from './app.module.js';
import { parseTrustedProxyCidrs } from './auth/client-ip.js';
import { createClientIpMiddleware } from './auth/client-ip.middleware.js';
import {
  createAuthSecurityMiddleware,
  parseAllowedOrigins,
} from './auth/auth-security.middleware.js';

const envPath = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../.env',
);
loadEnv({ path: envPath });

async function bootstrap(): Promise<void> {
  const trustedProxyCidrs = parseTrustedProxyCidrs(
    process.env.TRUSTED_PROXY_CIDRS,
  );
  const allowedOrigins = parseAllowedOrigins(process.env.AUTH_ALLOWED_ORIGINS);
  const app = await NestFactory.create(AppModule);

  app.use(createClientIpMiddleware(trustedProxyCidrs));
  app.use(createAuthSecurityMiddleware(allowedOrigins));
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  });
  app.enableShutdownHooks();
  app.setGlobalPrefix('api/v1');

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port);
}

void bootstrap();
