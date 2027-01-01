import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { GestionDatosService } from './gestion-datos.service';

@Component({
  selector: 'app-gestion',
  templateUrl: './gestion.component.html',
  styleUrls: ['./gestion.component.css'],
    providers: [GestionDatosService],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class GestionComponent implements OnInit, OnDestroy {
  private navegacion: Subscription;

  constructor(public datos: GestionDatosService, private router: Router) {}

  ngOnInit() {
    this.datos.cargarPedidos();
    this.datos.cargarPerfumes();
    this.datos.cargarClientes();
    // El aviso es de la pantalla en que se hizo la acción
    this.navegacion = this.router.events
      .pipe(filter((evento) => evento instanceof NavigationStart))
      .subscribe(() => (this.datos.aviso = null));
  }

  ngOnDestroy() {
    this.navegacion.unsubscribe();
  }
}
