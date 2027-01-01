import { Pipe, PipeTransform } from '@angular/core';

/** "₡45 000", con espacio duro para que no se parta. Los céntimos solo aparecen si los hay. */
export function precio(monto: number): string {
  const [entero, decimales] = Number(monto || 0).toFixed(2).split('.');
  return '₡' + entero.replace(/\B(?=(\d{3})+$)/g, '\u00a0') + (decimales === '00' ? '' : ',' + decimales);
}

@Pipe({
  name: 'precio',
  standalone: false,
})
export class PrecioPipe implements PipeTransform {
  transform = precio;
}
