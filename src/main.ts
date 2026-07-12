import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(helmet());
  app.use(cookieParser());

  const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({ origin: allowedOrigins, credentials: true });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  if (!isProd) {
    const config = new DocumentBuilder()
      .setTitle('Public Library API')
      .setDescription(
        'RBAC-protected API for browsing, lending, and returning books.',
      )
      .setVersion('1.0')
      .addBearerAuth(
        { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        'access-token',
      )
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);

    try {
      const docsDir = join(process.cwd(), 'docs');
      mkdirSync(docsDir, { recursive: true });
      writeFileSync(
        join(docsDir, 'openapi.json'),
        JSON.stringify(document, null, 2),
      );
    } catch {
      // Best-effort: skip if the filesystem is read-only (e.g. some prod hosts).
    }
  }

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
