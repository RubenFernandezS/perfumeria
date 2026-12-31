import { Address } from './address';

export interface Cliente {
  idcliente: number;
  name: string;
  apellido: string;
  email: string;
  contrasenia: string;
  telefono: string;
  estado: string;
  rol: string;
  address: Address;
}
