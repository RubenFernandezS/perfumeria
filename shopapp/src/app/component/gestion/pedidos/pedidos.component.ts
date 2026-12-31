import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { Pedido } from 'src/app/model/pedido';
import { mensajeError } from 'src/app/services/api.interceptor';
import { PedidoService } from 'src/app/services/pedido.service';

@Component({
  selector: 'app-pedidos',
  templateUrl: './pedidos.component.html',
  styleUrls: ['./pedidos.component.css'],
})
export class PedidosComponent implements OnInit {
  public loading: boolean = false;
  public lstPedidos: Pedido[] = [];
  public pedido?: Pedido = null;

  public pedidoForm;

  @ViewChild('btnClose') btnClose: ElementRef;

  constructor(
    private pedidoService: PedidoService,
    private snackBar: MatSnackBar,
    private formBuilder: FormBuilder,
    private router: Router,
  ) {}

  ngOnInit(): void {
    this.getPedidos();
    this.initFormBuilder();
  }

  initFormBuilder() {
    this.pedidoForm = this.formBuilder.group({
      fecha: [this.pedido?.fecha, [Validators.required]],
      total: [this.pedido?.total, [Validators.required]],
      estado: [this.pedido?.estado, [Validators.required]],
    });
  }

  getPedidos() {
    this.loading = true;
    this.pedidoService.getAllPedidos().subscribe({
      next: (pedidos) => {
        this.loading = false;
        this.lstPedidos = pedidos;
      },
      error: (error) => {
        this.loading = false;
        this.showMessage(mensajeError(error));
      },
    });
  }

  getPedido(pedido: Pedido) {
    this.pedidoService.setPedido(pedido);
    this.pedido = pedido;
    this.router.navigate(['gestion/detalle']);
  }

  deletePedido(idPedido: number) {
    if (!confirm(`¿Eliminar el pedido ${idPedido}? Si no se ha enviado, sus artículos vuelven a las existencias.`)) return;
    this.pedidoService.deletePedidos(idPedido).subscribe({
      next: () => {
        this.showMessage('Pedido Eliminado con Éxito');
        this.getPedidos();
      },
      error: (error) => this.showMessage(mensajeError(error)),
    });
  }

  private showMessage(message: string) {
    this.snackBar.open(message, '', {
      duration: 4500,
    });
  }
}
