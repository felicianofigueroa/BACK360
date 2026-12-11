import { Controller, Get, Param, Query } from '@nestjs/common';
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

  // Horario A (decisión 8 dic 2026): horario único en `negocio`.
  // Turnos según la duración del servicio (decisión 9 dic 2026):
  // servicio_id es obligatorio porque el intervalo depende de él.
  @Get(':id/disponibilidad')
  disponibilidad(
    @Param('id') id: string,
    @Query('fecha') fecha: string,
    @Query('servicio_id') servicioId?: string,
  ) {
    return this.negocios.disponibilidad(Number(id), fecha, servicioId);
  }
}
