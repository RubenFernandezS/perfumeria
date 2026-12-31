import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injector, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { EMPTY, catchError, throwError } from 'rxjs';
import { environment } from 'src/environments/environment';
import { ClienteService } from './cliente.service';

const SESION_VENCIDA = 'Su sesión terminó. Inicie sesión de nuevo.';

/** Envía la cookie de sesión, solo a nuestra API, y atiende la sesión vencida. */
export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.baseUrl)) return next(req);

  // ClienteService pide la sesión desde su constructor: inyectarlo ya sería circular
  const injector = inject(Injector);
  // En estas rutas un 401 no significa que la sesión venció
  const sinSesion = /\/Cliente\/(login|sesion)$/.test(req.url);

  return next(req.clone({ withCredentials: true })).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || sinSesion) return throwError(() => error);
      cerrarSesionVencida(injector);
      // El componente no recibe el error, así no repite el aviso
      return EMPTY;
    }),
  );
};

function cerrarSesionVencida(injector: Injector) {
  const clientes = injector.get(ClienteService);
  // Varias peticiones pueden fallar a la vez: solo la primera encuentra la sesión abierta
  if (clientes.obtenerCliente == null) return;
  clientes.olvidarSesion();
  injector.get(Router).navigate(['/login']);
  injector.get(MatSnackBar).open(SESION_VENCIDA, 'Cerrar', { duration: 8000 });
}

/** Texto para mostrar al usuario según la respuesta de la API. */
export function mensajeError(error: HttpErrorResponse): string {
  if (error.error?.mensaje) return error.error.mensaje;
  if (error.status === 401) return SESION_VENCIDA;
  if (error.status === 403) return 'No tiene permiso para hacer esto.';
  if (error.status === 400) return 'Revise los datos del formulario.';
  if (error.status === 429) return 'Demasiadas peticiones. Espere un momento.';
  return 'El servicio no está disponible. Intente más tarde.';
}
