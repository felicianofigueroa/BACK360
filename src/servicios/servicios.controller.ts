import { Controller, Get, Param } from '@nestjs/common';
import { ServiciosService } from './servicios.service';

@Controller('negocios')
export class ServiciosController {
  constructor(private readonly servicios: ServiciosService) {}

  @Get(':id/servicios')
  listar(@Param('id') id: string) {
    return this.servicios.listarPorNegocio(Number(id));
  }
}
