import { Test, TestingModule } from '@nestjs/testing';
import { FacturaService } from './factura.service.js';
import { ProductoClienteServicio } from '../../services/producto-cliente.service.js';
import { ClienteClienteServicio } from '../../services/cliente-cliente.service.js';

describe('FacturaService', () => {
  let service: FacturaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [FacturaService, ProductoClienteServicio, ClienteClienteServicio],
    }).compile();

    service = module.get<FacturaService>(FacturaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
