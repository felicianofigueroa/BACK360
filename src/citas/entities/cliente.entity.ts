import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Entidad para la tabla `cliente` creada por miercoles-2-planb-ejecucion.sql.
// synchronize: false en AppModule, así que esta entidad solo lee/escribe;
// nunca crea ni modifica la tabla.
@Entity('cliente')
export class Cliente {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({ type: 'varchar', length: 120 })
  nombre: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  whatsapp: string | null;

  @Column({ type: 'varchar', length: 120, nullable: true })
  correo: string | null;

  // Decisión 8 dic (privacidad aprobada): se guarda la fecha/hora en que
  // el cliente aceptó y la versión del aviso que aceptó.
  @Column({ type: 'timestamp', nullable: true })
  consentimiento_en: Date | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  aviso_version: string | null;
}
