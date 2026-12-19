import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json } from 'express';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = new DocumentBuilder()
    .setTitle('LocalService Ethiopia API')
    .setDescription('Backend API documentation for LocalService Ethiopia')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
    
  app.enableCors();
  app.setGlobalPrefix('api/v1');
    app.use(json({ limit: '10mb' }));

  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, documentFactory);
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
