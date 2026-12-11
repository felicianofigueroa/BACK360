import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NegociosController } from './negocios.controller';
import { NegociosService } from './negocios.service';
import { Negocio } from './entities/negocio.entity';
import { Servicio } from '../servicios/entities/servicio.entity';
import { Cita } from '../citas/entities/cita.entity';

@Module({
  // Disponibilidad necesita Servicio (duración del turno) y Cita
  // (qué horas ya están ocupadas ese día).
  imports: [TypeOrmModule.forFeature([Negocio, Servicio, Cita])],
  controllers: [NegociosController],
  providers: [NegociosService],
  exports: [NegociosService, TypeOrmModule],
})
export class NegociosModule {}
