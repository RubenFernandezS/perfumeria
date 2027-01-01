import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Perfume } from 'src/app/model/perfume';
import { EXISTENCIAS_BAJAS, GENEROS, contenido } from 'src/app/shared/perfumes';
import { GestionDatosService } from '../gestion-datos.service';

@Component({
  selector: 'app-perfumes',
  templateUrl: './perfumes.component.html',
  styleUrls: ['./perfumes.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class PerfumesComponent {
  public readonly generos = GENEROS;
  public readonly bajas = EXISTENCIAS_BAJAS;
  public readonly contenido = contenido;

  constructor(public datos: GestionDatosService) {}

  get enOrden(): Perfume[] {
    return [...this.datos.perfumes].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }
}
