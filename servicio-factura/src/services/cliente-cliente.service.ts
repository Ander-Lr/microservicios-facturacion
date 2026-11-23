import { Injectable, NotFoundException, ServiceUnavailableException } from "@nestjs/common";

import { Cliente } from "../models/cliente.model.js";

@Injectable()
export class ClienteClienteServicio {
    private readonly url = (process.env["CLIENTES_URL"] ?? "http://localhost:3001/api/clientes").replace(/\/+$/, "");

    async consultar(codigo: number): Promise<Cliente> {
        let respuesta: Response;
        try {
            respuesta = await fetch(this.url + "/" + codigo);
        } catch {
            throw new ServiceUnavailableException("Servicio de clientes no disponible");
        }
        // servicio-cliente responde 400 cuando el cliente no existe
        if (respuesta.status === 404 || respuesta.status === 400) {
            throw new NotFoundException(`Cliente ${codigo} no encontrado`);
        }
        if (!respuesta.ok) {
            throw new ServiceUnavailableException("Error al consultar el servicio de clientes");
        }
        return (await respuesta.json()) as Cliente;
    }
}
