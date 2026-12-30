import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { AppLogger } from './common/logger/logger.service';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';

async function bootstrap() {
  const logger = new AppLogger('Bootstrap');

  const app = await NestFactory.create(AppModule, {
    logger,
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 3000;

  // Global prefix for API endpoints
  app.setGlobalPrefix('api');

  // Enable graceful shutdown hooks (ensures PrismaService.onModuleDestroy runs on SIGTERM/SIGINT)
  app.enableShutdownHooks();

  // CORS setup
  const rawCorsOrigin = configService.get<string>('CORS_ORIGIN');
  const nodeEnv = configService.get<string>('NODE_ENV');
  const allowedOrigins = rawCorsOrigin
    ? rawCorsOrigin
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    : [];
  const corsOrigin =
    allowedOrigins.length > 0 ? allowedOrigins : nodeEnv === 'production' ? false : true;

  app.enableCors({
    origin: corsOrigin,
  });

  // Global Exception Filter
  app.useGlobalFilters(new AllExceptionsFilter());

  // Global Response Formatting Interceptor
  app.useGlobalInterceptors(new TransformInterceptor());

  // Global Validation Pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip non-whitelisted request attributes
      transform: true, // auto transform payloads to DTO instances
      forbidNonWhitelisted: true, // raise error on extra attributes
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger OpenAPI Documentation
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Personal Finance Management API')
    .setDescription('Core backend API service for Personal Finance Management application')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const serverHost = configService.get<string>('SERVER_HOST')?.trim() || 'localhost';
  const apiHostPort = configService.get<string>('API_HOST_PORT')?.trim() || String(port);
  const webHostPort = configService.get<string>('WEB_HOST_PORT')?.trim() || '3001';

  await app.listen(port);
  logger.log(
    `API application started on port ${port} (API route: http://${serverHost}:${apiHostPort}/api)`,
  );
  logger.log(`Swagger documentation available at http://${serverHost}:${apiHostPort}/docs`);
  logger.log(`Web UI expected at http://${serverHost}:${webHostPort}`);
}
bootstrap();
