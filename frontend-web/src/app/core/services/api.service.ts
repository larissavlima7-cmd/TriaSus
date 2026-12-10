import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DashboardData, Solicitacao } from '../models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  dashboard(): Observable<DashboardData> {
    return this.http.get<{
      totaisPorStatus?: Record<string, number>;
      totalPendenciasDocumentais?: number;
      encaminhamentosPorEspecialidade?: Record<string, number>;
      solicitacoesRecentes?: Array<{
        id: number | string;
        pacienteNome: string;
        especialidadeNome: string;
        status: string;
        dataSolicitacao?: string;
      }>;
    }>(`${this.base}/ubs/dashboard`).pipe(
      map(res => {
        const totais = res.totaisPorStatus ?? {};
        const totalSolicitacoes = Object.values(totais).reduce((acc, v) => acc + (v ?? 0), 0);
        return {
          totalSolicitacoes,
          emConferencia: totais['EM_CONFERENCIA_UBS'] ?? 0,
          pendencias: res.totalPendenciasDocumentais ?? totais['PENDENCIA_DOCUMENTAL'] ?? 0,
          aptasRegulacao: totais['APTO_REGULACAO'] ?? 0,
          encaminhamentosPorEspecialidade: Object.entries(res.encaminhamentosPorEspecialidade ?? {}).map(
            ([especialidade, quantidade]) => ({ especialidade, quantidade }),
          ),
          recentes: (res.solicitacoesRecentes ?? []).map(item => ({
            id: item.id,
            paciente: item.pacienteNome,
            especialidade: item.especialidadeNome,
            status: item.status,
            data: item.dataSolicitacao,
          })),
        };
      }),
    );
  }

  listarSolicitacoes(filtros: { especialidade?: string; status?: string; prioridade?: string; page?: number; size?: number }): Observable<{ content: Solicitacao[] }> {
    let params = new HttpParams();
    const especialidadeId = filtros.especialidade;
    if (especialidadeId) params = params.set('especialidadeId', especialidadeId);
    if (filtros.status) params = params.set('status', filtros.status);
    if (filtros.prioridade) params = params.set('prioridadeOficial', filtros.prioridade);
    if (filtros.page !== undefined) params = params.set('page', filtros.page);
    if (filtros.size !== undefined) params = params.set('size', filtros.size);

    return this.http.get<{ content: Array<{
      id: number | string;
      protocolo?: string;
      pacienteNome: string;
      especialidadeNome: string;
      status: string;
      prioridadeOficial: string;
      dataSolicitacao: string;
    }> }>(`${this.base}/solicitacoes`, { params }).pipe(
      map(page => ({
        content: page.content.map(item => ({
          id: item.id,
          protocolo: item.protocolo,
          paciente: item.pacienteNome,
          especialidade: item.especialidadeNome,
          status: item.status,
          prioridade: item.prioridadeOficial === 'NAO_DEFINIDA' ? undefined : item.prioridadeOficial,
          data: item.dataSolicitacao,
        })),
      })),
    );
  }

  solicitacao(id: string): Observable<Solicitacao> {
    return this.http.get<{
      id: number | string;
      protocolo?: string;
      pacienteNome: string;
      pacienteCpf: string | null;
      pacienteCartaoSus?: string | null;
      especialidadeNome: string;
      unidadeNome?: string | null;
      criadaPorUsuarioNome?: string | null;
      profissionalConferenciaNome?: string | null;
      status: string;
      prioridadeOficial: string;
      dataSolicitacao: string;
      queixaRelatada: string | null;
      tempoEvolucao?: string | null;
      observacaoProfissional?: string | null;
      anexos: Array<{
        id: number | string;
        itemChecklistId: number | string;
        nomeDocumento: string;
        nomeArquivoOriginal?: string;
        tipoMime?: string;
        tamanhoBytes?: number;
        statusValidacao: string;
        motivoRejeicao?: string | null;
        enviadoEm?: string;
      }>;
      linhaDoTempo?: Array<{ status: string; descricao: string; dataHora: string }>;
    }>(`${this.base}/solicitacoes/${id}`).pipe(
      map(item => ({
        id: item.id,
        protocolo: item.protocolo,
        paciente: item.pacienteNome,
        cpf: item.pacienteCpf ?? undefined,
        cartaoSus: item.pacienteCartaoSus ?? undefined,
        especialidade: item.especialidadeNome,
        unidade: item.unidadeNome ?? undefined,
        criadaPor: item.criadaPorUsuarioNome ?? undefined,
        profissionalConferencia: item.profissionalConferenciaNome ?? undefined,
        status: item.status,
        prioridade: item.prioridadeOficial === 'NAO_DEFINIDA' ? undefined : item.prioridadeOficial,
        data: item.dataSolicitacao,
        queixa: item.queixaRelatada ?? undefined,
        tempoEvolucao: item.tempoEvolucao ?? undefined,
        observacaoProfissional: item.observacaoProfissional ?? undefined,
        documentos: (item.anexos ?? []).map(doc => ({
          id: doc.id,
          itemChecklistId: doc.itemChecklistId,
          nome: doc.nomeDocumento,
          arquivo: doc.nomeArquivoOriginal,
          tipoMime: doc.tipoMime,
          tamanhoBytes: doc.tamanhoBytes,
          status: doc.statusValidacao,
          motivoRejeicao: doc.motivoRejeicao ?? undefined,
          enviadoEm: doc.enviadoEm,
        })),
        linhaDoTempo: item.linhaDoTempo ?? [],
      })),
    );
  }

  documento(id: string): Observable<Blob> {
    return this.http.get(`${this.base}/documentos/${id}`, { responseType: 'blob' });
  }

  validar(id: string, payload: { prioridadeOficial: string }): Observable<unknown> {
    return this.http.post(`${this.base}/conferencia/${id}/aprovar`, payload);
  }

  validarDocumento(id: string): Observable<unknown> {
    return this.http.patch(`${this.base}/conferencia/documentos/${id}`, { statusValidacao: 'VALIDO' });
  }

  devolver(id: string, payload: { itemChecklistId: string; motivoRejeicao: string }): Observable<unknown> {
    return this.http.post(`${this.base}/conferencia/${id}/devolver`, payload);
  }

  exportar(): Observable<Blob> {
    return this.http.get(`${this.base}/conferencia/exportar`, { responseType: 'blob' });
  }

  sinaisVitais(id: string): Observable<Array<{
    origemAfericao?: string;
    pressaoArterial?: string;
    frequenciaCardiaca?: number;
    temperatura?: number;
    glicemia?: number;
    saturacao?: number;
  }>> {
    return this.http.get<Array<{
      origemAfericao?: string;
      pressaoArterial?: string;
      frequenciaCardiaca?: number;
      temperatura?: number;
      glicemia?: number;
      saturacao?: number;
    }>>(`${this.base}/solicitacoes/${id}/sinais-vitais`);
  }

  registrarSinaisVitais(
    id: string,
    payload: {
      origemAfericao: 'ACOLHIMENTO_UBS';
      pressaoArterial?: string;
      frequenciaCardiaca?: number;
      temperatura?: number;
      glicemia?: number;
      saturacao?: number;
    },
  ): Observable<unknown> {
    return this.http.post(`${this.base}/solicitacoes/${id}/sinais-vitais`, payload);
  }

  checklist(especialidadeId: number): Observable<Array<{
    id: number;
    nomeDocumento: string;
    descricaoOrientacao: string;
    obrigatorio: boolean;
  }>> {
    return this.http.get<Array<{
      id: number;
      nomeDocumento: string;
      descricaoOrientacao: string;
      obrigatorio: boolean;
    }>>(`${this.base}/especialidades/${especialidadeId}/checklist`);
  }

  criarPreTriagem(payload: FormData): Observable<unknown> {
    return this.http.post(`${this.base}/ubs/pre-triagem-assistida`, payload);
  }

  buscarPaciente(termo: string): Observable<Array<{
    nome: string;
    cpf: string;
    cartaoSus: string | null;
    dataNascimento: string;
    telefone: string | null;
    contatoValidado: boolean;
  }>> {
    const params = new HttpParams().set('termo', termo);
    return this.http.get<Array<{
      nome: string;
      cpf: string;
      cartaoSus: string | null;
      dataNascimento: string;
      telefone: string | null;
      contatoValidado: boolean;
    }>>(`${this.base}/ubs/pacientes`, { params });
  }
}
