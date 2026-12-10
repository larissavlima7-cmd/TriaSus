import { Component, inject, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { Solicitacao } from '../../core/models';

type Aba = 'EM_CONFERENCIA_UBS' | 'PENDENCIA_DOCUMENTAL';

@Component({
  standalone: true,
  imports: [DatePipe, RouterLink],
  template: `
    <div class="page-heading"><div><span class="eyebrow">ANÁLISE DA UNIDADE</span><h1>Conferência documental</h1><p>Pedidos que ainda dependem da conferência de documentos.</p></div></div>
    <div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap;">
      <button class="btn" [class.btn-primary]="aba === 'EM_CONFERENCIA_UBS'" [class.btn-outline]="aba !== 'EM_CONFERENCIA_UBS'" [attr.aria-pressed]="aba === 'EM_CONFERENCIA_UBS'" (click)="abrir('EM_CONFERENCIA_UBS')">Para conferir</button>
      <button class="btn" [class.btn-primary]="aba === 'PENDENCIA_DOCUMENTAL'" [class.btn-outline]="aba !== 'PENDENCIA_DOCUMENTAL'" [attr.aria-pressed]="aba === 'PENDENCIA_DOCUMENTAL'" (click)="abrir('PENDENCIA_DOCUMENTAL')">Aguardando reenvio</button>
    </div>
    @if (error) { <div class="alert alert-error">{{ error }}</div> }
    <section class="panel table-panel">
      <div class="panel-heading"><div><h2>{{ aba === 'EM_CONFERENCIA_UBS' ? 'Documentos para conferir' : 'Devolvidos ao cidadão' }}</h2><p>{{ rows.length }} registro(s) nesta página</p></div><span class="panel-icon">▤</span></div>
      @if (loading) { <div class="loading-panel">Carregando...</div> }
      @else if (rows.length) {
        <div class="table-scroll"><table><thead><tr><th>Paciente</th><th>Especialidade</th><th>Data</th><th></th></tr></thead><tbody>
          @for (row of rows; track row.id) {
            <tr><td><b>{{ row.paciente }}</b></td><td>{{ row.especialidade }}</td><td>{{ (row.data | date: 'dd/MM/yyyy') || '—' }}</td><td><a class="table-action" [routerLink]="['/conferencia', row.id]">{{ aba === 'EM_CONFERENCIA_UBS' ? 'Conferir' : 'Abrir' }} →</a></td></tr>
          }
        </tbody></table></div>
      } @else if (!error) { <div class="empty-state">{{ aba === 'EM_CONFERENCIA_UBS' ? 'Nenhum pedido aguardando conferência.' : 'Nenhum pedido aguardando reenvio.' }}</div> }
      @if (!loading && (page > 0 || rows.length === size)) {
        <div class="pagination"><span>Página {{ page + 1 }}</span><div><button class="btn btn-small btn-outline" (click)="mudarPagina(-1)" [disabled]="page === 0">Anterior</button><button class="btn btn-small btn-outline" (click)="mudarPagina(1)" [disabled]="rows.length < size">Próxima</button></div></div>
      }
    </section>
  `
})
export class ConferenceListComponent implements OnInit {
  private readonly api = inject(ApiService);
  private consulta?: Subscription;
  aba: Aba = 'EM_CONFERENCIA_UBS';
  rows: Solicitacao[] = [];
  page = 0; size = 10; loading = false; error = '';
  ngOnInit(): void { this.load(); }
  abrir(aba: Aba): void { this.aba = aba; this.page = 0; this.load(); }
  mudarPagina(delta: number): void { this.page = Math.max(0, this.page + delta); this.load(); }
  private load(): void {
    this.consulta?.unsubscribe();
    this.loading = true; this.error = ''; this.rows = [];
    this.consulta = this.api.listarSolicitacoes({ status: this.aba, page: this.page, size: this.size }).subscribe({
      next: result => { this.rows = result.content; this.loading = false; },
      error: () => { this.error = 'Não foi possível consultar os pedidos. Tente novamente.'; this.loading = false; }
    });
  }
}
