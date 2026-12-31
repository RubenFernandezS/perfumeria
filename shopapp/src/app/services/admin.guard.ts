import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ClienteService } from './cliente.service';

/** Solo oculta la pantalla; los permisos de verdad los revisa la API. */
export const adminGuard: CanActivateFn = async () => {
  const clientes = inject(ClienteService);
  const router = inject(Router);
  await clientes.sesionLista;
  return clientes.esAdmin || router.createUrlTree(['/login']);
};
