import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ClienteService } from './cliente.service';

/** Para las páginas de quien tiene cuenta: después de entrar se vuelve a ellas. */
export const sesionGuard: CanActivateFn = async () => {
  const clientes = inject(ClienteService);
  const router = inject(Router);
  await clientes.sesionLista;
  return clientes.obtenerCliente != null || router.createUrlTree(['/login'], { queryParams: { volver: 'mis-pedidos' } });
};
