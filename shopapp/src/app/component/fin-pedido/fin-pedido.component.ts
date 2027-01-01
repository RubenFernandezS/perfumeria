import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { Pedido } from 'src/app/model/pedido';

import { DemoService } from 'src/app/services/demo.service';

@Component({
  selector: 'app-fin-pedido',
  templateUrl: './fin-pedido.component.html',
  styleUrls: ['./fin-pedido.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class FinPedidoComponent implements OnInit {

  public pedido: Pedido = null;
  /** En colones enteros; el subtotal se saca restando, para que sumen el total. */
  public iva = 0;
  public nombres: { [id: number]: string } = {};

  constructor(private router: Router, public demoService: DemoService){}

  ngOnInit(): void {
    // El state queda en el historial del navegador, así que sobrevive a una recarga
    const { pedido, nombres } = history.state ?? {};
    if (!pedido?.lstConceptos) {
      this.router.navigate(['/home'], { replaceUrl: true });
      return;
    }
    this.pedido = pedido;
    this.nombres = nombres ?? {};
    this.iva = Math.round(pedido.ivaIncluido);
  }

}
