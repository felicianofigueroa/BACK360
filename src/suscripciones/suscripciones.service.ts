import { Injectable, BadRequestException } from '@nestjs/common';

// Regla decidida (20 nov): Premium permite máximo 3 empleados.
export const LIMITE_EMPLEADOS_PREMIUM = 3;

@Injectable()
export class SuscripcionesService {
  puedeAgregarEmpleado(plan: string, empleadosActuales: number): boolean {
    if (plan === 'premium' && empleadosActuales >= LIMITE_EMPLEADOS_PREMIUM) {
      throw new BadRequestException('El plan Premium permite máximo 3 empleados.');
    }
    return true;
  }
}
