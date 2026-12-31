import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, firstValueFrom, of, tap } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Cliente } from '../model/cliente';
import { Sesion } from '../model/sesion';
import { Auth } from '../model/auth';
import { environment } from 'src/environments/environment';
import { ResponseClientBackend } from '../model/responseClientBackend';

@Injectable({
  providedIn: 'root',
})
export class ClienteService {
  private url: string = environment.baseUrl;
  private clientSubject = new BehaviorSubject<Sesion>(null);

  public client: Observable<Sesion> = this.clientSubject.asObservable();

  /** Termina cuando ya se sabe si hay una sesión abierta. */
  public readonly sesionLista: Promise<Sesion>;

  constructor(private http: HttpClient) {
    // Versiones anteriores guardaban aquí el cliente con su contraseña
    localStorage.removeItem('client');

    this.sesionLista = firstValueFrom(
      this.http.get<Sesion>(`${this.url}/Cliente/sesion`).pipe(
        catchError(() => of<Sesion>(null)),
        tap((sesion) => this.clientSubject.next(sesion)),
      ),
    );
  }

  public get obtenerCliente(): Sesion {
    return this.clientSubject.value;
  }

  public get esAdmin(): boolean {
    return this.obtenerCliente?.rol === 'admin';
  }

  getAllClient(): Observable<Cliente[]> {
    return this.http.get<Cliente[]>(`${this.url}/Cliente`);
  }

  /** Registra al cliente y deja la sesión abierta. */
  createCliente(client: Cliente): Observable<Sesion> {
    return this.http
      .post<Sesion>(`${this.url}/Cliente`, client)
      .pipe(tap((sesion) => this.clientSubject.next(sesion)));
  }

  updateClient(client: ResponseClientBackend): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.url}/Cliente`, client);
  }

  deleteClient(id: number): Observable<{ mensaje: string }> {
    return this.http.delete<{ mensaje: string }>(`${this.url}/Cliente/${id}`);
  }

  login(data: Auth): Observable<Sesion> {
    return this.http
      .post<Sesion>(`${this.url}/Cliente/login`, data)
      .pipe(tap((sesion) => this.clientSubject.next(sesion)));
  }

  /** Para cuando el servidor ya no reconoce la sesión y no hay nada que cerrar allá. */
  olvidarSesion() {
    this.clientSubject.next(null);
  }

  logout() {
    this.olvidarSesion();
    this.http.post(`${this.url}/Cliente/logout`, {}).subscribe({ error: () => {} });
  }
}
