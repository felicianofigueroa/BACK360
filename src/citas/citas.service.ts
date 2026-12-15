import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrearCitaDto } from './dto/crear-cita.dto';
import { Cita } from './entities/cita.entity';
import { Cliente } from './entities/cliente.entity';
import { Negocio } from '../negocios/entities/negocio.entity';
import { Servicio } from '../servicios/entities/servicio.entity';
import { RecordatoriosService } from '../recordatorios/recordatorios.service';

const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

@Injectable()
export class CitasService {
  constructor(
    @InjectRepository(Cita)
    private readonly citasRepo: Repository<Cita>,
    @InjectRepository(Cliente)
    private readonly clientesRepo: Repository<Cliente>,
    @InjectRepository(Negocio)
    private readonly negociosRepo: Repository<Negocio>,
    @InjectRepository(Servicio)
    private readonly serviciosRepo: Repository<Servicio>,
    private readonly recordatorios: RecordatoriosService,
  ) {}

  async crear(dto: CrearCitaDto) {
    // Regla decidida: sin consentimiento no se crea cliente ni cita.
    // Al aceptar: guardar consentimiento_en = NOW() y aviso_version en `cliente`.
    if (dto.consentimiento !== true) {
      throw new BadRequestException('Se requiere consentimiento para crear la cita.');
    }

    const fecha = new Date(dto.fecha_hora);
    if (Number.isNaN(fecha.getTime())) {
      throw new BadRequestException('fecha_hora no es una fecha válida.');
    }
    // Regla decidida (20 nov): cancelar/reprogramar con 2 días de límite.
    const cancelableHasta = new Date(fecha.getTime() - 2 * 24 * 60 * 60 * 1000);

    // 1. Negocio y servicio deben existir, y el servicio debe ser de ese negocio.
    const negocio = await this.negociosRepo.findOneBy({ id: dto.negocio_id });
    if (!negocio) {
      throw new NotFoundException(
        `No existe un negocio con id ${dto.negocio_id}.`,
      );
    }
    const servicio = await this.serviciosRepo.findOneBy({
      id: dto.servicio_id,
    });
    // Ojo: MySQL devuelve los bigint como texto ("1"), así que hay que
    // convertir a número antes de comparar (mismo caso que disponibilidad).
    if (!servicio || Number(servicio.negocio_id) !== dto.negocio_id) {
      throw new NotFoundException(
        `No existe un servicio con id ${dto.servicio_id} para el negocio ${dto.negocio_id}.`,
      );
    }

    // 2. Empleado obligatorio (decisión 8 dic, A). Si viene en el DTO,
    // debe existir y estar activo en ese negocio. Si no viene, se asigna
    // el primer empleado activo del negocio elegido: así el frontend ya
    // no manda un empleado_id fijo (antes mandaba siempre el 1, que solo
    // existe en la Barbería de ejemplo y rompía la reserva de cualquier
    // negocio nuevo). Si el negocio no tiene empleados activos, no se
    // crea la cita.
    let empleadoId: number;
    if (dto.empleado_id) {
      const empleado = await this.citasRepo.query(
        'SELECT id FROM empleado WHERE id = ? AND negocio_id = ? AND activo = TRUE',
        [dto.empleado_id, dto.negocio_id],
      );
      if (!empleado.length) {
        throw new NotFoundException(
          `No existe un empleado activo con id ${dto.empleado_id} para el negocio ${dto.negocio_id}.`,
        );
      }
      empleadoId = Number(empleado[0].id);
    } else {
      const empleados = await this.citasRepo.query(
        'SELECT id FROM empleado WHERE negocio_id = ? AND activo = TRUE ORDER BY id ASC LIMIT 1',
        [dto.negocio_id],
      );
      if (!empleados.length) {
        throw new BadRequestException(
          `El negocio ${dto.negocio_id} todavía no tiene empleados activos para tomar la cita.`,
        );
      }
      empleadoId = Number(empleados[0].id);
    }

    // 3. El horario no debe estar ocupado: ninguna cita pendiente o
    // confirmada del mismo negocio y empleado (o del negocio, si no hay
    // empleado) que se cruce con este turno, según la duración del servicio.
    // Es la misma regla de cruce que disponibilidad (9 dic).
    const inicioMin = fecha.getHours() * 60 + fecha.getMinutes();
    const finMin = inicioMin + servicio.duracion_min;
    const dia = dto.fecha_hora.slice(0, 10);
    const qb = this.citasRepo
      .createQueryBuilder('cita')
      .where('cita.negocio_id = :negocioId', { negocioId: dto.negocio_id })
      .andWhere('DATE(cita.fecha_hora) = :dia', { dia })
      .andWhere(`cita.estado IN ('pendiente', 'confirmada')`);
    qb.andWhere('cita.empleado_id = :empleadoId', { empleadoId });
    const citasDia = await qb.getMany();
    const serviciosDelNegocio = await this.serviciosRepo.find({
      where: { negocio_id: dto.negocio_id },
    });
    const duracionPorServicio = new Map(
      serviciosDelNegocio.map((s) => [Number(s.id), s.duracion_min]),
    );
    const ocupado = citasDia.some((cita) => {
      const cInicio = new Date(cita.fecha_hora);
      const cInicioMin = cInicio.getHours() * 60 + cInicio.getMinutes();
      const cDur = duracionPorServicio.get(Number(cita.servicio_id)) ?? 30;
      return inicioMin < cInicioMin + cDur && cInicioMin < finMin;
    });
    if (ocupado) {
      throw new ConflictException(
        `Ese horario ya está ocupado para el negocio ${dto.negocio_id}.`,
      );
    }

    // 4. Cliente: reutilizar por WhatsApp si ya existe (actualizando su
    // consentimiento), si no crearlo. Así no se duplica en cada reserva.
    let cliente = await this.clientesRepo.findOneBy({
      whatsapp: dto.cliente_whatsapp,
    });
    if (cliente) {
      cliente.nombre = dto.cliente_nombre;
      cliente.consentimiento_en = new Date();
      cliente.aviso_version = dto.aviso_version;
      cliente = await this.clientesRepo.save(cliente);
    } else {
      cliente = await this.clientesRepo.save({
        nombre: dto.cliente_nombre,
        whatsapp: dto.cliente_whatsapp,
        correo: null,
        consentimiento_en: new Date(),
        aviso_version: dto.aviso_version,
      });
    }

    // 5. Folio único A360-XXXX, secuencial: el siguiente al folio mayor
    // que ya existe (la semilla trae A360-0001, así que la siguiente es
    // A360-0002). El índice único de folio protege contra duplicados.
    const max = await this.citasRepo
      .createQueryBuilder('cita')
      .select('MAX(cita.folio)', 'max')
      .getRawOne();
    const ultimo = max?.max ? Number(String(max.max).slice(5)) : 0;
    const folio = `A360-${String((Number.isNaN(ultimo) ? 0 : ultimo) + 1).padStart(4, '0')}`;

    const cita = await this.citasRepo.save({
      folio,
      negocio_id: dto.negocio_id,
      cliente_id: cliente.id,
      servicio_id: dto.servicio_id,
      empleado_id: empleadoId,
      fecha_hora: fecha,
      estado: 'confirmada',
      cancelable_hasta: cancelableHasta,
    });

    // Recordatorio por WhatsApp (decisión 20 nov): queda guardado como
    // 'programado' en la tabla `recordatorio`. Guardarlo no es enviarlo;
    // el envío automático necesita un proveedor de WhatsApp todavía no
    // elegido. El mensaje listo para enviar se ve en
    // GET /citas/:id/recordatorio.
    const recordatorio = await this.recordatorios.crearParaCita(
      Number(cita.id),
    );

    return {
      id: cita.id,
      folio,
      fecha_hora: dto.fecha_hora,
      cancelable_hasta: cancelableHasta.toISOString(),
      estado: 'confirmada',
      negocio_id: dto.negocio_id,
      servicio_id: dto.servicio_id,
      empleado_id: empleadoId,
      cliente_id: cliente.id,
      recordatorio,
    };
  }

