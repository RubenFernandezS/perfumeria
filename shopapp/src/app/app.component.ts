import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationStart, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { InactivityService } from './services/inactivity.service';
import { ClienteService } from './services/cliente.service';
import { DemoService } from './services/demo.service';

const LIMITE_INACTIVIDAD = 15 * 60 * 1000;

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'shop-app';
  public avisoInactividad = false;

  private suscripciones = new Subscription();

  constructor(
    private inactivityService: InactivityService,
    private clientService: ClienteService,
    private router: Router,
    private demoService: DemoService
  ) {}

  ngOnInit(): void {
    // Se pregunta al cargar la página, para que la entrada ya lo sepa al abrirse
    this.demoService.demo.subscribe();
    // Solo se vigila mientras haya una sesión abierta
    this.suscripciones.add(
      this.clientService.client.subscribe((sesion) => {
        if (sesion) {
          this.avisoInactividad = false;
          this.inactivityService.iniciar(LIMITE_INACTIVIDAD);
        } else {
          this.inactivityService.detener();
        }
      })
    );
    this.suscripciones.add(this.inactivityService.inactivo.subscribe(() => this.cerrarPorInactividad()));
    this.suscripciones.add(
      this.router.events
        .pipe(filter((evento) => evento instanceof NavigationStart))
        .subscribe(() => this.cerrarModales())
    );
  }

  ngOnDestroy(): void {
    this.suscripciones.unsubscribe();
    this.inactivityService.detener();
  }

  // El carrito se conserva: no depende de la sesión
  private cerrarPorInactividad(): void {
    const enGestion = this.router.url.startsWith('/gestion');
    this.clientService.logout();
    if (enGestion) this.router.navigate(['/login']);
    // No es un snackbar: cualquier otro mensaje lo reemplazaría
    this.avisoInactividad = true;
  }

  // El fondo del modal vive en <body>: al cambiar de pantalla quedaría bloqueando la página
  private cerrarModales(): void {
    const { bootstrap } = window as any; // script global, ver angular.json
    document
      .querySelectorAll('.modal.show')
      .forEach((modal) => bootstrap?.Modal.getInstance(modal)?.hide());
  }
}
