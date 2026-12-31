/** Datos del cliente que se piden al registrarse y al editarlo. */
export const CAMPOS_CLIENTE = [
  { nombre: 'nombre', etiqueta: 'Nombre', auto: 'given-name' },
  { nombre: 'apellido', etiqueta: 'Apellidos', auto: 'family-name' },
  { nombre: 'telefono', etiqueta: 'Teléfono', tipo: 'tel', auto: 'tel' },
  { nombre: 'email', etiqueta: 'Correo electrónico', tipo: 'email', auto: 'email' },
];

export const CAMPOS_DIRECCION = [
  { nombre: 'provincia', etiqueta: 'Provincia', auto: 'address-level1' },
  { nombre: 'canton', etiqueta: 'Cantón', auto: 'address-level2' },
  { nombre: 'distrito', etiqueta: 'Distrito', auto: 'address-level3' },
  { nombre: 'codigoPostal', etiqueta: 'Código postal', auto: 'postal-code' },
  { nombre: 'detalles', etiqueta: 'Señas exactas', auto: 'street-address' },
];
