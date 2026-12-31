import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { environment } from 'src/environments/environment';

/** Envía la cookie de sesión, solo a nuestra API. */
export const apiInterceptor: HttpInterceptorFn = (req, next) =>
  next(req.url.startsWith(environment.baseUrl) ? req.clone({ withCredentials: true }) : req);

/** Texto para mostrar al usuario según la respuesta de la API. */
export function mensajeError(error: HttpErrorResponse): string {
  if (error.error?.mensaje) return error.error.mensaje;
  if (error.status === 401) return 'Su sesión terminó. Inicie sesión de nuevo.';
  if (error.status === 403) return 'No tiene permiso para hacer esto.';
  if (error.status === 400) return 'Revise los datos del formulario.';
  if (error.status === 429) return 'Demasiadas peticiones. Espere un momento.';
  return 'El servicio no está disponible. Intente más tarde.';
}
