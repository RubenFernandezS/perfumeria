export interface Perfume {
  id: number;
  nombre: string;
  marca: string;
  precioVenta: number;
  precioCompra: number;
  presentacion: string;
  descripcion: string;
  iva: number;
  genero: string;
  stock: number;
  estado: string;
  rutaImagen: string;
  familia?: string;
  /** Fondo sobre el que se muestra, como "#9cd2de". */
  color?: string;
  notasSalida?: string;
  notasFondo?: string;
}
