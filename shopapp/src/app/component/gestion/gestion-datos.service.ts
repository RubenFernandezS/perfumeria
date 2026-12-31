import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import { Cliente } from 'src/app/model/cliente';
import { Pedido } from 'src/app/model/pedido';
import { Perfume } from 'src/app/model/perfume';
import { mensajeError } from 'src/app/services/api.interceptor';
import { ClienteService } from 'src/app/services/cliente.service';
import { PedidoService } from 'src/app/services/pedido.service';
import { PerfumeService } from 'src/app/services/perfume.service';

export interface Aviso {
  texto: string;
  deshacer?: () => void;
}

/** Listas que comparten las pantallas de la gestión. Vive solo mientras se está en ella. */
@Injectable()
export class GestionDatosService {
  // Sin valor mientras no llegan
  public pedidos?: Pedido[];
  public perfumes?: Perfume[];
  public clientes?: Cliente[];
  /** Resultado de la última acción; se muestra bajo el título de la lista. */
  public aviso: Aviso | null = null;

  constructor(
    private pedidoService: PedidoService,
    private perfumeService: PerfumeService,
    private clienteService: ClienteService,
    private snackBar: MatSnackBar,
  ) {}

  cargarPedidos() {
    this.pedir(this.pedidoService.getAllPedidos(), (pedidos) => (this.pedidos = pedidos));
  }

  cargarPerfumes() {
    this.pedir(this.perfumeService.getPerfumesAdmin(), (perfumes) => (this.perfumes = perfumes));
  }

  cargarClientes() {
    this.pedir(this.clienteService.getAllClient(), (clientes) => (this.clientes = clientes));
  }

  get porEnviar(): number {
    return this.pedidos?.filter((p) => p.estado === 'Pendiente').length;
  }

  get enVenta(): number {
    return this.perfumes?.filter((p) => p.estado === 'Activo').length;
  }

  perfume(id: number): Perfume | undefined {
    return this.perfumes?.find((p) => p.id === id);
  }

  error(error: any) {
    this.snackBar.open(mensajeError(error), '', { duration: 6000 });
  }

  private pedir<T>(peticion: Observable<T>, recibir: (datos: T) => void) {
    peticion.subscribe({ next: recibir, error: (error) => this.error(error) });
  }
}
