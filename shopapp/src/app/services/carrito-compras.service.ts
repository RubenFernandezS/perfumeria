import { Injectable } from '@angular/core';
import { Perfume } from '../model/perfume';
import { BehaviorSubject, Observable } from 'rxjs';
import { Concepto } from '../model/concepto';

@Injectable({
  providedIn: 'root'
})
export class CarritoComprasService {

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
  }

  public insertarPerfumes( perfumes: Perfume[] ){
    localStorage.setItem('perfumes',JSON.stringify(perfumes));
  }  

  public deletePerfumes(){
    localStorage.removeItem('perfumes');
  }

  public deleteConceptos(){
    localStorage.removeItem('conceptos');
  }
}
