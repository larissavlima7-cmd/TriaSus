export interface Pergunta {
  id: string;
  texto: string;
  opcoes?: string[];
}

/** Perguntas por especialidade (RF02). Linguagem simples, sem caráter diagnóstico. */
export const PERGUNTAS_ESPECIALIDADE: Record<number, Pergunta[]> = {
  1: [
    { id: 'local', texto: 'Onde dói ou incomoda?', opcoes: ['Joelho', 'Ombro', 'Coluna ou costas', 'Quadril', 'Mão ou punho', 'Pé ou tornozelo', 'Outro lugar'] },
    { id: 'queda', texto: 'Houve queda, batida ou torção?', opcoes: ['Sim', 'Não'] },
    { id: 'movimento', texto: 'Está difícil andar ou se movimentar?', opcoes: ['Sim', 'Um pouco', 'Não'] },
  ],
  2: [
    { id: 'local', texto: 'Onde sente o incômodo?', opcoes: ['Boca do estômago', 'Parte de baixo da barriga', 'Barriga toda', 'Peito ou garganta'] },
    { id: 'sintoma', texto: 'O que mais incomoda?', opcoes: ['Azia ou queimação', 'Enjoo ou vômito', 'Diarreia', 'Prisão de ventre', 'Outro'] },
    { id: 'comida', texto: 'Piora depois de comer?', opcoes: ['Sim', 'Não', 'Não sei'] },
  ],
};

export const PERGUNTAS_HISTORICO: Pergunta[] = [
  { id: 'doencas', texto: 'Doenças que já tem (ex.: diabetes, pressão alta)' },
  { id: 'remedios', texto: 'Remédios de uso contínuo' },
  { id: 'alergias', texto: 'Alergias' },
  { id: 'tratamentos', texto: 'Já fez cirurgia ou tratamento para este problema?' },
];

/** Junta a queixa com as respostas preenchidas, no formato exibido na conferência. */
export function montarQueixa(queixa: string, especialidadeId: number, respostas: Record<string, string>): string {
  const bloco = (titulo: string, perguntas: Pergunta[]) => {
    const linhas = perguntas
      .filter(p => respostas[p.id]?.trim())
      .map(p => `- ${p.texto} ${respostas[p.id].trim()}`);
    return linhas.length ? `\n\n${titulo}:\n${linhas.join('\n')}` : '';
  };
  return queixa.trim()
    + bloco('Sobre o sintoma', PERGUNTAS_ESPECIALIDADE[especialidadeId] ?? [])
    + bloco('Histórico de saúde', PERGUNTAS_HISTORICO);
}
