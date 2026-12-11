import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CitasController } from './citas.controller';
import { CitasService } from './citas.service';
import { Cita } from './entities/cita.entity';
import { Cliente } from './entities/cliente.entity';
import { Negocio } from '../negocios/entities/negocio.entity';
import { Servicio } from '../servicios/entities/servicio.entity';
import { RecordatoriosModule } from '../recordatorios/recordatorios.module';

@Module({
  // Crear cita real necesita Cliente (guardar nombre/WhatsApp y
  // consentimiento), Negocio y Servicio (validar que existen y que el
  // servicio es de ese negocio), además de Cita.
  imports: [
    TypeOrmModule.forFeature([Cita, Cliente, Negocio, Servicio]),
    RecordatoriosModule,
  ],
  controllers: [CitasController],
  providers: [CitasService],
})
export class CitasModule {}
