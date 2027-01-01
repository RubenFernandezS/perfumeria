import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { Demo } from 'src/app/model/demo';
import { Sesion } from 'src/app/model/sesion';
import { CarritoComprasService } from 'src/app/services/carrito-compras.service';
import { ClienteService } from 'src/app/services/cliente.service';
import { DemoService } from 'src/app/services/demo.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class HeaderComponent {
  @Input() enGestion = false;

  public client: Sesion;
  public demo: Demo | null = null;
  // Hasta saber si hay sesión no se ofrece entrar, para que el enlace no aparezca y se quite enseguida
  public sesionLista = false;

  constructor(
    public carrito: CarritoComprasService,
    private clientService: ClienteService,
    private router: Router,
    demoService: DemoService,
  ) {
    clientService.client.subscribe((sesion) => (this.client = sesion));
    clientService.sesionLista.then(() => (this.sesionLista = true));
    demoService.demo.subscribe((demo) => (this.demo = demo));
  }

  logout() {
    this.clientService.logout();
    this.router.navigate(['/home']);
  }
}
