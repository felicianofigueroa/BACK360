import { Injectable } from '@nestjs/common';

@Injectable()
export class RecordatoriosService {
  // Regla decidida (20 nov): recordatorio por WhatsApp.
  // TODO lunes 30 nov: insertar en `recordatorio` (canal whatsapp, estado programado).
  async crearParaCita(folio: string, whatsapp: string) {
    return { folio, canal: 'whatsapp', destino: whatsapp, estado: 'programado' };
  }
}
