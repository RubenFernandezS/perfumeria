import { Injectable } from '@angular/core';
import { Perfume } from '../model/perfume';
import { Concepto } from '../model/concepto';

@Injectable({
  providedIn: 'root'
})
export class CarritoComprasService {

  /** Unidades de cada perfume que hay en el carrito. */
  public cantidades: { [idPerfume: number]: number } = this.contar();

  public get unidades(): number {
    return Object.values(this.cantidades).reduce((suma, cantidad) => suma + cantidad, 0);
  }

  /** Deja esa cantidad del perfume, estuviera o no en el carrito. */
  public poner(perfume: Perfume, cantidad: number) {
    const { perfumes, conceptos } = this.leerCarrito();
    const concepto: Concepto = {
      idConcepto: 1,
      idFactura: 1,
      cantidad,
      precioUnitario: perfume.precioVenta,
      subtotal: perfume.precioVenta * cantidad,
      idPerfume: perfume.id,
      estado: 'Activo',
    };
    const i = conceptos.findIndex((c) => c.idPerfume === perfume.id);
    const lugar = i < 0 ? conceptos.length : i;
    perfumes[lugar] = perfume;
    conceptos[lugar] = concepto;
    this.insertarPerfumes(perfumes);
    this.insertarConceptos(conceptos);
  }

  private contar(): { [idPerfume: number]: number } {
    return Object.fromEntries(this.leerCarrito().conceptos.map((c) => [c.idPerfume, c.cantidad]));
  }

  /**
   * Devuelve las dos listas emparejadas: mismo índice, mismo perfume.
   * Lo guardado por versiones anteriores puede venir incompleto.
   */
  public leerCarrito(): { perfumes: Perfume[]; conceptos: Concepto[] } {
    const guardados = this.leerLista<Perfume>('perfumes');
    const perfumes: Perfume[] = [];
    const conceptos: Concepto[] = [];

    this.leerLista<Concepto>('conceptos').forEach((concepto) => {
      const perfume = guardados.find((p) => p?.id === concepto?.idPerfume);
      if (!perfume?.id || perfumes.some((p) => p.id === perfume.id)) return;

      const cantidad = Math.max(1, Math.floor(Number(concepto.cantidad)) || 1);
      const precio = Number(perfume.precioVenta) || 0;
      perfumes.push({ ...perfume, precioVenta: precio });
      conceptos.push({ ...concepto, cantidad, precioUnitario: precio, subtotal: precio * cantidad });
    });

    return { perfumes, conceptos };
  }

  private leerLista<T>(clave: string): T[] {
    try {
      const lista = JSON.parse(localStorage.getItem(clave));
      return Array.isArray(lista) ? lista : [];
    } catch {
      return [];
    }
  }

  public insertarConceptos( conceptos: Concepto[] ){
    localStorage.setItem('conceptos', JSON.stringify(conceptos));
    this.cantidades = Object.fromEntries(conceptos.map((c) => [c.idPerfume, c.cantidad]));
  }

  public insertarPerfumes( perfumes: Perfume[] ){
    localStorage.setItem('perfumes',JSON.stringify(perfumes));
  }  

  public deletePerfumes(){
    localStorage.removeItem('perfumes');
  }

  public deleteConceptos(){
    localStorage.removeItem('conceptos');
    this.cantidades = {};
  }
}
