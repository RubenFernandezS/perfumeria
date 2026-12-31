import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroupDirective, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Perfume } from 'src/app/model/perfume';
import { Genero } from 'src/app/model/genero';
import { mensajeError } from 'src/app/services/api.interceptor';
import { PerfumeService } from 'src/app/services/perfume.service';
import { Foto } from 'src/app/model/foto';
import { Respuesta } from 'src/app/model/respuesta';
import { reducirImagen } from 'src/app/shared/reducir-imagen';
import { Demo } from 'src/app/model/demo';
import { DemoService } from 'src/app/services/demo.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-perfumes',
  templateUrl: './perfumes.component.html',
  styleUrls: ['./perfumes.component.css'],
})
export class PerfumesComponent implements OnInit {
  public perfumeForm;

  generos: Genero[] = [
    { id: 1, nombre: 'Masculino' },
    { id: 2, nombre: 'Femenino' },
    { id: 3, nombre: 'Unisex' },
    { id: 4, nombre: 'Niño' },
    { id: 5, nombre: 'Niña' },
  ];

  public lstPerfumes: Perfume[] = [];
  public perfume: Perfume = null;

  public imagen: Foto = {
    nombre: '',
    fileSize: 0,
    fileType: '',
    fileAsBase64: '',
  };
  public respuesta: Respuesta = null;
  public loading: boolean = false;
  public genero: string = '';
  public procesandoImagen: boolean = false;
  // Para descartar el resultado si mientras tanto se eligió otra foto o se cerró el modal
  private seleccion = 0;
  public guardando: boolean = false;
  // Cambia en cada apertura: así una limpieza o respuesta tardía no toca el modal siguiente
  private apertura = 0;
  private aperturaOculta = 0;

  // @ViewChild("perfumeForm") perfumeForm: NgForm; //Para poder usar el formulario desde el .ts
  @ViewChild('botonCerrar') botonCerrar: ElementRef; //Para usar el boton para cerrar el modal

  @ViewChild('fileInput') fileInput: ElementRef;

  @ViewChild(FormGroupDirective) formulario: FormGroupDirective;

  public perfumesForm;
  public demo?: Demo | null;

  constructor(
    private perfumeService: PerfumeService,
    private snackBar: MatSnackBar,
    private formBuilder: FormBuilder,
    private demoService: DemoService
  ) {}

  ngOnInit() {
    this.demoService.demo.subscribe((demo) => (this.demo = demo));
    this.getPerfumes();
    this.initFormBuilder();
  }

  //Inicializa el Form Builder dependiendo y el Perfume es null o si existe perfume
  initFormBuilder() {
    this.perfumesForm = this.formBuilder.group({
      nombre: [
        this.perfume?.nombre || '',
        [Validators.required, Validators.maxLength(99)],
      ],
      marca: [
        this.perfume?.marca || '',
        [Validators.required, Validators.maxLength(45)],
      ],
      precioVenta: [this.perfume?.precioVenta ?? '', [Validators.required, Validators.min(0)]],
      precioCompra: [this.perfume?.precioCompra ?? '', [Validators.required, Validators.min(0)]],
      presentacion: [
        this.perfume?.presentacion || '',
        [Validators.required, Validators.maxLength(20)],
      ],
      descripcion: [
        this.perfume?.descripcion || '',
        [Validators.required, Validators.maxLength(500)],
      ],
      iva: [this.perfume?.iva ?? '', [Validators.required, Validators.min(0), Validators.max(1)]],
      stock: [this.perfume?.stock ?? '', [Validators.required, Validators.min(0)]],
      estado: [this.perfume?.estado ?? 'Activo', [Validators.required]],
    });
  }

  //Obtiene la lista de perfumes
  getPerfumes() {
    this.loading = true;
    this.perfumeService.getPerfumesAdmin().subscribe({
      next: (perfumes) => {
        this.loading = false;
        this.lstPerfumes = perfumes;
      },
      error: (error) => {
        this.loading = false;
        this.showMessage(mensajeError(error));
      },
    });
  }

  guardar() {
    // Un doble clic enviaría el mismo perfume dos veces
    if (this.guardando || this.procesandoImagen || this.perfumesForm.invalid || !this.genero) return;
    if (this.perfume == null) this.addPerfume();
    else this.editPerfume();
  }

  private enviar(peticion: Observable<{ mensaje: string }>, exito: string) {
    const actual = this.apertura;
    this.guardando = true;
    peticion.subscribe({
      next: () => {
        this.showMessage(exito);
        if (actual === this.apertura) this.cerrarModal();
        this.getPerfumes();
      },
      error: (error) => {
        if (actual === this.apertura) this.guardando = false;
        this.showMessage(mensajeError(error));
      },
    });
  }

