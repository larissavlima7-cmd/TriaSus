import { Pipe, PipeTransform } from '@angular/core';

const ROTULOS: Record<string, string> = {
  RASCUNHO: 'Rascunho',
  EM_CONFERENCIA_UBS: 'Em conferência',
  PENDENCIA_DOCUMENTAL: 'Pendência documental',
  APTO_REGULACAO: 'Apto para regulação',
  NAO_DEFINIDA: 'Não definida',
  BAIXA: 'Baixa',
  MEDIA: 'Média',
  ALTA: 'Alta',
  URGENTE: 'Urgente',
  PENDENTE: 'Pendente',
  VALIDO: 'Válido',
  REJEITADO: 'Rejeitado',
  PROFISSIONAL_SAUDE: 'Profissional de saúde',
  RECEPCAO_ACS: 'Recepção / ACS',
};

/** Troca códigos da API (ex.: PENDENCIA_DOCUMENTAL) por textos legíveis, inclusive dentro de frases. */
@Pipe({ name: 'rotulo', standalone: true })
export class RotuloPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    return (valor ?? '').replace(/\b[A-Z]+(?:_[A-Z]+)*\b/g, codigo => ROTULOS[codigo] ?? codigo);
  }
}