  async listarPorNegocioFecha(negocioId: number, fecha: string) {
    // Panel del negocio (arranque-frontend, pantalla 6):
    // GET /negocios/:id/citas?fecha=YYYY-MM-DD — agenda del día, con
    // nombre del cliente y del servicio para mostrarla sin otra llamada.
    // Antes devolvía siempre { citas: [] }; ahora lee de verdad de MySQL.
    if (!fecha || !FECHA_RE.test(fecha)) {
      throw new BadRequestException(
        'fecha es obligatoria con formato YYYY-MM-DD.',
      );
    }
    const negocio = await this.negociosRepo.findOneBy({ id: negocioId });
    if (!negocio) {
      throw new NotFoundException(
        `No existe un negocio con id ${negocioId}.`,
      );
    }
    const citas = await this.citasRepo
      .createQueryBuilder('cita')
      .where('cita.negocio_id = :negocioId', { negocioId })
      .andWhere('DATE(cita.fecha_hora) = :fecha', { fecha })
      .orderBy('cita.fecha_hora', 'ASC')
      .getMany();
    if (!citas.length) {
      return { negocio_id: negocioId, fecha, citas: [] };
    }
    // Nombres para el panel: servicio por id del negocio, cliente por id.
    // Ojo: MySQL devuelve los bigint como texto ("1"), así que hay que
    // convertir a número antes de comparar (mismo caso que disponibilidad).
    const serviciosDelNegocio = await this.serviciosRepo.find({
      where: { negocio_id: negocioId },
    });
    const servicioPorId = new Map(
      serviciosDelNegocio.map((s) => [Number(s.id), s.nombre]),
    );
    const clienteIds = [...new Set(citas.map((c) => Number(c.cliente_id)))];
    const clientes = await this.clientesRepo
      .createQueryBuilder('cliente')
      .where('cliente.id IN (:...clienteIds)', { clienteIds })
      .getMany();
    const clientePorId = new Map(
      clientes.map((c) => [
        Number(c.id),
        { nombre: c.nombre, whatsapp: c.whatsapp },
      ]),
    );
    return {
      negocio_id: negocioId,
      fecha,
      citas: citas.map((cita) => {
        const cliente = clientePorId.get(Number(cita.cliente_id));
        return {
          id: Number(cita.id),
          folio: cita.folio,
          fecha_hora: cita.fecha_hora,
          estado: cita.estado,
          cancelable_hasta: cita.cancelable_hasta,
          servicio_id: Number(cita.servicio_id),
          servicio_nombre:
            servicioPorId.get(Number(cita.servicio_id)) ?? null,
          cliente_id: Number(cita.cliente_id),
          cliente_nombre: cliente?.nombre ?? null,
          cliente_whatsapp: cliente?.whatsapp ?? null,
          empleado_id:
            cita.empleado_id == null ? null : Number(cita.empleado_id),
        };
      }),
    };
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
      // Sin recordatorio pendiente para una cita cancelada.
      await this.recordatorios.eliminarProgramados(id);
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

  async reprogramar(id: number, fechaHoraNueva: string) {
    // Regla decidida (20 nov): cancelar/reprogramar con 2 días de límite.
    // Cancelar ya era real; reprogramar no existía como endpoint.
    // Se conserva el mismo folio y el estado 'confirmada': marcarla
    // 'reprogramada' liberaría el horario, porque disponibilidad y el
    // chequeo de duplicados solo cuentan 'pendiente'/'confirmada'.
    const nueva = new Date(fechaHoraNueva);
    if (!fechaHoraNueva || Number.isNaN(nueva.getTime())) {
      throw new BadRequestException(
        'fecha_hora es obligatoria y debe ser una fecha válida.',
      );
    }
    const cita = await this.citasRepo.findOneBy({ id });
    if (!cita) {
      throw new NotFoundException(`No existe una cita con id ${id}.`);
    }
    if (cita.estado !== 'confirmada') {
      throw new BadRequestException(
        `La cita ${cita.folio} ya está en estado '${cita.estado}' y no se puede reprogramar.`,
      );
    }

    // El horario nuevo no debe estar ocupado: misma regla de cruce que
    // crear/disponibilidad, excluyendo esta misma cita.
    const negocioId = Number(cita.negocio_id);
    const servicio = await this.serviciosRepo.findOneBy({
      id: Number(cita.servicio_id),
    });
    const duracion = servicio?.duracion_min ?? 30;
    const inicioMin = nueva.getHours() * 60 + nueva.getMinutes();
    const finMin = inicioMin + duracion;
    const dia = fechaHoraNueva.slice(0, 10);
    const qb = this.citasRepo
      .createQueryBuilder('cita')
      .where('cita.negocio_id = :negocioId', { negocioId })
      .andWhere('DATE(cita.fecha_hora) = :dia', { dia })
      .andWhere(`cita.estado IN ('pendiente', 'confirmada')`)
      .andWhere('cita.id != :id', { id });
    if (cita.empleado_id != null) {
      qb.andWhere('cita.empleado_id = :empleadoId', {
        empleadoId: Number(cita.empleado_id),
      });
    }
    const citasDia = await qb.getMany();
    const serviciosDelNegocio = await this.serviciosRepo.find({
      where: { negocio_id: negocioId },
    });
    const duracionPorServicio = new Map(
      serviciosDelNegocio.map((s) => [Number(s.id), s.duracion_min]),
    );
    const ocupado = citasDia.some((otra) => {
      const oInicio = new Date(otra.fecha_hora);
      const oInicioMin = oInicio.getHours() * 60 + oInicio.getMinutes();
      const oDur = duracionPorServicio.get(Number(otra.servicio_id)) ?? 30;
      return inicioMin < oInicioMin + oDur && oInicioMin < finMin;
    });
    if (ocupado) {
      throw new ConflictException(
        `Ese horario ya está ocupado para el negocio ${negocioId}.`,
      );
    }

    // UPDATE atómico con el límite, igual que cancelar: NOW() de MySQL
    // contra el cancelable_hasta actual. 0 filas = límite vencido.
    const cancelableHasta = new Date(
      nueva.getTime() - 2 * 24 * 60 * 60 * 1000,
    );
    const resultado = await this.citasRepo
      .createQueryBuilder()
      .update(Cita)
      .set({ fecha_hora: nueva, cancelable_hasta: cancelableHasta })
      .where('id = :id', { id })
      .andWhere("estado = 'confirmada'")
      .andWhere('cancelable_hasta IS NOT NULL AND NOW() <= cancelable_hasta')
      .execute();
    if (resultado.affected !== 1) {
      throw new BadRequestException(
        `Ya venció el límite para reprogramar la cita ${cita.folio} ` +
          `(cancelable hasta ${cita.cancelable_hasta}). Solo se puede reprogramar con 2 días de anticipación.`,
      );
    }
    // La fecha nueva también lleva recordatorio programado.
    const recordatorio = await this.recordatorios.asegurarParaCita(id);
    return {
      id,
      folio: cita.folio,
      estado: 'confirmada',
      fecha_hora_anterior: cita.fecha_hora,
      fecha_hora: fechaHoraNueva,
      cancelable_hasta: cancelableHasta.toISOString(),
      recordatorio,
    };
  }

  async verRecordatorio(id: number) {
    // GET /citas/:id/recordatorio — el recordatorio guardado, el mensaje
    // listo y un enlace wa.me que abre WhatsApp con el mensaje escrito
    // (envío manual del negocio, gratis). El envío automático todavía
    // no existe: falta elegir proveedor de WhatsApp.
    const cita = await this.citasRepo.findOneBy({ id });
    if (!cita) {
      throw new NotFoundException(`No existe una cita con id ${id}.`);
    }
    const [cliente, negocio, servicio, recordatorio] = await Promise.all([
      this.clientesRepo.findOneBy({ id: Number(cita.cliente_id) }),
      this.negociosRepo.findOneBy({ id: Number(cita.negocio_id) }),
      this.serviciosRepo.findOneBy({ id: Number(cita.servicio_id) }),
      this.recordatorios.ultimoParaCita(id),
    ]);
    // fecha_hora es DATETIME sin zona en MySQL; se lee tal cual se guardó.
    const fechaHora = new Date(cita.fecha_hora).toISOString();
    const dia = fechaHora.slice(0, 10);
    const hora = fechaHora.slice(11, 16);
    const mensaje =
      `Hola ${cliente?.nombre ?? ''}, te recordamos tu cita ${cita.folio} ` +
      `en ${negocio?.nombre ?? 'el negocio'} para ` +
      `${servicio?.nombre ?? 'tu servicio'} el ${dia} a las ${hora}. ` +
      `Si necesitas cancelar o reprogramar, hazlo con 2 días de anticipación.`;
    // wa.me necesita el número con código de país, solo dígitos.
    // Un número mexicano de 10 dígitos lleva 52 enfrente.
    let digitos = (cliente?.whatsapp ?? '').replace(/\D/g, '');
    if (digitos.length === 10) {
      digitos = `52${digitos}`;
    }
    return {
      cita_id: id,
      folio: cita.folio,
      estado_cita: cita.estado,
      recordatorio: recordatorio
        ? {
            id: Number(recordatorio.id),
            canal: recordatorio.canal,
            estado: recordatorio.estado,
            enviado_en: recordatorio.enviado_en,
          }
        : null,
      cliente_nombre: cliente?.nombre ?? null,
      cliente_whatsapp: cliente?.whatsapp ?? null,
      mensaje,
      enlace_whatsapp:
        digitos.length >= 12
          ? `https://wa.me/${digitos}?text=${encodeURIComponent(mensaje)}`
          : null,
      nota:
        'El enlace abre WhatsApp con el mensaje listo para enviar a mano. ' +
        'El envío automático aún no está conectado.',
    };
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
