import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AppModule } from 'src/app/app.module';
import { environment } from 'src/environments/environment';
import { GestionDatosService } from '../../gestion-datos.service';
import { DetalleComponent } from './detalle.component';

const pedido = {
  idFactura: 46, idCliente: 7, nombreCliente: 'Ana Mora', fecha: '2027-01-01T00:00:00', total: 90000, ivaIncluido: 10353.98,
  lstConceptos: [{ idConcepto: 9, idFactura: 46, idPerfume: 3, cantidad: 2, precioUnitario: 45000, subtotal: 90000, iva: 0.13 }],
};

describe('Detalle de un pedido', () => {
  let pantalla: ComponentFixture<DetalleComponent>;

  async function abrir(estado: string) {
    TestBed.configureTestingModule({
      imports: [AppModule],
      providers: [
        provideHttpClientTesting(),
        GestionDatosService,
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 46 }) } } },
      ],
    });
    pantalla = TestBed.createComponent(DetalleComponent);
    pantalla.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(`${environment.baseUrl}/Pedido/getPedido/46`).flush({ ...pedido, estado });
    pantalla.detectChanges();
    await pantalla.whenStable();
    pantalla.detectChanges();
  }

  const botones = () =>
    [...pantalla.nativeElement.querySelectorAll('button')].map((b: HTMLElement) => b.textContent.trim());

  function elegir(estado: string): string {
    const lista: HTMLSelectElement = pantalla.nativeElement.querySelector('select');
    lista.value = estado;
    lista.dispatchEvent(new Event('change'));
    pantalla.detectChanges();
    return pantalla.nativeElement.querySelector('[role=status]')?.textContent.replace(/\s+/g, ' ').trim();
  }

  it('uno pendiente se puede cambiar, cancelar y eliminar', async () => {
    await abrir('Pendiente');

    expect(botones()).toEqual(['Quitar', '−', '+', 'Guardar cambios', 'Eliminar el pedido']);
    expect(elegir('Cancelado')).toBe('Sus frascos vuelven a las existencias. Después de guardar no se puede reactivar.');
    expect(elegir('Enviado')).toBeUndefined();
  });

  it('uno enviado no se elimina: se cancela, sin devolver los frascos', async () => {
    await abrir('Enviado');

    expect(botones()).toEqual(['Guardar cambios']);
    expect(elegir('Cancelado')).toContain('sus frascos no vuelven a las existencias');
  });

  it('uno cancelado ya no se cambia', async () => {
    await abrir('Cancelado');

    expect(botones()).toEqual(['Eliminar el pedido']);
    expect(pantalla.nativeElement.querySelector('select').disabled).toBe(true);
    expect(pantalla.nativeElement.querySelector('input[type=date]').disabled).toBe(true);
  });
});
