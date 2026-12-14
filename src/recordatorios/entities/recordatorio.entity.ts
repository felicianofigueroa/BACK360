import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Entidad para la tabla `recordatorio` creada por
// miercoles-2-planb-ejecucion.sql. synchronize: false en AppModule,
// así que esta entidad solo lee/escribe; nunca crea ni modifica la tabla.
// La tabla no tiene columna de hora programada: el recordatorio queda
// 'programado' y enviado_en se llena cuando de verdad se envíe.
@Entity('recordatorio')
export class Recordatorio {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'bigint' })
  cita_id: number;

  // Decisión 20 nov: recordatorio por WhatsApp.
  @Column({ type: 'enum', enum: ['whatsapp', 'correo', 'ambos'] })
  canal: 'whatsapp' | 'correo' | 'ambos';

  @Column({ type: 'timestamp', nullable: true })
  enviado_en: Date | null;

  @Column({
    type: 'enum',
    enum: ['programado', 'enviado', 'fallido'],
    default: 'programado',
  })
  estado: 'programado' | 'enviado' | 'fallido';
}

