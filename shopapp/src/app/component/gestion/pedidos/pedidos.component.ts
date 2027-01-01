import { Component, ChangeDetectionStrategy } from '@angular/core';
import { Pedido } from 'src/app/model/pedido';
import { Perfume } from 'src/app/model/perfume';
import { PedidoService } from 'src/app/services/pedido.service';
import { fechaCorta, soloFecha } from 'src/app/shared/fecha';
import { GestionDatosService } from '../gestion-datos.service';

@Component({
  selector: 'app-pedidos',
  templateUrl: './pedidos.component.html',
  styleUrls: ['./pedidos.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class PedidosComponent {
  public readonly opciones = [
    { texto: 'Por enviar', estado: 'Pendiente' },
    { texto: 'Enviados', estado: 'Enviado' },
    { texto: 'Cancelados', estado: 'Cancelado' },
    { texto: 'Todos', estado: '' },
  ];
  /** Cuadros que caben en una fila; el resto se dice con un número. */
  public readonly maximo = 6;
  public filtro = 'Pendiente';
  public guardando = false;

  constructor(public datos: GestionDatosService, private pedidoService: PedidoService) {}

  get visibles(): Pedido[] {
    return this.datos.pedidos?.filter((p) => !this.filtro || p.estado === this.filtro) ?? [];
  }

  get titulo(): string {
    if (!this.datos.pedidos) return 'Cargando los pedidos…';
    const n = this.visibles.length;
    const pedidos = n === 1 ? 'pedido' : 'pedidos';
    if (this.filtro === 'Pendiente') return n ? `${n} ${pedidos} por enviar` : 'No hay pedidos por enviar';
    return this.filtro ? `${n} ${pedidos} ${this.filtro.toLowerCase()}${n === 1 ? '' : 's'}` : `${n} ${pedidos}`;
  }

  cuantos(estado: string): number {
    return this.datos.pedidos.filter((p) => !estado || p.estado === estado).length;
  }

  elegir(estado: string) {
    this.filtro = estado;
    this.datos.aviso = null;
  }

  fecha = (pedido: Pedido) => fechaCorta(pedido.fecha);

  unidades(pedido: Pedido): number {
    return pedido.lstConceptos.reduce((suma, c) => suma + c.cantidad, 0);
  }

  frascos(pedido: Pedido): Perfume[] {
    const todos: Perfume[] = [];
    for (const concepto of pedido.lstConceptos) {
      for (let i = 0; i < concepto.cantidad && todos.length < this.maximo; i++) todos.push(this.datos.perfume(concepto.idPerfume));
    }
    return todos;
  }

  contenido(pedido: Pedido): string {
    return pedido.lstConceptos
      .map((c) => `${c.cantidad} de ${this.datos.perfume(c.idPerfume)?.nombre ?? 'perfume ' + c.idPerfume}`)
      .join(', ');
  }

  enviar(pedido: Pedido) {
    this.cambiarEstado(pedido, 'Enviado', () => {
      this.datos.aviso = {
        texto: `El pedido ${pedido.idFactura} quedó como enviado.`,
        deshacer: () => this.cambiarEstado(pedido, 'Pendiente', () => (this.datos.aviso = null)),
      };
    });
  }

  private cambiarEstado(pedido: Pedido, estado: string, alTerminar: () => void) {
    this.guardando = true;
    const fecha = soloFecha(pedido.fecha);
    this.pedidoService.updatePedidos({ idFactura: pedido.idFactura, fecha, estado }).subscribe({
      next: () => {
        this.guardando = false;
        pedido.estado = estado;
        alTerminar();
      },
      error: (error) => {
        this.guardando = false;
        this.datos.error(error);
        // El cliente pudo cancelarlo mientras tanto: se muestra como está ahora
        this.datos.cargarPedidos();
      },
    });
  }
}
