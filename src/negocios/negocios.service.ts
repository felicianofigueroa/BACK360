import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Negocio } from './entities/negocio.entity';
import { Servicio } from '../servicios/entities/servicio.entity';
import { Cita } from '../citas/entities/cita.entity';

const TIPOS_VALIDOS = ['barberia', 'estetica', 'salon_unas'];
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;

function aMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

function aHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

@Injectable()
export class NegociosService {
  constructor(
    @InjectRepository(Negocio)
    private readonly negociosRepo: Repository<Negocio>,
    @InjectRepository(Servicio)
    private readonly serviciosRepo: Repository<Servicio>,
    @InjectRepository(Cita)
    private readonly citasRepo: Repository<Cita>,
  ) {}

  // GET /negocios?tipo=barberia — usa el índice idx_negocio_tipo.
  // Misma forma de respuesta que el placeholder, para que el
  // Frontend no cambie: { tipo, negocios: [...] }.
  async listarPorTipo(tipo?: string) {
    if (tipo && !TIPOS_VALIDOS.includes(tipo)) {
      throw new BadRequestException(
        `tipo debe ser uno de: ${TIPOS_VALIDOS.join(', ')}`,
      );
    }
    const negocios = await this.negociosRepo.find({
      where: tipo ? { tipo } : {},
      order: { nombre: 'ASC' },
    });
    return { tipo: tipo ?? null, negocios };
  }

  async detalle(id: number) {
    const negocio = await this.negociosRepo.findOneBy({ id });
    if (!negocio) {
      throw new NotFoundException(`No existe un negocio con id ${id}.`);
    }
    return { id, negocio };
  }

  // GET /negocios/:id/disponibilidad?fecha=YYYY-MM-DD&servicio_id=N
  // Horario A (decisión 8 dic 2026): el horario único del negocio
  // vale para todos los días, así que no hay tabla `horario` que consultar.
  // Turnos según la duración del servicio (decisión de Feliciano, 9 dic 2026):
  // un servicio de 30 min genera turnos cada 30 min; uno de 60, cada 60.
  // Un turno queda no disponible si se cruza con una cita pendiente o
  // confirmada de ese negocio en esa fecha.
  async disponibilidad(id: number, fecha: string, servicioId?: string) {
    if (!fecha || !FECHA_RE.test(fecha)) {
      throw new BadRequestException(
        'fecha es obligatoria con formato YYYY-MM-DD.',
      );
    }
    const servicioIdNum = Number(servicioId);
    if (!servicioId || !Number.isInteger(servicioIdNum) || servicioIdNum <= 0) {
      throw new BadRequestException(
        'servicio_id es obligatorio: los turnos dependen de la duración del servicio.',
      );
    }
    const negocio = await this.negociosRepo.findOneBy({ id });
    if (!negocio) {
      throw new NotFoundException(`No existe un negocio con id ${id}.`);
    }
    const servicio = await this.serviciosRepo.findOneBy({
      id: servicioIdNum,
    });
    // Ojo: MySQL devuelve los bigint como texto ("1"), así que hay que
    // convertir a número antes de comparar con el id numérico.
    if (!servicio || Number(servicio.negocio_id) !== id) {
      throw new NotFoundException(
        `No existe un servicio con id ${servicioIdNum} para el negocio ${id}.`,
      );
    }
    if (!negocio.horario_apertura || !negocio.horario_cierre) {
      throw new BadRequestException(
        `El negocio ${id} no tiene horario configurado.`,
      );
    }
    const duracion = servicio.duracion_min;
    if (!duracion || duracion <= 0) {
      throw new BadRequestException(
        `El servicio ${servicioIdNum} no tiene una duración válida.`,
      );
    }
    const apertura = aMinutos(negocio.horario_apertura);
    const cierre = aMinutos(negocio.horario_cierre);

    // Citas que ocupan ese día (pendientes o confirmadas).
    const citas = await this.citasRepo
      .createQueryBuilder('cita')
      .where('cita.negocio_id = :id', { id })
      .andWhere('DATE(cita.fecha_hora) = :fecha', { fecha })
      .andWhere(`cita.estado IN ('pendiente', 'confirmada')`)
      .getMany();
    // Duración de cada cita según su propio servicio.
    const serviciosDelNegocio = await this.serviciosRepo.find({
      where: { negocio_id: id },
    });
    const duracionPorServicio = new Map(
      serviciosDelNegocio.map((s) => [Number(s.id), s.duracion_min]),
    );
    const ocupados = citas.map((cita) => {
      const inicio = new Date(cita.fecha_hora);
      const inicioMin = inicio.getHours() * 60 + inicio.getMinutes();
      const dur =
        duracionPorServicio.get(Number(cita.servicio_id)) ?? duracion;
      return { inicio: inicioMin, fin: inicioMin + dur };
    });

    const turnos: { hora_inicio: string; hora_fin: string; disponible: boolean }[] =
      [];
    for (
      let inicio = apertura;
      inicio + duracion <= cierre;
      inicio += duracion
    ) {
      const fin = inicio + duracion;
      const disponible = !ocupados.some(
        (o) => inicio < o.fin && o.inicio < fin,
      );
      turnos.push({
        hora_inicio: aHora(inicio),
        hora_fin: aHora(fin),
        disponible,
      });
    }

    return {
      negocio_id: id,
      fecha,
      servicio_id: servicioIdNum,
      servicio: servicio.nombre,
      duracion_min: duracion,
      horario_apertura: negocio.horario_apertura,
      horario_cierre: negocio.horario_cierre,
      turnos,
    };
  }
}
