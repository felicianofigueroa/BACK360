import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CitasController } from './citas.controller';
import { CitasService } from './citas.service';
import { Cita } from './entities/cita.entity';
import { RecordatoriosModule } from '../recordatorios/recordatorios.module';

@Module({
  imports: [TypeOrmModule.forFeature([Cita]), RecordatoriosModule],
  controllers: [CitasController],
  providers: [CitasService],
})
export class CitasModule {}
