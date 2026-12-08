import { Controller, Get, Param, Query, NotImplementedException } from '@nestjs/common';
import { NegociosService } from './negocios.service';

@Controller('negocios')
export class NegociosController {
  constructor(private readonly negocios: NegociosService) {}

  // Búsqueda por tipo (respuesta 20 nov). Solo: barberia | estetica | salon_unas
  @Get()
  listar(@Query('tipo') tipo?: string) {
    return this.negocios.listarPorTipo(tipo);
  }

  @Get(':id')
  detalle(@Param('id') id: string) {
    return this.negocios.detalle(Number(id));
  }

  // TODO pendiente: depende de tu decisión horario A/B.
  // A: un solo horario en negocio (horario_apertura/cierre).
  // B: tabla horario por dia_tipo (semana/sábado/domingo) — parche H-B.
  @Get(':id/disponibilidad')
  disponibilidad(@Param('id') id: string, @Query('fecha') fecha: string) {
    throw new NotImplementedException(
      `Disponibilidad pendiente de decisión horario A/B (negocio ${id}, fecha ${fecha})`,
    );
  }
}
