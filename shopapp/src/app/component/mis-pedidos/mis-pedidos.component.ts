import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Pedido } from 'src/app/model/pedido';
import { mensajeError } from 'src/app/services/api.interceptor';
import { PedidoService } from 'src/app/services/pedido.service';
import { fechaCorta } from 'src/app/shared/fecha';

@Component({
  selector: 'app-mis-pedidos',
  templateUrl: './mis-pedidos.component.html',
  styleUrls: ['./mis-pedidos.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class MisPedidosComponent implements OnInit {
  // Sin valor mientras no llegan
  public pedidos?: Pedido[];
  public error = '';

  constructor(private pedidoService: PedidoService) {}

  ngOnInit() {
    this.cargar();
  }

  cargar() {
    this.error = '';
    this.pedidoService.getMisPedidos().subscribe({
      next: (pedidos) => (this.pedidos = pedidos),
      error: (error) => (this.error = mensajeError(error)),
    });
  }

  fecha = (pedido: Pedido) => fechaCorta(pedido.fecha);

  /** En colones enteros, como en el carrito. */
  iva = (pedido: Pedido) => Math.round(pedido.ivaIncluido);

  estado = (pedido: Pedido) => (pedido.estado === 'Pendiente' ? 'Por enviar' : pedido.estado);
}
