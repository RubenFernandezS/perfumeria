import { Component, ChangeDetectionStrategy } from '@angular/core';
import { GestionDatosService } from './gestion-datos.service';

/** El resultado de la última acción o, si no hay, el texto que se le ponga dentro. */
@Component({
  selector: 'app-aviso-gestion',
  template: `<p role="status">
      @if (datos.aviso; as aviso) {
        <strong>{{ aviso.texto }}</strong>
        @if (aviso.deshacer) {
          <button type="button" class="enlace" (click)="aviso.deshacer()">Deshacer</button>
        }
      } @else {
        <ng-content></ng-content>
      }
    </p>`,
  styles: ['p { display: flex; flex-wrap: wrap; align-items: center; gap: 0 16px; min-height: 44px; margin-top: 10px; font-size: 20px }'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class AvisoGestionComponent {
  constructor(public datos: GestionDatosService) {}
}
