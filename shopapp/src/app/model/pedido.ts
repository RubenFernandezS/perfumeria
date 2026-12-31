import { Concepto } from "./concepto";

export interface Pedido {
    idFactura: number;
    idCliente: number;
    fecha: Date;
    total: number;
    ivaIncluido: number;
    estado: string;
    lstConceptos: Concepto[];
}