import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { Solicitacao } from '../../core/models';
import { RotuloPipe } from '../../core/rotulos.pipe';

@Component({
  standalone: true,
  imports: [FormsModule, DatePipe, RotuloPipe],
  template: `
    <div class="page-heading"><div><span class="eyebrow">ANÁLISE DA UNIDADE</span><h1>Conferência documental</h1><p>Revise os dados e os documentos antes de liberar a solicitação.</p></div><span class="record-tag">Solicitação #{{ id }}</span></div>
    @if (loading) { <div class="loading-panel">Carregando solicitação...</div> }
    @if (error) { <div class="alert alert-error">{{ error }}</div> }
    @if (item) {
      <div class="review-grid">
        <div class="review-main">
          <section class="panel">
            <div class="panel-heading"><div><h2>Dados do paciente</h2><p>Informações vinculadas ao encaminhamento</p></div></div>
            <div class="patient-summary"><div class="patient-avatar">{{ item.paciente.charAt(0) }}</div><div><h3>{{ item.paciente }}</h3><span>{{ item.cpf || 'CPF não informado' }}</span></div></div>
            <div class="detail-grid"><div><small>Especialidade</small><b>{{ item.especialidade }}</b></div><div><small>Protocolo</small><b>{{ item.protocolo || '—' }}</b></div><div><small>Cartão SUS (CNS)</small><b>{{ item.cartaoSus || 'Não informado' }}</b></div><div><small>Data da solicitação</small><b>{{ (item.data | date: 'dd/MM/yyyy HH:mm') || '—' }}</b></div><div><small>Status atual</small><b>{{ item.status | rotulo }}</b></div><div><small>Registrado por</small><b>{{ item.criadaPor || '—' }}</b></div></div>
            <div class="complaint"><small>Queixa relatada</small><p style="white-space:pre-line">{{ item.queixa || 'Não informada.' }}</p>@if (item.tempoEvolucao) { <small>Tempo de evolução: {{ item.tempoEvolucao }}</small> }</div>
          </section>
          <section class="panel">
            <div class="panel-heading"><div><h2>Sinais vitais do acolhimento</h2><p>Preenchimento pela equipe durante aferição presencial na UBS</p></div><span class="status-pill status-review">Acolhimento UBS</span></div>
            <div class="alert alert-info">Registre somente valores aferidos presencialmente. Não misture estes dados com medições domiciliares autorrelatadas.</div>
            <div class="vitals-grid">
              <label>Pressão arterial<input [(ngModel)]="vitals.pa" placeholder="Ex.: 120x80"></label>
              <label>Frequência cardíaca (bpm)<input [(ngModel)]="vitals.fc" type="number" placeholder="Ex.: 76"></label>
              <label>Temperatura (°C)<input [(ngModel)]="vitals.temperatura" placeholder="Ex.: 36.5"></label>
              <label>Glicemia capilar (mg/dL)<input [(ngModel)]="vitals.glicemia" type="number" placeholder="Ex.: 98"></label>
              <label>Saturação (%)<input [(ngModel)]="vitals.saturacao" type="number" placeholder="Ex.: 98"></label>
            </div>
            <div style="margin-top:12px;display:flex;justify-content:flex-end;"><button class="btn btn-outline" (click)="salvarSinaisVitais()" [disabled]="saving">Salvar sinais vitais</button></div>
          </section>
          <section class="panel">
            <div class="panel-heading"><div><h2>Checklist de documentos</h2><p>Visualize os anexos recebidos e confira a legibilidade.</p></div></div>
            @if ((item.documentos ?? []).length) {
              @for (doc of item.documentos ?? []; track doc.id) {
                <div class="document-row"><span class="document-icon">▤</span><div class="document-info"><b>{{ doc.nome }}</b><small>{{ (doc.status | rotulo) || 'Aguardando conferência' }}@if (doc.arquivo) { · {{ doc.arquivo }} }@if (doc.tamanhoBytes) { · {{ (doc.tamanhoBytes / 1024).toFixed(0) }} KB }</small>@if (doc.motivoRejeicao) { <small style="color:#b91c1c;display:block;">Motivo: {{ doc.motivoRejeicao }}</small> }</div><div style="display:flex;gap:8px;"><button class="btn btn-small btn-outline" (click)="preview(doc.id)">Visualizar</button>@if (doc.status !== 'VALIDO') { <button class="btn btn-small btn-primary" (click)="validarDoc(doc.id)" [disabled]="saving">Validar</button> }</div></div>
              }
            } @else { <div class="empty-state">A API não retornou documentos para esta solicitação.</div> }
            @if (previewUrl) { <div class="preview-box"><div class="preview-head"><b>Pré-visualização do documento</b><button class="text-button" (click)="closePreview()">Fechar</button></div><iframe [src]="safePreviewUrl" title="Pré-visualização do documento"></iframe></div> }
          </section>
          <section class="panel">
            <div class="panel-heading"><div><h2>Linha do tempo</h2><p>Histórico de movimentações da solicitação</p></div></div>
            @if ((item.linhaDoTempo ?? []).length) {
              @for (ev of item.linhaDoTempo ?? []; track $index) {
                <div class="document-row"><span class="document-icon">●</span><div class="document-info"><b>{{ ev.status | rotulo }}</b><small>{{ ev.descricao | rotulo }} · {{ ev.dataHora | date: 'dd/MM/yyyy HH:mm' }}</small></div></div>
              }
            } @else { <div class="empty-state">Nenhum evento registrado na linha do tempo.</div> }
          </section>
        </div>
        <aside class="review-side">
          <section class="panel">
            <h2>Prioridade clínica oficial</h2><p class="muted">Definida exclusivamente pelo profissional responsável.</p>
            @if (item.status === 'EM_CONFERENCIA_UBS') {
              <label>Classificação<select [(ngModel)]="prioridade"><option value="">Selecione</option><option value="BAIXA">Baixa</option><option value="MEDIA">Média</option><option value="ALTA">Alta</option><option value="URGENTE">Urgente</option></select></label>
              <div class="side-note">A plataforma não calcula nem sugere prioridade clínica automaticamente.</div>
              <button class="btn btn-primary full-button" (click)="confirmarValidacao()" [disabled]="saving || !prioridade">{{ saving ? 'Salvando...' : '✓ Validar e liberar' }}</button>
              <button class="btn btn-danger-outline full-button" (click)="showReturn = true">Devolver por pendência</button>
            } @else {
              <div class="side-note">Prioridade oficial: <b>{{ (prioridade | rotulo) || 'Não definida' }}</b>. @if (item.status === 'APTO_REGULACAO') { Solicitação já liberada para regulação. } @else { Aguardando o cidadão reenviar o documento. }</div>
            }
          </section>
        </aside>
      </div>
    }
    @if (showReturn) {
      <div class="modal-backdrop" role="presentation"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="return-title">
        <button class="modal-close" (click)="showReturn = false" aria-label="Fechar">×</button><span class="eyebrow">DEVOLUÇÃO ORIENTADA</span><h2 id="return-title">Informar pendência</h2><p class="muted">Selecione o documento que precisa ser corrigido e descreva o motivo.</p>
        <label>Documento<select [(ngModel)]="returnDoc"><option value="">Selecione o item</option>@for (doc of item?.documentos ?? []; track doc.id) { <option [value]="doc.itemChecklistId">{{ doc.nome }}</option> }</select></label>
        <label>Motivo da devolução<textarea [(ngModel)]="returnReason" rows="4" placeholder="Ex.: imagem ilegível; enviar novamente com boa iluminação."></textarea></label>
        <div class="modal-actions"><button class="btn btn-outline" (click)="showReturn = false">Cancelar</button><button class="btn btn-danger" (click)="confirmarDevolucao()" [disabled]="saving || !returnDoc || returnReason.trim().length < 5">Confirmar devolução</button></div>
      </section></div>
    }
    @if (notice) { <div class="toast">{{ notice }}</div> }
  `
})
export class ReviewComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly sanitizer = inject(DomSanitizer);
  id = ''; item: Solicitacao | null = null; loading = true; saving = false; error = ''; notice = '';
  prioridade = ''; showReturn = false; returnDoc = ''; returnReason = '';
  vitals = { pa: '', fc: '', temperatura: '', glicemia: '', saturacao: '' };
  previewUrl = ''; safePreviewUrl: SafeResourceUrl | '' = '';
  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.carregar();
    this.api.sinaisVitais(this.id).subscribe({
      next: list => {
        const ubs = list.filter(v => v.origemAfericao === 'ACOLHIMENTO_UBS').at(-1);
        if (ubs) {
          this.vitals = {
            pa: ubs.pressaoArterial ?? '',
            fc: ubs.frequenciaCardiaca != null ? String(ubs.frequenciaCardiaca) : '',
            temperatura: ubs.temperatura != null ? String(ubs.temperatura) : '',
            glicemia: ubs.glicemia != null ? String(ubs.glicemia) : '',
            saturacao: ubs.saturacao != null ? String(ubs.saturacao) : '',
          };
        }
      },
      error: () => {}
    });
  }
  private carregar(): void {
    this.api.solicitacao(this.id).subscribe({
      next: value => { this.item = value; this.prioridade = value.prioridade ?? this.prioridade; this.loading = false; },
      error: () => { this.error = 'Não foi possível carregar os dados da solicitação. Recarregue a página.'; this.loading = false; }
    });
  }
  preview(docId: string | number): void {
    this.api.documento(String(docId)).subscribe({
      next: blob => { this.closePreview(); this.previewUrl = URL.createObjectURL(blob); this.safePreviewUrl = this.sanitizer.bypassSecurityTrustResourceUrl(this.previewUrl); },
      error: (err) => this.notice = err?.status === 404
        ? 'O arquivo não está mais no servidor. Devolva por pendência para o cidadão reenviar.'
        : 'Não foi possível abrir o documento. Tente novamente.'
    });
  }
  closePreview(): void { if (this.previewUrl) URL.revokeObjectURL(this.previewUrl); this.previewUrl = ''; this.safePreviewUrl = ''; }
  salvarSinaisVitais(): void {
    const temp = this.vitals.temperatura ? Number(String(this.vitals.temperatura).replace(',', '.')) : undefined;
    const payload: {
      origemAfericao: 'ACOLHIMENTO_UBS';
      pressaoArterial?: string;
      frequenciaCardiaca?: number;
      temperatura?: number;
      glicemia?: number;
      saturacao?: number;
    } = {
      origemAfericao: 'ACOLHIMENTO_UBS',
      ...(this.vitals.pa.trim() ? { pressaoArterial: this.vitals.pa.trim().toLowerCase() } : {}),
      ...(this.vitals.fc !== '' ? { frequenciaCardiaca: Number(this.vitals.fc) } : {}),
      ...(temp !== undefined && !Number.isNaN(temp) ? { temperatura: temp } : {}),
      ...(this.vitals.glicemia !== '' ? { glicemia: Number(this.vitals.glicemia) } : {}),
      ...(this.vitals.saturacao !== '' ? { saturacao: Number(this.vitals.saturacao) } : {}),
    };
    this.saving = true;
    this.api.registrarSinaisVitais(this.id, payload).subscribe({
      next: () => { this.saving = false; this.notice = 'Sinais vitais do acolhimento salvos.'; },
      error: (err) => { this.saving = false; this.notice = err?.error?.message || err?.error?.erro || 'Não foi possível salvar os sinais vitais.'; }
    });
  }
  validarDoc(docId: string | number): void {
    this.saving = true;
    this.api.validarDocumento(String(docId)).subscribe({
      next: () => {
        this.saving = false;
        this.notice = 'Documento validado.';
        this.carregar();
      },
      error: (err) => {
        this.saving = false;
        this.notice = err?.error?.message || err?.error?.erro || 'Não foi possível validar o documento.';
      }
    });
  }
  confirmarValidacao(): void {
    if (!confirm('Confirma a validação documental e a liberação desta solicitação para a regulação?')) return;
    this.saving = true;
    this.api.validar(this.id, { prioridadeOficial: this.prioridade }).subscribe({
      next: () => { this.saving = false; this.notice = 'Solicitação validada e liberada.'; this.carregar(); },
      error: (err) => { this.saving = false; this.notice = err?.error?.message || err?.error?.erro || 'Não foi possível validar. Confira o endpoint e os dados exigidos pelo backend.'; }
    });
  }
  confirmarDevolucao(): void {
    if (!confirm('Confirma a devolução desta solicitação por pendência documental?')) return;
    this.saving = true;
    this.api.devolver(this.id, { itemChecklistId: this.returnDoc, motivoRejeicao: this.returnReason }).subscribe({
      next: () => { this.saving = false; this.showReturn = false; this.returnDoc = ''; this.returnReason = ''; this.notice = 'Solicitação devolvida para correção.'; this.carregar(); },
      error: (err) => { this.saving = false; this.notice = err?.error?.message || err?.error?.erro || 'Não foi possível registrar a pendência. Confira o endpoint do backend.'; }
    });
  }
  ngOnDestroy(): void { this.closePreview(); }
}
