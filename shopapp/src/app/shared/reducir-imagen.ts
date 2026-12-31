import { Foto } from '../model/foto';

const LADO_MAXIMO = 600;
const CALIDAD = 0.82;

/**
 * Reduce la foto antes de subirla, para que el servidor (un solo núcleo) no procese imágenes.
 * Falla si el archivo no se puede leer como imagen.
 */
export async function reducirImagen(archivo: File): Promise<Foto> {
  const original = await createImageBitmap(archivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(original.width, original.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.max(1, Math.round(original.width * escala));
  lienzo.height = Math.max(1, Math.round(original.height * escala));

  const contexto = lienzo.getContext('2d');
  contexto.imageSmoothingQuality = 'high';
  contexto.drawImage(original, 0, 0, lienzo.width, lienzo.height);
  original.close();

  let datos = lienzo.toDataURL('image/webp', CALIDAD);
  let tipo = 'image/webp';
  // Los navegadores que no generan WebP devuelven PNG sin avisar
  if (!datos.startsWith('data:image/webp')) {
    // JPEG no tiene transparencia: sin fondo blanco quedaría negro
    contexto.globalCompositeOperation = 'destination-over';
    contexto.fillStyle = '#fff';
    contexto.fillRect(0, 0, lienzo.width, lienzo.height);
    datos = lienzo.toDataURL('image/jpeg', CALIDAD);
    tipo = 'image/jpeg';
  }

  const extension = tipo === 'image/webp' ? '.webp' : '.jpg';
  return {
    nombre: archivo.name.replace(/\.[^.]*$/, '') + extension,
    fileSize: atob(datos.split(',')[1]).length,
    fileType: tipo,
    fileAsBase64: datos,
  };
}
