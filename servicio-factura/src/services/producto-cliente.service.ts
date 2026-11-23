import { Injectable, NotFoundException, ServiceUnavailableException } from "@nestjs/common";

import { Producto } from "../models/producto.model.js";

@Injectable()
export class ProductoClienteServicio {
    private readonly url = (process.env["PRODUCTOS_URL"] ?? "http://localhost:3002/api/productos").replace(/\/+$/, "");

    async consultar(codigo: number): Promise<Producto> {
        let respuesta: Response;
        try {
            respuesta = await fetch(this.url + "/" + codigo);
        } catch {
            throw new ServiceUnavailableException("Servicio de productos no disponible");
        }
        if (respuesta.status === 404) {
            throw new NotFoundException(`Producto ${codigo} no encontrado`);
        }
        if (!respuesta.ok) {
            throw new ServiceUnavailableException("Error al consultar el servicio de productos");
        }
        return (await respuesta.json()) as Producto;
    }
}
