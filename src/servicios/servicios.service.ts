import { Injectable } from '@nestjs/common';

@Injectable()
export class ServiciosService {
  // TODO lunes 30 nov: conectar a la tabla `servicio` (precio_mxn, duracion_min).
  listarPorNegocio(negocioId: number) {
    return { negocio_id: negocioId, servicios: [] };
  }
}
