import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { db } from '../../prisma/db.js';
import { Factura, FacturaInput } from '../../models/factura.model.js';
import { DetalleFactura, DetalleFacturaInput } from '../../models/detalle-factura.model.js';
import { ProductoClienteServicio } from '../../services/producto-cliente.service.js';
import { ClienteClienteServicio } from '../../services/cliente-cliente.service.js';



@Injectable()
export class FacturaService {
    constructor(
        private readonly productoCliente: ProductoClienteServicio,
        private readonly clienteCliente: ClienteClienteServicio,
    ) { }

    async crear(data: FacturaInput) {
        const existe = await db.orm.Factura.where({ codigo: data.codigo }).first();
        if (existe) {
            throw new ConflictException('Codigo ya existente');
        }
        // Lanza 404 si el cliente no existe
        await this.clienteCliente.consultar(data.cod_cliente);
        const detalles = await Promise.all(data.detalles_factura.map((d) => this.calcularDetalle(d)));
        return db.orm.Factura.create({ ...data, fecha: new Date(data.fecha), detalles_factura: detalles });
    }

    async listar() {
        return db.orm.Factura.all().toArray();
    }

    async consultar(codigo: string) {
        const factura = await db.orm.Factura.where({ codigo }).first();
        if (!factura) {
            throw new NotFoundException('Factura no encontrada');
        }
        return factura;
    }

    async actualizar(codigo: string, data: Partial<Factura>) {
        const { codigo: _codigo, ...resto } = data;
        const cambios: Record<string, unknown> = { ...resto };
        if (data.fecha) {
            cambios.fecha = new Date(data.fecha);
        }
        if (data.cod_cliente !== undefined) {
            await this.clienteCliente.consultar(data.cod_cliente);
        }
        const factura = await db.orm.Factura.where({ codigo: codigo }).update(cambios);
        if (!factura) {
            throw new NotFoundException('Factura no encontrada');
        }
        return factura;
    }

    async eliminar(codigo: string) {
        await this.consultar(codigo);
        await db.orm.Factura.where({ codigo }).delete();
    }

    // ===== Detalle factura =====

    // Calcula el subtotal del detalle: cantidad * precio del producto
    private async calcularDetalle(data: DetalleFacturaInput): Promise<DetalleFactura> {
        const producto = await this.productoCliente.consultar(data.cod_producto);
        const subtotal = data.cantidad * producto.precio;
        return { ...data, subtotal: subtotal };
    }

    // POST /factura/:codigo/detalles
    async agregarDetalle(codigo: string, data: DetalleFacturaInput) {
        const factura = await this.consultar(codigo);
        const detalles = [...factura.detalles_factura]; // copia editable

        const posicion = detalles.findIndex((d) => d.codigo === data.codigo);
        if (posicion !== -1) {
            throw new ConflictException('Codigo de detalle ya existente');
        }

        const nuevo = await this.calcularDetalle(data);
        detalles.push(nuevo);

        return db.orm.Factura.where({ codigo }).update({ detalles_factura: detalles });
    }

    // PATCH 
    async actualizarDetalle(codigo: string, codDetalle: number, data: Partial<DetalleFacturaInput>) {
        const factura = await this.consultar(codigo);
        const detalles = [...factura.detalles_factura]; // copia editable

        const posicion = detalles.findIndex((d) => d.codigo === codDetalle);
        if (posicion === -1) {
            throw new NotFoundException('Detalle no encontrado');
        }

        const actual = detalles[posicion];
        const actualizado = await this.calcularDetalle({
            codigo: actual.codigo,
            cod_producto: data.cod_producto ?? actual.cod_producto,
            cantidad: data.cantidad ?? actual.cantidad,
        });
        detalles[posicion] = actualizado;

        return db.orm.Factura.where({ codigo }).update({ detalles_factura: detalles });
    }

    // DELETE /factura/:codigo/detalles/:codDetalle
    async eliminarDetalle(codigo: string, codDetalle: number) {
        const factura = await this.consultar(codigo);
        const detalles = [...factura.detalles_factura]; // copia editable

        const posicion = detalles.findIndex((d) => d.codigo === codDetalle);
        if (posicion === -1) {
            throw new NotFoundException('Detalle no encontrado');
        }

        detalles.splice(posicion, 1);

        return db.orm.Factura.where({ codigo }).update({ detalles_factura: detalles });
    }
}
