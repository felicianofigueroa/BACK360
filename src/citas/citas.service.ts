import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrearCitaDto } from './dto/crear-cita.dto';
import { Cita } from './entities/cita.entity';
import { RecordatoriosService } from '../recordatorios/recordatorios.service';

@Injectable()
export class CitasService {
  constructor(
    @InjectRepository(Cita)
    private readonly citasRepo: Repository<Cita>,
    private readonly recordatorios: RecordatoriosService,
  ) {}

  async crear(dto: CrearCitaDto) {
    // Regla decidida: sin consentimiento no se crea cliente ni cita.
    // Al aceptar: guardar consentimiento_en = NOW() y aviso_version en `cliente`.
    if (dto.consentimiento !== true) {
      throw new BadRequestException('Se requiere consentimiento para crear la cita.');
    }

    const fecha = new Date(dto.fecha_hora);
    // Regla decidida (20 nov): cancelar/reprogramar con 2 días de límite.
    const cancelableHasta = new Date(fecha.getTime() - 2 * 24 * 60 * 60 * 1000);

    // TODO lunes 30 nov: insertar en `cliente` (con consentimiento_en/aviso_version)
    // y en `cita` con folio único A360-XXXX. El índice único uq_cita_slot
    // (negocio_id, empleado_id, fecha_hora) debe rechazar duplicados con error 1062.
    // Decisión 8 dic (A: empleado obligatorio donde aplique): sin validación
    // extra de duplicados en backend ni columna generada. En Básico sigue el
    // hueco conocido de MySQL con empleado_id NULL en el índice único.

    const folio = 'A360-0001'; // TODO: generar folio único real.

    await this.recordatorios.crearParaCita(folio, dto.cliente_whatsapp);

    return {
      folio,
      fecha_hora: dto.fecha_hora,
      cancelable_hasta: cancelableHasta.toISOString(),
      estado: 'confirmada',
    };
  }

  listarPorNegocioFecha(negocioId: number, fecha: string) {
    // TODO: SELECT de `cita` por negocio_id y DATE(fecha_hora) = fecha (panel del negocio).
    return { negocio_id: negocioId, fecha, citas: [] };
  }

  async cancelar(id: number) {
    // Regla decidida (20 nov): solo si faltan >= 2 días (hoy <= cancelable_hasta).
    // Misma regla que la prueba en SQL (prueba-cancelacion-planb.sql):
    // un solo UPDATE atómico; 1 fila afectada = éxito, 0 = no se cancela.
    // Se usa NOW() de MySQL, no la hora del servidor Node, para que la API
    // y la prueba en SQL den el mismo resultado.
    const resultado = await this.citasRepo
      .createQueryBuilder()
      .update(Cita)
      .set({ estado: 'cancelada' })
      .where('id = :id', { id })
      .andWhere("estado = 'confirmada'")
      .andWhere('cancelable_hasta IS NOT NULL AND NOW() <= cancelable_hasta')
      .execute();

    if (resultado.affected === 1) {
      const cita = await this.citasRepo.findOneBy({ id });
      return {
        id,
        folio: cita?.folio,
        estado: 'cancelada',
        fecha_hora: cita?.fecha_hora,
        cancelable_hasta: cita?.cancelable_hasta,
      };
    }

    // 0 filas: distinguir "no existe" de "límite vencido / ya cancelada".
    const cita = await this.citasRepo.findOneBy({ id });
    if (!cita) {
      throw new NotFoundException(`No existe una cita con id ${id}.`);
    }
    if (cita.estado !== 'confirmada') {
      throw new BadRequestException(
        `La cita ${cita.folio} ya está en estado '${cita.estado}' y no se puede cancelar.`,
      );
    }
    throw new BadRequestException(
      `Ya venció el límite para cancelar la cita ${cita.folio} ` +
        `(cancelable hasta ${cita.cancelable_hasta}). Solo se puede cancelar con 2 días de anticipación.`,
    );
  }

  async reporteDia1(negocioId: number, fecha?: string) {
    // Decisión 8 dic: reporte día 1 = 1, citas por día.
    // Misma consulta que la vista reporte_1_citas_por_dia en
    // parches-decisiones-lunes.sql (bloque R). Los candidatos 2 (ingresos
    // por servicio) y 3 (clientes frecuentes) quedan fuera del día 1.
    // Si se pasa ?fecha=YYYY-MM-DD, devuelve solo ese día; si no, todos.
    const qb = this.citasRepo
      .createQueryBuilder('cita')
      .select('DATE(cita.fecha_hora)', 'dia')
      .addSelect('COUNT(*)', 'citas')
      .where('cita.negocio_id = :negocioId', { negocioId })
      .groupBy('dia')
      .orderBy('dia', 'ASC');
    if (fecha) {
      qb.andWhere('DATE(cita.fecha_hora) = :fecha', { fecha });
    }
    const filas = await qb.getRawMany();

    return {
      negocio_id: negocioId,
      fecha: fecha ?? null,
      reporte: 'citas_por_dia',
      dias: filas.map((f) => ({
        dia:
          f.dia instanceof Date
            ? f.dia.toISOString().slice(0, 10)
            : String(f.dia).slice(0, 10),
        citas: Number(f.citas),
      })),
    };
  }
}
