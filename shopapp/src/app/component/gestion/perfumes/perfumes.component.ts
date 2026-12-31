import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Perfume } from 'src/app/model/perfume';
import { Genero } from 'src/app/model/genero';
import { mensajeError } from 'src/app/services/api.interceptor';
import { PerfumeService } from 'src/app/services/perfume.service';
import { Foto } from 'src/app/model/foto';
import { Respuesta } from 'src/app/model/respuesta';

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

  // @ViewChild("perfumeForm") perfumeForm: NgForm; //Para poder usar el formulario desde el .ts
  @ViewChild('botonCerrar') botonCerrar: ElementRef; //Para usar el boton para cerrar el modal

  @ViewChild('fileInput') fileInput: ElementRef;

  public perfumesForm;

  constructor(
    private perfumeService: PerfumeService,
    private snackBar: MatSnackBar,
    private formBuilder: FormBuilder
  ) {}

  ngOnInit() {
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

  //Para agregar un nuevo perfume
  addPerfume() {
    let newPerfume = this.initPerfume();

    this.respuesta = {
      mensaje: 'Enviado',
      foto: this.imagen,
      perfume: newPerfume,
    };

    this.perfumeService.createPerfume(this.respuesta).subscribe({
      next: () => {
        this.showMessage('Perfume Agregado Exitosamente');
        this.cerrarModal();
        this.getPerfumes();
      },
      error: (error) => this.showMessage(mensajeError(error)),
    });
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
    this.perfumeService.updatePerfume(this.respuesta).subscribe({
      next: () => {
        this.showMessage('Perfume editado exitosamente');
        this.cerrarModal();
        this.getPerfumes();
      },
      error: (error) => this.showMessage(mensajeError(error)),
    });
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

  //Obtiene un perfume de la lista
  getPerfume(perfume: Perfume) {
    this.perfume = perfume;
    this.genero = perfume.genero;
    this.initFormBuilder();
  }

  //Obtiene el genero selecionado
  getGenero(event: any) {
    this.genero = event.value;
  }

  //Obtiene la imagen seleccionada
  seletImagen(event: any) {
    const imagen = event.target.files[0];
    if (!imagen) return;
    if (imagen.size > 5 * 1024 * 1024) {
      event.target.value = '';
      this.showMessage('La imagen no puede pesar más de 5 MB');
      return;
    }
    this.leerImagen(imagen);
  }

  //Lee la imagen y obtiene el base 64
  private leerImagen(imagen: any) {
    this.imagen.nombre = imagen.name;
    this.imagen.fileSize = imagen.size;
    this.imagen.fileType = imagen.type;

    let reader = new FileReader();

    reader.onload = () => {
      this.imagen.fileAsBase64 = reader.result.toString();
    };
    reader.readAsDataURL(imagen);
  }

  private showMessage(message: string) {
    this.snackBar.open(message, '', {
      duration: 4500,
    });
  }

  //Cerral del Modal de Agregar y Editar Perfumes
  public cerrarModal() {
    this.perfume = null;
    this.genero = '';
    // Sin esto, la foto elegida antes se subiría con el siguiente perfume
    this.imagen = { nombre: '', fileSize: 0, fileType: '', fileAsBase64: '' };
    this.fileInput.nativeElement.value = '';
    this.initFormBuilder();
    this.botonCerrar.nativeElement.click();
  }
}
