import { Component, OnDestroy, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { InactivityService } from './services/inactivity.service';
import { ClienteService } from './services/cliente.service';
import { DemoService } from './services/demo.service';

const LIMITE_INACTIVIDAD = 15 * 60 * 1000;

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class AppComponent implements OnInit, OnDestroy {
  public avisoInactividad = false;
  public enGestion = false;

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
        .pipe(filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd))
        .subscribe((evento) => (this.enGestion = evento.urlAfterRedirects.startsWith('/gestion')))
    );
  }

  ngOnDestroy(): void {
    this.suscripciones.unsubscribe();
    this.inactivityService.detener();
  }

  // El carrito se conserva: no depende de la sesión
  private cerrarPorInactividad(): void {
    // Estas páginas muestran datos de la cuenta: no pueden quedar a la vista
    const privada = this.enGestion || this.router.url.startsWith('/mis-pedidos');
    this.clientService.logout();
    if (privada) this.router.navigate(['/login']);
    // No es un snackbar: cualquier otro mensaje lo reemplazaría
    this.avisoInactividad = true;
  }
}
