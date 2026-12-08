import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Entidad para la tabla `cita` creada por miercoles-2-planb-ejecucion.sql
// (o miercoles-25-ejecucion.sql: la estructura es la misma).
// synchronize: false en AppModule, así que esta entidad solo lee/escribe;
// nunca crea ni modifica la tabla.
@Entity('cita')
export class Cita {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 20, unique: true })
  folio: string;

  @Column({ type: 'bigint' })
  negocio_id: number;

  @Column({ type: 'bigint' })
  cliente_id: number;

  @Column({ type: 'bigint' })
  servicio_id: number;

  @Column({ type: 'bigint', nullable: true })
  empleado_id: number | null;

  @Column({ type: 'datetime' })
  fecha_hora: Date;

  @Column({
    type: 'enum',
    enum: ['pendiente', 'confirmada', 'cancelada', 'reprogramada', 'completada'],
    default: 'pendiente',
  })
  estado: 'pendiente' | 'confirmada' | 'cancelada' | 'reprogramada' | 'completada';

  // Límite: 2 días antes de la cita (respuesta 20 nov).
  // Ej. cita 9 dic 10:00 -> cancelable_hasta 7 dic 10:00.
  @Column({ type: 'datetime', nullable: true })
  cancelable_hasta: Date | null;
}
