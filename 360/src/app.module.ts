import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { NegociosModule } from './negocios/negocios.module';
import { ServiciosModule } from './servicios/servicios.module';
import { CitasModule } from './citas/citas.module';
import { RecordatoriosModule } from './recordatorios/recordatorios.module';
import { SuscripcionesModule } from './suscripciones/suscripciones.module';

@Module({
  imports: [
    // Railway-ready: lee la conexión de variables de entorno.
    // En local usa localhost/root/'' si no hay variables.
    // synchronize: false — las 7 tablas ya las crea el SQL de ejecución.
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
      port: Number(process.env.DB_PORT || process.env.MYSQLPORT || 3306),
      username: process.env.DB_USERNAME || process.env.MYSQLUSER || 'root',
      password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || '',
      database: process.env.DB_DATABASE || process.env.MYSQLDATABASE || 'agenda360',
      autoLoadEntities: true,
      synchronize: false,
      // Si MySQL tarda en arrancar, reintenta antes de rendirse.
      retryAttempts: 10,
      retryDelay: 3000,
    }),
    NegociosModule,
    ServiciosModule,
    CitasModule,
    RecordatoriosModule,
    SuscripcionesModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
