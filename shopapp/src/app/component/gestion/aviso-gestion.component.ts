import { Component } from '@angular/core';
import { GestionDatosService } from './gestion-datos.service';

/** El resultado de la última acción o, si no hay, el texto que se le ponga dentro. */
@Component({
  selector: 'app-aviso-gestion',
  template: `<p role="status">
    <ng-container *ngIf="datos.aviso as aviso; else normal">
      <strong>{{ aviso.texto }}</strong>
      <button type="button" class="enlace" *ngIf="aviso.deshacer" (click)="aviso.deshacer()">Deshacer</button>
    </ng-container>
    <ng-template #normal><ng-content></ng-content></ng-template>
  </p>`,
  styles: ['p { display: flex; flex-wrap: wrap; align-items: center; gap: 0 16px; min-height: 44px; margin-top: 10px; font-size: 20px }'],
})
export class AvisoGestionComponent {
  constructor(public datos: GestionDatosService) {}
}
