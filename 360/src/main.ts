import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  const port = Number(process.env.PORT || 3000);
  // Railway: escuchar en 0.0.0.0 para que el proxy alcance la app.
  await app.listen(port, '0.0.0.0');
  // Log de arranque sin secretos: solo confirma puerto y presencia de variables.
  console.log(
    `[agenda-360] escuchando en puerto ${port} | DB_HOST presente: ${Boolean(
      process.env.DB_HOST || process.env.MYSQLHOST,
    )} | DB_DATABASE presente: ${Boolean(
      process.env.DB_DATABASE || process.env.MYSQLDATABASE,
    )}`,
  );
}
bootstrap();
