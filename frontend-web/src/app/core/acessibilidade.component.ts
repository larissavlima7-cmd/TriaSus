import { Component } from '@angular/core';

const ESCALAS = [1, 1.15, 1.3];

/** Controles de tamanho de fonte e alto contraste (RNF03), lembrados no navegador. */
@Component({
  selector: 'tria-acessibilidade',
  standalone: true,
  template: `
    <div style="display:flex;gap:8px;">
      <button type="button" class="btn btn-small btn-outline" style="min-height:48px;min-width:48px;" (click)="mudarFonte()" [attr.aria-label]="'Tamanho do texto: ' + percentual + '%. Clique para mudar'">A+ {{ percentual }}%</button>
      <button type="button" class="btn btn-small btn-outline" style="min-height:48px;" (click)="alternarContraste()" [attr.aria-pressed]="contraste">◐ Alto contraste</button>
    </div>
  `
})
export class AcessibilidadeComponent {
  private escala = Number(localStorage.getItem('tria_sus_escala')) || 1;
  contraste = localStorage.getItem('tria_sus_contraste') === '1';

  constructor() { this.aplicar(); }

  get percentual(): number { return Math.round(this.escala * 100); }

  mudarFonte(): void {
    this.escala = ESCALAS[(ESCALAS.indexOf(this.escala) + 1) % ESCALAS.length];
    localStorage.setItem('tria_sus_escala', String(this.escala));
    this.aplicar();
  }

  alternarContraste(): void {
    this.contraste = !this.contraste;
    localStorage.setItem('tria_sus_contraste', this.contraste ? '1' : '0');
    this.aplicar();
  }

  private aplicar(): void {
    document.body.style.zoom = String(this.escala);
    document.documentElement.classList.toggle('alto-contraste', this.contraste);
  }
}
