import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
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
  public cancelando = false;

  constructor(private pedidoService: PedidoService, private snackBar: MatSnackBar) {}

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

  /** El foco pasa al estado: el botón que se usó desaparece. */
  cancelar(pedido: Pedido, estado: HTMLElement) {
    this.cancelando = true;
    this.pedidoService.cancelar(pedido.idFactura).subscribe({
      next: () => {
        this.cancelando = false;
        pedido.estado = 'Cancelado';
        estado.focus();
      },
      error: (error) => {
        this.cancelando = false;
        this.snackBar.open(mensajeError(error), '', { duration: 6000 });
        // Pudo enviarse mientras tanto: se muestra como está ahora
        this.cargar();
      },
    });
  }

  fecha = (pedido: Pedido) => fechaCorta(pedido.fecha);

  /** En colones enteros, como en el carrito. */
  iva = (pedido: Pedido) => Math.round(pedido.ivaIncluido);

  estado = (pedido: Pedido) => (pedido.estado === 'Pendiente' ? 'Por enviar' : pedido.estado);
}
