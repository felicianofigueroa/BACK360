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

  // Regla decidida (20 nov): reprogramar con el mismo límite de 2 días.
  @Post('citas/:id/reprogramar')
  reprogramar(
    @Param('id') id: string,
    @Body() body: { fecha_hora: string },
  ) {
    return this.citas.reprogramar(Number(id), body?.fecha_hora);
  }

  // Recordatorio por WhatsApp (decisión 20 nov): el guardado, el mensaje
  // listo y el enlace wa.me para enviarlo a mano.
  @Get('citas/:id/recordatorio')
  recordatorio(@Param('id') id: string) {
    return this.citas.verRecordatorio(Number(id));
  }

  // Decisión 8 dic: reporte día 1 = 1, citas por día.
  @Get('negocios/:id/reportes/dia-1')
  reporteDia1(@Param('id') id: string, @Query('fecha') fecha: string) {
    return this.citas.reporteDia1(Number(id), fecha);
  }
}
