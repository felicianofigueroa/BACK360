import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Entidad para la tabla `negocio` creada por miercoles-2-planb-ejecucion.sql.
// Horario A (decisión 8 dic 2026): un solo horario en negocio
// (horario_apertura / horario_cierre), sin tabla `horario` aparte.
// synchronize: false en AppModule, así que esta entidad solo lee/escribe;
// nunca crea ni modifica la tabla.
@Entity('negocio')
export class Negocio {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  // Respuesta 20 nov: solo barberia | estetica | salon_unas.
  @Column({ type: 'varchar', length: 40 })
  tipo: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  direccion: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  telefono: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  whatsapp: string | null;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 7,
    nullable: true,
    transformer: {
      to: (v: number | null) => v,
      from: (v: string | null) => (v === null ? null : Number(v)),
    },
  })
  lat: number | null;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 7,
    nullable: true,
    transformer: {
      to: (v: number | null) => v,
      from: (v: string | null) => (v === null ? null : Number(v)),
    },
  })
  lon: number | null;

  @Column({ type: 'time', nullable: true })
  horario_apertura: string | null;

  @Column({ type: 'time', nullable: true })
  horario_cierre: string | null;

  @Column({
    type: 'enum',
    enum: ['basico', 'profesional', 'premium'],
    nullable: true,
  })
  plan: 'basico' | 'profesional' | 'premium' | null;

  @Column({ type: 'timestamp', nullable: true })
  creado_en: Date | null;
}
