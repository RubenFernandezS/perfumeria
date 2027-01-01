import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, concat, last } from 'rxjs';
import { Concepto } from 'src/app/model/concepto';
import { Pedido } from 'src/app/model/pedido';
import { PedidoService } from 'src/app/services/pedido.service';
import { soloFecha } from 'src/app/shared/fecha';
import { ivaIncluidoEnCentimos } from 'src/app/shared/iva';
import { GestionDatosService } from '../../gestion-datos.service';

/** Un artículo con los cambios que aún no se guardan. */
interface Linea {
  concepto: Concepto;
  cantidad: number;
  precio: number;
  quitado: boolean;
}

@Component({
  selector: 'app-detalle',
  templateUrl: './detalle.component.html',
  styleUrls: ['./detalle.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class DetalleComponent implements OnInit {
  public pedido: Pedido = null;
  public lineas: Linea[] = [];
  public estado = '';
  public fecha = '';
  public guardando = false;

  constructor(
    public datos: GestionDatosService,
    private pedidoService: PedidoService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit() {
    this.cargar(Number(this.route.snapshot.paramMap.get('id')));
  }

  private cargar(id: number) {
    this.pedidoService.getPedidoEspecifico(id).subscribe({
      next: (pedido) => {
        this.guardando = false;
        this.pedido = pedido;
        this.estado = pedido.estado;
        this.fecha = soloFecha(pedido.fecha);
        this.lineas = pedido.lstConceptos.map((concepto) => ({
          concepto,
          cantidad: concepto.cantidad,
          precio: concepto.precioUnitario,
          quitado: false,
        }));
      },
      error: (error) => {
        this.datos.error(error);
        this.router.navigate(['/gestion/pedidos']);
      },
    });
  }

  get pendiente(): boolean {
    return this.pedido.estado === 'Pendiente';
  }

  get cancelado(): boolean {
    return this.pedido.estado === 'Cancelado';
  }

  get quedan(): Linea[] {
    return this.lineas.filter((l) => !l.quitado);
  }

  get total(): number {
    return this.quedan.reduce((suma, l) => suma + Math.round(l.cantidad * l.precio * 100), 0) / 100;
  }

  /** En colones enteros; el subtotal se saca restando, para que siempre sumen el total. */
  get iva(): number {
    const centimos = this.quedan.reduce(
      (suma, l) => suma + ivaIncluidoEnCentimos(Math.round(l.cantidad * l.precio * 100), l.concepto.iva),
      0,
    );
    return Math.round(centimos / 100);
  }

  get valido(): boolean {
    return !!this.fecha && this.quedan.length > 0 && this.quedan.every((l) => l.precio !== null && l.precio >= 0 && l.precio < 1000000);
  }

  nombre(linea: Linea): string {
    return this.datos.perfume(linea.concepto.idPerfume)?.nombre ?? `Perfume ${linea.concepto.idPerfume}`;
  }

  guardar() {
    this.guardando = true;
    const { idFactura } = this.pedido;
    const cambios: Observable<unknown>[] = this.lineas
      .filter((l) => l.quitado || l.cantidad !== l.concepto.cantidad || l.precio !== l.concepto.precioUnitario)
      .map((l) =>
        l.quitado
          ? this.pedidoService.deleteConcepto(l.concepto.idConcepto)
          : this.pedidoService.updateConcepto({ ...l.concepto, cantidad: l.cantidad, precioUnitario: l.precio }),
      );
    // El estado va de último: si ya no está pendiente, el servidor no deja tocar los artículos
    concat(...cambios, this.pedidoService.updatePedidos({ idFactura, fecha: this.fecha, estado: this.estado }))
      .pipe(last())
      .subscribe({
        next: () => this.salir(`Se guardó el pedido ${idFactura}.`),
        error: (error) => {
          this.datos.error(error);
          // Pudo guardarse una parte: se muestra lo que quedó en el servidor
          this.cargar(idFactura);
        },
      });
  }

  eliminar() {
    const { idFactura } = this.pedido;
    const frascos = this.pendiente ? ' Sus frascos vuelven a las existencias.' : '';
    if (!confirm(`¿Eliminar el pedido ${idFactura}? No quedará registrado.${frascos}`)) return;
    this.guardando = true;
    this.pedidoService.deletePedidos(idFactura).subscribe({
      next: () => this.salir(`Se eliminó el pedido ${idFactura}.`),
      error: (error) => {
        this.guardando = false;
        this.datos.error(error);
      },
    });
  }

  private async salir(texto: string) {
    this.datos.cargarPedidos();
    this.datos.cargarPerfumes(); // las existencias pudieron cambiar
    await this.router.navigate(['/gestion/pedidos']);
    this.datos.aviso = { texto };
  }
}
