import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Pedido } from '../model/pedido';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Concepto } from '../model/concepto';

@Injectable({
  providedIn: 'root',
})
export class PedidoService {
  private url: string = environment.baseUrl;

  constructor(private http: HttpClient) {}

  /** Solo viajan perfume y cantidad: cliente, precios y total los pone el servidor. */
  AddFactura(conceptos: Concepto[]): Observable<Pedido> {
    const lstConceptos = conceptos.map(({ idPerfume, cantidad }) => ({ idPerfume, cantidad }));
    return this.http.post<Pedido>(`${this.url}/Pedido`, { lstConceptos });
  }

  /** Los de quien tiene la sesión. */
  getMisPedidos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.url}/Pedido/mios`);
  }

  /** Uno propio que no se haya enviado. */
  cancelar(id: number): Observable<void> {
    return this.http.put<void>(`${this.url}/Pedido/${id}/cancelar`, null);
  }

  //Obtiene todos los pedidos
  getAllPedidos(): Observable<Pedido[]> {
    return this.http.get<Pedido[]>(`${this.url}/Pedido`);
  }

  getPedidoEspecifico(id: number): Observable<Pedido> {
    return this.http.get<Pedido>(`${this.url}/Pedido/getPedido/${id}`);
  }

  /** La fecha viaja como "yyyy-MM-dd", sin hora ni zona. */
  updatePedidos(pedido: Pick<Pedido, 'idFactura' | 'estado'> & { fecha: string }): Observable<Pedido> {
    return this.http.put<Pedido>(`${this.url}/Pedido`, pedido);
  }

  deletePedidos(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/Pedido/${id}`);
  }

  updateConcepto(concepto: Concepto): Observable<void> {
    return this.http.put<void>(`${this.url}/Pedido/updateConcepto`, concepto);
  }

  deleteConcepto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/Pedido/deleteConcepto/${id}`);
  }
}
