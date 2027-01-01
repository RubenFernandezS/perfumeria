import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Cliente } from 'src/app/model/cliente';
import { Demo } from 'src/app/model/demo';
import { ClienteService } from 'src/app/services/cliente.service';
import { DemoService } from 'src/app/services/demo.service';
import { CAMPOS_CLIENTE, CAMPOS_DIRECCION } from 'src/app/shared/campos-cliente';
import { GestionDatosService } from '../gestion-datos.service';

@Component({
  selector: 'app-client',
  templateUrl: './client.component.html',
  styleUrls: ['./client.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ClientComponent implements OnInit {
  public readonly campos = CAMPOS_CLIENTE;
  public readonly camposDireccion = CAMPOS_DIRECCION;
  /** El que se está editando; sin él se ve la lista. */
  public client: Cliente = null;
  public clientForm: FormGroup;
  public guardando = false;
  // undefined mientras no se sabe
  public demo?: Demo | null;

  constructor(
    public datos: GestionDatosService,
    private clientService: ClienteService,
    private formBuilder: FormBuilder,
    private demoService: DemoService,
  ) {}

  ngOnInit() {
    this.demoService.demo.subscribe((demo) => (this.demo = demo));
  }

  editar(cliente: Cliente) {
    this.client = cliente;
    this.datos.aviso = null;
    this.crearFormulario();
    window.scrollTo(0, 0);
  }

  private crearFormulario() {
    const direccion = this.client.address;
    this.clientForm = this.formBuilder.group({
      nombre: [
        this.client.name || '',
        [Validators.required, Validators.maxLength(80)],
      ],
      apellido: [
        this.client.apellido || '',
        [Validators.required, Validators.maxLength(80)],
      ],
      email: [
        this.client.email || '',
        [Validators.required, Validators.email, Validators.maxLength(100)],
      ],
      contrasenia: ['', [Validators.minLength(8), Validators.maxLength(100)]],
      codigoPostal: [
        direccion?.codigoPostal || '',
        [Validators.required, Validators.maxLength(20)],
      ],
      provincia: [
        direccion?.provincia || '',
        [Validators.required, Validators.maxLength(15)],
      ],
      canton: [
        direccion?.canton || '',
        [Validators.required, Validators.maxLength(20)],
      ],
      distrito: [
        direccion?.distrito || '',
        [Validators.required, Validators.maxLength(20)],
      ],
      detalles: [
        direccion?.detalles || '',
        [Validators.required, Validators.maxLength(500)],
      ],
      telefono: [
        this.client.telefono || '',
        [Validators.required, Validators.maxLength(10)],
      ],
      estado: [this.client.estado || 'Activo', Validators.required],
    });
  }

  guardar() {
    if (this.guardando || this.clientForm.invalid) return;
    this.guardando = true;
    const { codigoPostal, provincia, canton, distrito, detalles, nombre, ...datos } = this.clientForm.value;
    const cliente: Cliente = {
      ...datos,
      name: nombre,
      idcliente: this.client.idcliente,
      rol: this.client.rol,
      address: {
        idAddress: this.client.address?.idAddress ?? 0,
        codigoPostal, provincia, canton, distrito, detalles,
        estado: 'Activo',
      },
    };
    this.clientService.updateClient({ message: 'Enviada', cliente }).subscribe({
      next: () => {
        this.guardando = false;
        this.client = null;
        this.terminar(`Se guardaron los datos de ${nombre}.`);
      },
      error: (error) => {
        this.guardando = false;
        this.datos.error(error);
      },
    });
  }

  eliminar(cliente: Cliente) {
    if (!confirm(`¿Eliminar a ${cliente.name} ${cliente.apellido}? Si tiene pedidos, la cuenta quedará inactiva.`)) return;
    this.clientService.deleteClient(cliente.idcliente).subscribe({
      next: ({ mensaje }) => this.terminar(mensaje + '.'),
      error: (error) => this.datos.error(error),
    });
  }

  private terminar(texto: string) {
    this.datos.aviso = { texto };
    this.datos.cargarClientes();
    window.scrollTo(0, 0);
  }
}
