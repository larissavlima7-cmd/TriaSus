import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { montarQueixa, PERGUNTAS_ESPECIALIDADE, PERGUNTAS_HISTORICO } from '../../core/perguntas';
import { environment } from '../../../environments/environment';

@Component({
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="page-heading"><div><span class="eyebrow">ATENDIMENTO ASSISTIDO · RF07</span><h1>Pré-triagem assistida</h1><p>Cadastre a solicitação junto ao cidadão, com orientação da equipe da UBS.</p></div><span class="accessibility-tag">Fonte ampliada · Alto contraste</span></div>
    <div class="steps"><div class="step active"><span>1</span><b>Paciente</b></div><i></i><div class="step" [class.active]="step >= 2"><span>2</span><b>Solicitação</b></div><i></i><div class="step" [class.active]="step >= 3"><span>3</span><b>Documentos</b></div></div>
    @if (notice) { <div class="alert alert-info">{{ notice }}</div> }
    @if (error) { <div class="alert alert-error">{{ error }}</div> }
    @if (demoPreviewComplete) {
      <section class="panel assisted-panel" aria-live="polite">
        <div class="panel-heading"><div><h2>Pré-visualização local concluída</h2><p>Confira os dados mantidos apenas nesta tela.</p></div></div>
        <dl class="assisted-preview">
          <div><dt>Paciente</dt><dd>{{ patient.nome }}</dd></div>
          <div><dt>Documento</dt><dd>{{ patient.documento }}</dd></div>
          <div><dt>Telefone</dt><dd>{{ patient.telefone }}</dd></div>
          <div><dt>Especialidade</dt><dd>{{ request.especialidadeId === 1 ? 'Ortopedia' : 'Gastroenterologia' }}</dd></div>
          <div><dt>Queixa</dt><dd>{{ request.queixa }}</dd></div>
          <div><dt>Tempo de evolução</dt><dd>{{ request.tempo || 'Não informado' }}</dd></div>
        </dl>
        <h3>Documentos selecionados</h3>
        <ul>@for (entry of selectedFiles; track entry.file.name) { <li>{{ entry.file.name }}</li> }</ul>
        <div class="alert alert-info" role="status">Demonstração local: os dados não foram salvos e o contato não foi validado pelo servidor.</div>
        <button type="button" class="btn btn-outline" (click)="demoPreviewComplete = false">Voltar ao formulário</button>
      </section>
    } @else {
    <section class="panel assisted-panel">
      @if (step === 1) {
        <div class="panel-heading"><div><h2>Identificação do cidadão</h2><p>{{ demoContactVerification ? 'Preencha os dados manualmente para esta pré-visualização local.' : 'Localize um cadastro existente ou preencha os dados para novo paciente.' }}</p></div></div>
        @if (!demoContactVerification) {
          <label>Buscar por CPF, CNS ou nome<input [(ngModel)]="searchTerm" placeholder="Digite os dados do cidadão" (keyup.enter)="search()"></label>
          <button type="button" class="btn btn-outline" (click)="search()" [disabled]="searching">{{ searching ? 'Buscando...' : '⌕ Buscar paciente' }}</button>
          @if (foundMessage) { <p class="muted">{{ foundMessage }}</p> }
        } @else {
          <p class="muted">A busca de pacientes está desativada no modo de demonstração; os dados digitados não serão consultados nem salvos.</p>
        }
        <div class="form-divider"></div>
        <div class="assisted-fields">
          <label>Nome completo<input [(ngModel)]="patient.nome" placeholder="Nome completo do paciente" required></label>
          <label>CPF ou CNS<input [(ngModel)]="patient.documento" placeholder="Documento do cidadão"></label>
          <label>Data de nascimento<input type="date" [(ngModel)]="patient.nascimento"></label>
          <label>Telefone / WhatsApp<input [(ngModel)]="patient.telefone" placeholder="(19) 99999-9999"></label>
        </div>
        @if (demoContactVerification) {
          <div class="alert alert-info" role="note">Modo demonstração local. O código fictício é <strong>123456</strong>; não envie SMS ou WhatsApp. A confirmação não valida o contato no servidor.</div>
          <label>Código fictício de confirmação<input type="text" inputmode="numeric" autocomplete="one-time-code" autocapitalize="off" autocorrect="off" spellcheck="false" [(ngModel)]="demoCode" [disabled]="demoContactVerified"></label>
          @if (demoCodeError) { <div class="alert alert-error" role="alert">{{ demoCodeError }}</div> }
          <button type="button" class="btn btn-outline" (click)="verifyDemoCode()" [disabled]="demoContactVerified">Confirmar código fictício</button>
          @if (demoContactVerified) { <p class="muted" role="status">Código confirmado somente nesta demonstração local; o contato não foi validado pelo servidor.</p> }
        } @else {
          <label class="check-line"><input type="checkbox" [(ngModel)]="patient.contatoValidado"> Confirmei com o cidadão que este telefone/WhatsApp está ativo.</label>
        }
        <div class="step-actions"><span></span><button class="btn btn-primary" (click)="next()" [disabled]="!patient.nome.trim() || !patient.documento.trim() || !patient.nascimento || !patient.telefone.trim() || (demoContactVerification ? !demoContactVerified : !patient.contatoValidado)">Continuar →</button></div>
      } @else if (step === 2) {
        <div class="panel-heading"><div><h2>Dados da solicitação</h2><p>Registre a especialidade e a queixa relatada pelo cidadão.</p></div></div>
        <label>Especialidade<select [(ngModel)]="request.especialidadeId" (ngModelChange)="respostas = {}"><option [ngValue]="null">Selecione a especialidade</option><option [ngValue]="1">Ortopedia</option><option [ngValue]="2">Gastroenterologia</option></select></label>
        <label>Queixa principal<textarea [(ngModel)]="request.queixa" rows="4" maxlength="1000" placeholder="Descreva, com as palavras do cidadão, o motivo do encaminhamento."></textarea></label>
        <label>Tempo de evolução dos sintomas<input [(ngModel)]="request.tempo" placeholder="Ex.: há aproximadamente 2 meses"></label>
        @for (pergunta of perguntasEspecialidade; track pergunta.id) {
          <label>{{ pergunta.texto }}<select [(ngModel)]="respostas[pergunta.id]"><option value="">Não informado</option>@for (opcao of pergunta.opcoes; track opcao) { <option [value]="opcao">{{ opcao }}</option> }</select></label>
        }
        <h3>Histórico de saúde (opcional)</h3>
        @for (pergunta of historico; track pergunta.id) {
          <label>{{ pergunta.texto }}<input [(ngModel)]="respostas[pergunta.id]" maxlength="120"></label>
        }
        <div class="alert alert-info">Este formulário organiza informações relatadas. Não realiza diagnóstico nem classificação de risco.</div>
        <div class="step-actions"><button class="btn btn-outline" (click)="step = 1">← Voltar</button><button class="btn btn-primary" (click)="next()" [disabled]="!request.especialidadeId || request.queixa.trim().length < 5">Continuar →</button></div>
      } @else {
        <div class="panel-heading"><div><h2>Documentos do encaminhamento</h2><p>Anexe os documentos indicados no protocolo da especialidade.</p></div></div>
        <div class="upload-box"><div class="upload-symbol">⇧</div><b>Adicionar documentos</b><p>Selecione arquivos JPG, PNG ou PDF de até 5 MB cada.</p><input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" (change)="onFiles($event)"></div>
        @for (entry of selectedFiles; track entry.file.name) {
          <div class="file-row"><span>&#9635;</span><b>{{ entry.file.name }}</b><small>{{ (entry.file.size / 1024 / 1024).toFixed(2) }} MB</small></div>
          <label>{{ demoContactVerification ? 'Item do checklist de demonstração' : 'Item do protocolo' }}<select [ngModel]="entry.itemChecklistId" (ngModelChange)="entry.itemChecklistId = $event"><option [ngValue]="null">Selecione o documento</option>@for (item of checklist; track item.id) { <option [ngValue]="item.id">{{ item.nomeDocumento }}{{ item.obrigatorio ? ' (obrigatório)' : ' (opcional)' }}</option> }</select></label>
        }
        <div class="alert alert-info">{{ demoContactVerification ? 'Associe cada arquivo ao item fictício do checklist de demonstração. Nenhum arquivo será enviado.' : 'Associe cada arquivo ao documento correspondente. Todos os itens obrigatórios do protocolo precisam estar anexados.' }}</div>
        <div class="step-actions"><button class="btn btn-outline" (click)="step = 2">← Voltar</button><button class="btn btn-primary" (click)="submit()" [disabled]="saving || !canSubmit">{{ demoContactVerification ? 'Concluir pré-visualização local' : saving ? 'Enviando...' : 'Concluir cadastro' }}</button></div>
      }
    </section>
    }
  `
})
export class AssistedComponent {
  private readonly api = inject(ApiService);
  readonly demoContactVerification = environment.demoContactVerification;
  readonly historico = PERGUNTAS_HISTORICO;
  respostas: Record<string, string> = {};
  step = 1; searching = false; saving = false; error = ''; notice = ''; foundMessage = '';
  demoCode = ''; demoCodeError = ''; demoContactVerified = false; demoPreviewComplete = false;
  searchTerm = '';
  patient = { nome: '', documento: '', nascimento: '', telefone: '', contatoValidado: false };
  request: { especialidadeId: number | null; queixa: string; tempo: string } = { especialidadeId: null, queixa: '', tempo: '' };
  checklist: Array<{ id: number; nomeDocumento: string; descricaoOrientacao: string; obrigatorio: boolean }> = [];
  selectedFiles: Array<{ file: File; itemChecklistId: number | null }> = [];

  get perguntasEspecialidade() {
    return PERGUNTAS_ESPECIALIDADE[this.request.especialidadeId ?? 0] ?? [];
  }

  get canSubmit(): boolean {
    const selectedIds = new Set(this.selectedFiles.map(entry => entry.itemChecklistId).filter((id): id is number => id !== null));
    const requiredSelected = this.checklist.filter(item => item.obrigatorio).every(item => selectedIds.has(item.id));
    return this.selectedFiles.length > 0 && this.selectedFiles.every(entry => entry.itemChecklistId !== null) && selectedIds.size === this.selectedFiles.length && requiredSelected;
  }

  search(): void {
    if (!this.searchTerm.trim()) return;
    if (this.demoContactVerification) {
      this.foundMessage = 'A busca no backend está desativada neste modo de demonstração. Preencha os dados manualmente.';
      return;
    }
    this.searching = true; this.foundMessage = '';
    this.api.buscarPaciente(this.searchTerm).subscribe({
      next: results => {
        this.searching = false;
        const paciente = results[0];
        if (paciente) {
          this.patient = { nome: paciente.nome, documento: paciente.cpf || paciente.cartaoSus || '', nascimento: paciente.dataNascimento, telefone: paciente.telefone ?? '', contatoValidado: paciente.contatoValidado };
          this.foundMessage = 'Cadastro localizado. Confira os dados antes de continuar.';
        } else this.foundMessage = 'Nenhum cadastro encontrado. Preencha os dados para novo paciente.';
      },
      error: () => { this.searching = false; this.foundMessage = 'A busca não está disponível no backend. Você pode preencher os dados manualmente.'; }
    });
  }

  next(): void {
    this.error = '';
    if (this.step === 2 && this.request.especialidadeId) {
      if (this.demoContactVerification) {
        this.checklist = [{
          id: 0,
          nomeDocumento: 'Documento de exemplo (fictício)',
          descricaoOrientacao: 'Item local de demonstração; não representa protocolo oficial.',
          obrigatorio: false
        }];
        this.step = 3;
        return;
      }
      this.api.checklist(this.request.especialidadeId).subscribe({
        next: items => { this.checklist = items; this.step = 3; },
        error: () => { this.error = 'Não foi possível carregar o checklist desta especialidade.'; }
      });
      return;
    }
    this.step = Math.min(3, this.step + 1);
  }

  verifyDemoCode(): void {
    this.error = '';
    if (this.demoCode.trim() !== '123456') {
      this.demoContactVerified = false;
      this.demoCodeError = 'Código incorreto. Use o código fictício exibido para continuar.';
      return;
    }
    this.demoCodeError = '';
    this.demoContactVerified = true;
  }

  onFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    const invalid = files.find(file => file.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'application/pdf'].includes(file.type));
    if (invalid) { this.error = 'Arquivo inválido. Use JPG, PNG ou PDF com até 5 MB.'; return; }
    this.error = '';
    this.selectedFiles = [...this.selectedFiles, ...files.map(file => ({ file, itemChecklistId: null }))];
  }

  submit(): void {
    if (!this.canSubmit) { this.error = 'Associe cada arquivo a um item do checklist e anexe todos os documentos obrigatórios.'; return; }
    if (this.demoContactVerification) {
      this.error = '';
      this.notice = '';
      this.demoPreviewComplete = true;
      return;
    }
    const body = new FormData();
    body.append('paciente', new Blob([JSON.stringify(this.patient)], { type: 'application/json' }));
    body.append('solicitacao', new Blob([JSON.stringify({ ...this.request, queixa: montarQueixa(this.request.queixa, this.request.especialidadeId!, this.respostas) })], { type: 'application/json' }));
    this.selectedFiles.forEach(entry => { body.append('documentos', entry.file); body.append('itemChecklistIds', String(entry.itemChecklistId)); });
    this.saving = true; this.error = '';
    this.api.criarPreTriagem(body).subscribe({
      next: () => {
        this.saving = false; this.notice = 'Pré-triagem enviada para conferência da UBS.'; this.step = 1;
        this.patient = { nome: '', documento: '', nascimento: '', telefone: '', contatoValidado: false };
        this.request = { especialidadeId: null, queixa: '', tempo: '' }; this.checklist = []; this.selectedFiles = []; this.respostas = {};
      },
      error: err => { this.saving = false; this.error = err.error?.mensagem ?? 'Não foi possível concluir a pré-triagem assistida.'; }
    });
  }
}
