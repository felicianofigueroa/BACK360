import { Injectable, BadRequestException } from '@nestjs/common';

const TIPOS_VALIDOS = ['barberia', 'estetica', 'salon_unas'];

@Injectable()
export class NegociosService {
  // TODO lunes 30 nov: conectar a la tabla `negocio` con TypeORM/Repository.
  // La consulta debe usar el índice idx_negocio_tipo (búsqueda por tipo).
  listarPorTipo(tipo?: string) {
    if (tipo && !TIPOS_VALIDOS.includes(tipo)) {
      throw new BadRequestException(`tipo debe ser uno de: ${TIPOS_VALIDOS.join(', ')}`);
    }
    // Placeholder hasta conectar MySQL real:
    return { tipo: tipo ?? null, negocios: [] };
  }

  detalle(id: number) {
    // Placeholder hasta conectar MySQL real.
    return { id, negocio: null };
  }
}
