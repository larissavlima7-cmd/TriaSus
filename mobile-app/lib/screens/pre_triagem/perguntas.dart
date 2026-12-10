import 'package:flutter/material.dart';

class Pergunta {
  final String id;
  final String texto;
  final List<String> opcoes; // vazio = resposta digitada

  const Pergunta(this.id, this.texto, [this.opcoes = const []]);
}

/// Perguntas que mudam conforme a especialidade (RF02), sem caráter diagnóstico.
List<Pergunta> perguntasDaEspecialidade(String nome) {
  final n = nome.toLowerCase();
  if (n.contains('ortop')) {
    return const [
      Pergunta('local', 'Onde dói ou incomoda?', [
        'Joelho',
        'Ombro',
        'Coluna ou costas',
        'Quadril',
        'Mão ou punho',
        'Pé ou tornozelo',
        'Outro lugar',
      ]),
      Pergunta('queda', 'Houve queda, batida ou torção?', ['Sim', 'Não']),
      Pergunta('movimento', 'Está difícil andar ou se movimentar?',
          ['Sim', 'Um pouco', 'Não']),
    ];
  }
  if (n.contains('gastro')) {
    return const [
      Pergunta('local', 'Onde sente o incômodo?', [
        'Boca do estômago',
        'Parte de baixo da barriga',
        'Barriga toda',
        'Peito ou garganta',
      ]),
      Pergunta('sintoma', 'O que mais incomoda?', [
        'Azia ou queimação',
        'Enjoo ou vômito',
        'Diarreia',
        'Prisão de ventre',
        'Outro',
      ]),
      Pergunta('comida', 'Piora depois de comer?', ['Sim', 'Não', 'Não sei']),
    ];
  }
  return const [];
}

const perguntasHistorico = [
  Pergunta('doencas', 'Doenças que já tem (ex.: diabetes, pressão alta)'),
  Pergunta('remedios', 'Remédios de uso contínuo'),
  Pergunta('alergias', 'Alergias'),
  Pergunta('tratamentos', 'Já fez cirurgia ou tratamento para este problema?'),
];

/// Linhas "- pergunta resposta" apenas do que foi preenchido.
String _bloco(
    String titulo, List<Pergunta> perguntas, Map<String, String> respostas) {
  final linhas = [
    for (final p in perguntas)
      if ((respostas[p.id] ?? '').trim().isNotEmpty)
        '- ${p.texto} ${respostas[p.id]!.trim()}',
  ];
  return linhas.isEmpty ? '' : '\n\n$titulo:\n${linhas.join('\n')}';
}

String montarQueixa(
    String queixa, String especialidade, Map<String, String> respostas) {
  return queixa.trim() +
      _bloco('Sobre o sintoma', perguntasDaEspecialidade(especialidade),
          respostas) +
      _bloco('Histórico de saúde', perguntasHistorico, respostas);
}

class PerguntasAdicionais extends StatelessWidget {
  final String especialidade;
  final Map<String, String> respostas;
  final VoidCallback onChanged;

  const PerguntasAdicionais({
    super.key,
    required this.especialidade,
    required this.respostas,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    const titulo = TextStyle(fontSize: 14, fontWeight: FontWeight.bold);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final p in perguntasDaEspecialidade(especialidade)) ...[
          const SizedBox(height: 16),
          Text(p.texto, style: titulo),
          Wrap(
            spacing: 8,
            children: [
              for (final opcao in p.opcoes)
                ChoiceChip(
                  label: Text(opcao),
                  selected: respostas[p.id] == opcao,
                  materialTapTargetSize: MaterialTapTargetSize.padded,
                  onSelected: (marcado) {
                    respostas[p.id] = marcado ? opcao : '';
                    onChanged();
                  },
                ),
            ],
          ),
        ],
        const SizedBox(height: 20),
        const Text('Seu histórico de saúde (opcional)', style: titulo),
        for (final p in perguntasHistorico) ...[
          const SizedBox(height: 12),
          Text(p.texto, style: const TextStyle(fontSize: 13)),
          const SizedBox(height: 4),
          TextFormField(
            key: ValueKey('historico-${p.id}'),
            initialValue: respostas[p.id],
            maxLength: 120,
            decoration: const InputDecoration(
              border: OutlineInputBorder(),
              counterText: '',
            ),
            onChanged: (valor) => respostas[p.id] = valor,
          ),
        ],
      ],
    );
  }
}
