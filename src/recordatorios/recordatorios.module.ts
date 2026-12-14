import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecordatoriosService } from './recordatorios.service';
import { Recordatorio } from './entities/recordatorio.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Recordatorio])],
  providers: [RecordatoriosService],
  exports: [RecordatoriosService],
})
export class RecordatoriosModule {}
