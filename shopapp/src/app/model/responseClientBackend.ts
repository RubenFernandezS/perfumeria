import { Cliente } from './cliente';

export interface ResponseClientBackend {
  message: string;
  cliente: Cliente;
}
