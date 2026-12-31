export interface Concepto {
    idConcepto: number;
    idFactura: number;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
    idPerfume: number;
    estado: string;
    // Solo vienen en los pedidos que devuelve el servidor
    iva?: number;
    ivaIncluido?: number;
}