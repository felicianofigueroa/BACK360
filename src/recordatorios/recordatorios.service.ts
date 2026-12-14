import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Recordatorio } from './entities/recordatorio.entity';

@Injectable()
export class RecordatoriosService {
  constructor(
    @InjectRepository(Recordatorio)
    private readonly recordatoriosRepo: Repository<Recordatorio>,
  ) {}

  // Decisión 20 nov: recordatorio por WhatsApp. Antes esto era un
  // placeholder que no guardaba nada; ahora inserta de verdad en
  // `recordatorio` (canal whatsapp, estado programado, enviado_en NULL).
  // Ojo: guardar el recordatorio NO es enviarlo. El envío automático
  // necesita un proveedor de WhatsApp (cuenta/número/plantilla), que
  // todavía no está elegido; ver README del parche.
  async crearParaCita(citaId: number) {
    const recordatorio = await this.recordatoriosRepo.save({
      cita_id: citaId,
      canal: 'whatsapp' as const,
      enviado_en: null,
      estado: 'programado' as const,
    });
    return {
      id: Number(recordatorio.id),
      cita_id: citaId,
      canal: recordatorio.canal,
      estado: recordatorio.estado,
    };
  }

  // Al reprogramar: si ya hay un recordatorio programado se queda; si
  // no hay ninguno (cita creada antes de este parche) o el anterior ya
  // se envió, se crea uno nuevo para la fecha nueva.
  async asegurarParaCita(citaId: number) {
    const programado = await this.recordatoriosRepo.findOneBy({
      cita_id: citaId,
      estado: 'programado',
    });
    if (programado) {
      return {
        id: Number(programado.id),
        cita_id: citaId,
        canal: programado.canal,
        estado: programado.estado,
      };
    }
    return this.crearParaCita(citaId);
  }

  // Al cancelar: se borran los recordatorios pendientes, para que no
  // se le recuerde al cliente una cita cancelada. La tabla no tiene
  // estado 'cancelado' (solo programado/enviado/fallido).
  async eliminarProgramados(citaId: number) {
    await this.recordatoriosRepo.delete({
      cita_id: citaId,
      estado: 'programado',
    });
  }

  // El recordatorio más reciente de una cita, o null si no tiene
  // (p. ej. citas creadas antes de este parche, como A360-0002).
  async ultimoParaCita(citaId: number) {
    const filas = await this.recordatoriosRepo.find({
      where: { cita_id: citaId },
      order: { id: 'DESC' },
      take: 1,
    });
    return filas[0] ?? null;
  }
}
