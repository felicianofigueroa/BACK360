import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  // Ruta raíz de salud: confirma que la app responde en Railway.
  @Get()
  salud() {
    return { ok: true, servicio: 'agenda-360-backend' };
  }
}
