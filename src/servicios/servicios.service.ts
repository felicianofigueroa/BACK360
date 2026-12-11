import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Servicio } from './entities/servicio.entity';
import { Negocio } from '../negocios/entities/negocio.entity';

@Injectable()
export class ServiciosService {
  constructor(
    @InjectRepository(Servicio)
    private readonly serviciosRepo: Repository<Servicio>,
    @InjectRepository(Negocio)
    private readonly negociosRepo: Repository<Negocio>,
  ) {}

  // GET /negocios/:id/servicios
  // Misma forma de respuesta que el placeholder, para que el
  // Frontend no cambie: { negocio_id, servicios: [...] }.
  async listarPorNegocio(negocioId: number) {
    const negocio = await this.negociosRepo.findOneBy({ id: negocioId });
    if (!negocio) {
      throw new NotFoundException(
        `No existe un negocio con id ${negocioId}.`,
      );
    }
    const servicios = await this.serviciosRepo.find({
      where: { negocio_id: negocioId },
      order: { nombre: 'ASC' },
    });
    return { negocio_id: negocioId, servicios };
  }
}