  //Para agregar un nuevo perfume
  addPerfume() {
    let newPerfume = this.initPerfume();

    this.respuesta = {
      mensaje: 'Enviado',
      foto: this.imagen,
      perfume: newPerfume,
    };

    this.enviar(this.perfumeService.createPerfume(this.respuesta), 'Perfume Agregado Exitosamente');
  }

  private initPerfume(): Perfume {
    let id = 0;
    if (this.perfume != null) {
      id = this.perfume.id;
    }
    let newPerfume: Perfume = {
      id: id,
      nombre: this.perfumesForm.get('nombre').value,
      marca: this.perfumesForm.get('marca').value,
      precioVenta: this.perfumesForm.get('precioVenta').value,
      precioCompra: this.perfumesForm.get('precioCompra').value,
      presentacion: this.perfumesForm.get('presentacion').value,
      descripcion: this.perfumesForm.get('descripcion').value,
      iva: this.perfumesForm.get('iva').value,
      genero: this.genero,
      stock: this.perfumesForm.get('stock').value,
      rutaImagen: '',
      estado: this.perfumesForm.get('estado').value,
    };
    return newPerfume;
  }

  //Para editar un perfume
  editPerfume() {
    let newPerfume: Perfume = this.initPerfume();

    this.respuesta = {
      mensaje: 'Enviado',
      foto: this.imagen,
      perfume: newPerfume,
    };
    this.enviar(this.perfumeService.updatePerfume(this.respuesta), 'Perfume editado exitosamente');
  }

  //Eliminar Perfume
  deletePerfume(id: number) {
    if (!confirm('¿Eliminar este perfume? Si aparece en pedidos, quedará inactivo.')) return;
    this.perfumeService.deletePerfume(id).subscribe({
      next: (res) => {
        this.showMessage(res.mensaje);
        this.getPerfumes();
      },
      error: (error) => this.showMessage(mensajeError(error)),
    });
  }

  nuevoPerfume() {
    this.apertura++;
    this.limpiar();
  }

  //Obtiene un perfume de la lista
  getPerfume(perfume: Perfume) {
    // Se parte de cero: el modal anterior pudo no haber terminado de cerrarse
    this.nuevoPerfume();
    this.perfume = perfume;
    this.genero = perfume.genero;
    this.initFormBuilder();
  }

  //Obtiene el genero selecionado
  getGenero(event: any) {
    this.genero = event.value;
  }

  //Obtiene la imagen seleccionada
  async seletImagen(event: any) {
    const archivo: File = event.target.files[0];
    this.descartarImagen();
    if (!archivo) return;
    if (archivo.size > 5 * 1024 * 1024) {
      event.target.value = '';
      this.showMessage('La imagen no puede pesar más de 5 MB');
      return;
    }

    const actual = this.seleccion;
    this.procesandoImagen = true;
    try {
      const foto = await reducirImagen(archivo);
      if (actual === this.seleccion) this.imagen = foto;
    } catch {
      if (actual === this.seleccion) {
        event.target.value = '';
        this.showMessage('No se pudo leer el archivo como imagen');
      }
    }
    if (actual === this.seleccion) this.procesandoImagen = false;
  }

  private descartarImagen() {
    this.seleccion++;
    this.procesandoImagen = false;
    this.imagen = { nombre: '', fileSize: 0, fileType: '', fileAsBase64: '' };
  }

  private showMessage(message: string) {
    this.snackBar.open(message, '', {
      duration: 4500,
    });
  }

  //Cerral del Modal de Agregar y Editar Perfumes
  public cerrarModal() {
    this.botonCerrar.nativeElement.click();
  }

  alOcultarModal() {
    this.aperturaOculta = this.apertura;
  }

  // Bootstrap avisa al terminar de cerrar, sea con Escape, los botones o al guardar
  alQuedarOculto() {
    // Si ya se abrió otro, los datos en pantalla son de ese
    if (this.apertura === this.aperturaOculta) this.limpiar();
  }

  private limpiar() {
    this.perfume = null;
    this.genero = '';
    this.guardando = false;
    // Sin esto, la foto elegida antes se subiría con el siguiente perfume
    this.descartarImagen();
    this.fileInput.nativeElement.value = '';
    // Sin esto el formulario sigue marcado como enviado y se abre en rojo
    this.formulario?.resetForm();
    this.initFormBuilder();
  }
}
