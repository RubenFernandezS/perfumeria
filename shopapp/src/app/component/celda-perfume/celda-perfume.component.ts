import { Component, HostBinding, Input, ChangeDetectionStrategy } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Perfume } from 'src/app/model/perfume';
import { CarritoComprasService } from 'src/app/services/carrito-compras.service';

/** Un perfume sobre su color, para el catálogo y los parecidos. */
@Component({
  selector: 'app-celda-perfume',
  templateUrl: './celda-perfume.component.html',
  styleUrls: ['./celda-perfume.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class CeldaPerfumeComponent {
  @Input() perfume: Perfume;

  constructor(public carrito: CarritoComprasService, private snackBar: MatSnackBar) {}

  @HostBinding('style.background')
  get fondo() {
    return this.perfume.color || null;
  }

  agregar() {
    if (this.carrito.cantidades[this.perfume.id]) {
      this.snackBar.open('Este perfume ya está en el carrito', '', { duration: 4500 });
    } else {
      this.carrito.poner(this.perfume, 1);
    }
  }
}
