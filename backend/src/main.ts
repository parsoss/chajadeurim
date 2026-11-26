import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const webUrl = config.getOrThrow<string>('WEB_URL');

  app.setGlobalPrefix('api');
  app.useSecurityHeaders();
  app.enableCsrfProtection({ trustedOrigins: [webUrl] });
  app.enableShutdownHooks();

  await app.listen(
    config.getOrThrow<number>('PORT'),
    config.getOrThrow<string>('HOST'),
  );
}
await bootstrap();
