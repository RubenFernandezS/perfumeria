import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, shareReplay, timeout } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Demo } from '../model/demo';

@Injectable({
  providedIn: 'root',
})
export class DemoService {
  private url: string = environment.baseUrl;

  /**
   * Datos de la demostración, o null si la API no está en ese modo o no responde.
   * No emite hasta saberlo y la consulta se hace una sola vez.
   */
  public readonly demo: Observable<Demo | null>;

  constructor(http: HttpClient) {
    this.demo = http.get<Demo>(`${this.url}/Demo`).pipe(
      // Sin límite, una petición colgada dejaría la entrada en blanco
      timeout(8000),
      map((demo) => (demo?.activo ? demo : null)),
      catchError(() => of<Demo>(null)),
      shareReplay(1),
    );
  }
}
