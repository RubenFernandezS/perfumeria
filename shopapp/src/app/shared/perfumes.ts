import { Perfume } from '../model/perfume';

/** Las mismas que acepta la API. */
export const FAMILIAS = [
  { nombre: 'Fresco', pista: 'cítricos, mar y frutas' },
  { nombre: 'Floral', pista: 'rosa y azucena' },
  { nombre: 'Dulce', pista: 'vainilla y frutas' },
  { nombre: 'Especiado', pista: 'pimienta y ámbar' },
  { nombre: 'Amaderado', pista: 'cedro, oud y abedul' },
  { nombre: 'Aromático', pista: 'hierbas y ámbar' },
];

/** Cómo se guarda el género y cómo se lee. */
export const GENEROS: { [genero: string]: string } = {
  Masculino: 'hombre',
  Femenino: 'mujer',
  Unisex: 'hombre y mujer',
  Niño: 'niño',
  Niña: 'niña',
};

export const EXISTENCIAS_BAJAS = 5;

/** "50ml" se lee mejor como "50 ml". */
export function contenido(perfume: Perfume): string {
  return (perfume.presentacion || '').replace(/(\d)\s*ml/i, '$1\u00a0ml');
}

/** Copia ordenada como un arcoíris: del rosado al violeta, y al final los grises y los que no tienen color. */
export function porTono(perfumes: Perfume[]): Perfume[] {
  return [...perfumes].sort((a, b) => tono(a.color) - tono(b.color));
}

function tono(color: string): number {
  if (!color) return 1000;
  const [r, g, b] = canales(color);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const croma = max - min;
  const saturacion = croma / (1 - Math.abs(max + min - 1) || 1);
  if (saturacion < 0.2) return 500;
  const angulo = max === r ? (g - b) / croma : max === g ? (b - r) / croma + 2 : (r - g) / croma + 4;
  // Se empieza en los rosados: con el cero en el rojo quedarían repartidos en las dos puntas
  return (angulo * 60 + 400) % 360;
}

/** Si el texto de la tienda se distingue bien sobre ese color (WCAG AA). */
export function seLeeSobre(color: string): boolean {
  return (luminancia(color) + 0.05) / (luminancia('#24380a') + 0.05) >= 4.5;
}

function luminancia(color: string): number {
  const [r, g, b] = canales(color).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function canales(color: string): number[] {
  return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255);
}
