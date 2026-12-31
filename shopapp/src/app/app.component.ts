import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { InactivityService } from './services/inactivity.service';
import { ClienteService } from './services/cliente.service';
import { CarritoComprasService } from './services/carrito-compras.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  title = 'shop-app';

  constructor(
    private inactivityService: InactivityService,
    private clientService: ClienteService,
    private carritoService: CarritoComprasService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Establecer el tiempo de inactividad en milisegundos (5 minutos en este caso)
    const inactivityTimeout = 1 * 60 * 5000;

    // Iniciar el temporizador de inactividad
    this.inactivityService.startInactivityTimer(inactivityTimeout);

    this.inactivityService.inactivityTimerReset.subscribe(() => {
      if (this.clientService.obtenerCliente == null) return;
      this.clientService.logout();
      this.carritoService.deleteConceptos();
      this.carritoService.deletePerfumes();
      this.router.navigate(['/home']);
    });
  }

  // Método para reiniciar el temporizador cuando se detecta interacción del usuario
  onUserInteraction(): void {
    const inactivityTimeout = 1 * 60 * 5000;
    this.inactivityService.resetInactivityTimer(inactivityTimeout);
  }
}
