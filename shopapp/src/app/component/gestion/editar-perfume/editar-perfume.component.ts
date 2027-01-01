import { Component, DoCheck, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Demo } from 'src/app/model/demo';
import { Foto } from 'src/app/model/foto';
import { Perfume } from 'src/app/model/perfume';
import { DemoService } from 'src/app/services/demo.service';
import { PerfumeService } from 'src/app/services/perfume.service';
import { FAMILIAS, GENEROS, seLeeSobre } from 'src/app/shared/perfumes';
import { reducirImagen } from 'src/app/shared/reducir-imagen';
import { GestionDatosService } from '../gestion-datos.service';

const SIN_FOTO: Foto = { nombre: '', fileSize: 0, fileType: '', fileAsBase64: '' };
const COLOR_INICIAL = '#f0d1cf';

@Component({
  selector: 'app-editar-perfume',
  templateUrl: './editar-perfume.component.html',
  styleUrls: ['./editar-perfume.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class EditarPerfumeComponent implements OnInit, DoCheck {
  public readonly familias = FAMILIAS;
  public readonly generos = Object.entries(GENEROS).map(([valor, texto]) => ({ valor, texto: texto[0].toUpperCase() + texto.slice(1) }));
  public perfume: Perfume = null;
  public formulario: FormGroup;
  public imagen = SIN_FOTO;
  public procesando = false;
  public guardando = false;
  public demo?: Demo | null;
  // "nuevo" o el identificador
  private readonly id = this.route.snapshot.paramMap.get('id');
  // Para descartar el resultado si mientras tanto se eligió otra foto
  private seleccion = 0;

  constructor(
    public datos: GestionDatosService,
    private perfumeService: PerfumeService,
    private formBuilder: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar,
    private demoService: DemoService,
  ) {}

  ngOnInit() {
    this.demoService.demo.subscribe((demo) => (this.demo = demo));
    if (this.id === 'nuevo') this.crearFormulario();
  }

  // Al recargar la página, la lista llega después que esta pantalla
  ngDoCheck() {
    if (this.formulario || !this.datos.perfumes) return;
    this.perfume = this.datos.perfume(Number(this.id)) ?? null;
    if (this.perfume) this.crearFormulario();
  }

  private crearFormulario() {
    const p: Partial<Perfume> = this.perfume ?? {};
    const { required, maxLength, min, max, pattern } = Validators;
    const precio = [required, min(0), max(999999)];
    this.formulario = this.formBuilder.group({
      nombre: [p.nombre ?? '', [required, maxLength(99)]],
      marca: [p.marca ?? '', [required, maxLength(45)]],
      familia: [p.familia ?? ''],
      genero: [p.genero ?? '', required],
      color: [p.color ?? COLOR_INICIAL, (c: AbstractControl) => (seLeeSobre(c.value) ? null : { oscuro: true })],
      notasSalida: [p.notasSalida ?? '', maxLength(150)],
      notasFondo: [p.notasFondo ?? '', maxLength(150)],
      descripcion: [p.descripcion ?? '', [required, maxLength(500)]],
      precioVenta: [p.precioVenta ?? '', precio],
      precioCompra: [p.precioCompra ?? '', precio],
      iva: [Math.round((p.iva ?? 0.13) * 100), [required, min(0), max(100)]],
      presentacion: [p.presentacion ?? '', [required, maxLength(20)]],
      stock: [p.stock ?? '', [required, min(0), max(1000000), pattern(/^\d+$/)]],
      estado: [p.estado ?? 'Activo', required],
    });
  }

  valor(campo: string) {
    return this.formulario.get(campo).value;
  }

  async elegirFoto(evento: Event) {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files[0];
    const actual = ++this.seleccion;
    this.imagen = SIN_FOTO;
    this.procesando = false;
    if (!archivo) return;
    if (archivo.size > 5 * 1024 * 1024) {
      entrada.value = '';
      this.mostrar('La imagen no puede pesar más de 5 MB');
      return;
    }
    this.procesando = true;
    try {
      const foto = await reducirImagen(archivo);
      if (actual === this.seleccion) this.imagen = foto;
    } catch {
      if (actual === this.seleccion) {
        entrada.value = '';
        this.mostrar('No se pudo leer el archivo como imagen');
      }
    }
    if (actual === this.seleccion) this.procesando = false;
  }

  guardar() {
    // Un doble clic enviaría el mismo perfume dos veces
    if (this.guardando || this.procesando || this.formulario.invalid) return;
    this.guardando = true;
    const datos = this.formulario.value;
    const perfume: Perfume = { ...datos, id: this.perfume?.id ?? 0, iva: datos.iva / 100, rutaImagen: '' };
    const respuesta = { mensaje: 'Enviado', foto: this.imagen, perfume };
    const peticion = this.perfume ? this.perfumeService.updatePerfume(respuesta) : this.perfumeService.createPerfume(respuesta);
    peticion.subscribe({
      next: () => this.salir(`Se guardó ${perfume.nombre}.`),
      error: (error) => this.fallar(error),
    });
  }

  eliminar() {
    if (!confirm(`¿Eliminar ${this.perfume.nombre}? Si aparece en pedidos, quedará inactivo.`)) return;
    this.guardando = true;
    this.perfumeService.deletePerfume(this.perfume.id).subscribe({
      next: ({ mensaje }) => this.salir(mensaje + '.'),
      error: (error) => this.fallar(error),
    });
  }

  private async salir(texto: string) {
    this.datos.cargarPerfumes();
    await this.router.navigate(['/gestion/perfumes']);
    this.datos.aviso = { texto };
  }

  private fallar(error: any) {
    this.guardando = false;
    this.datos.error(error);
  }

  private mostrar(mensaje: string) {
    this.snackBar.open(mensaje, '', { duration: 4500 });
  }
}
