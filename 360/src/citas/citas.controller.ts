import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CitasService } from './citas.service';
import { CrearCitaDto } from './dto/crear-cita.dto';

@Controller()
export class CitasController {
  constructor(private readonly citas: CitasService) {}

  @Post('citas')
  crear(@Body() dto: CrearCitaDto) {
    return this.citas.crear(dto);
  }

  @Get('negocios/:id/citas')
  listar(@Param('id') id: string, @Query('fecha') fecha: string) {
    return this.citas.listarPorNegocioFecha(Number(id), fecha);
  }

  @Post('citas/:id/cancelar')
  cancelar(@Param('id') id: string) {
    return this.citas.cancelar(Number(id));
  }

  // TODO pendiente: depende de tu elección de reporte día 1 (1, 2 o 3).
  @Get('negocios/:id/reportes/dia-1')
  reporteDia1(@Param('id') id: string, @Query('fecha') fecha: string) {
    return this.citas.reporteDia1(Number(id), fecha);
  }
}
