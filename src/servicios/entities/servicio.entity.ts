import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Entidad para la tabla `servicio` creada por miercoles-2-planb-ejecucion.sql.
// synchronize: false en AppModule, así que esta entidad solo lee/escribe;
// nunca crea ni modifica la tabla.
@Entity('servicio')
export class Servicio {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'bigint' })
  negocio_id: number;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: {
      to: (v: number) => v,
      from: (v: string) => Number(v),
    },
  })
  precio_mxn: number;

  @Column({ type: 'int' })
  duracion_min: number;
}
