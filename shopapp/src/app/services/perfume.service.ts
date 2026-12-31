import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, concat, of, tap } from 'rxjs';
import { Perfume } from '../model/perfume';
import { Respuesta } from '../model/respuesta';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class PerfumeService {
  private url: string = environment.baseUrl;

  constructor(private _http: HttpClient) {}

  private ultimo: Perfume[] = null;

  /** Catálogo público: solo activos y sin precio de compra. */
  getPerfume(): Observable<Perfume[]> {
    return this._http.get<Perfume[]>(`${this.url}/Perfume`).pipe(tap((perfumes) => (this.ultimo = perfumes)));
  }

  /** Primero lo último recibido, para pintar de inmediato al volver a una página; después lo vigente. */
  getCatalogo(): Observable<Perfume[]> {
    return this.ultimo ? concat(of(this.ultimo), this.getPerfume()) : this.getPerfume();
  }

  /** Todos los perfumes, para administración. */
  getPerfumesAdmin(): Observable<Perfume[]> {
    return this._http.get<Perfume[]>(`${this.url}/Perfume/admin`);
  }

  createPerfume(respuesta: Respuesta): Observable<{ mensaje: string }> {
    return this._http.post<{ mensaje: string }>(`${this.url}/Perfume`, respuesta);
  }

  updatePerfume(respuesta: Respuesta): Observable<{ mensaje: string }> {
    return this._http.put<{ mensaje: string }>(`${this.url}/Perfume`, respuesta);
  }

  deletePerfume(id: number): Observable<{ mensaje: string }> {
    return this._http.delete<{ mensaje: string }>(`${this.url}/Perfume/${id}`);
  }
}
