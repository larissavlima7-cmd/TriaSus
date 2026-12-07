# Uso de IA nos testes — TriaSUS

Este documento declara como a IA foi usada na etapa de testes e registra o prompt utilizado. O resultado dos testes está em [relatorio-de-testes.md](relatorio-de-testes.md).

## 1. Ferramentas de IA utilizadas

| Ferramenta | Para que foi usada |
|---|---|
| **Claude** (Claude Code, Anthropic) | Atualizar o projeto a partir do GitHub, **executar** os testes e as verificações de build, **organizar** o resultado e **redigir** o relatório de testes. |
| **Codex** (OpenAI) | Desenvolvimento do projeto e revisão final de código: a demo de confirmação por código (OTP) e as correções que fizeram os testes do app Flutter passarem (contador do checklist e validação do login). |

## 2. O que a IA fez e o que não fez nesta etapa

- ✅ Executou os testes que **já existiam** no repositório e registrou o resultado de cada um.
- ✅ Montou o relatório (resumo, tabela por teste, histórico das rodadas, limitações, como reproduzir).
- ✅ Registrou também a rodada em que 2 testes falharam, antes das correções.
- ❌ **Não criou testes novos** nesta etapa. Onde não há teste (painel web Angular, integração com PostgreSQL, ponta a ponta), o relatório diz isso na seção “Limitações”.
- ❌ Não alterou código do sistema para fazer teste passar. As correções vieram do trabalho anterior do Codex, já versionado.

## 3. Prompt utilizado (Claude)

> **Nota:** o texto abaixo é o pedido feito à IA, reescrito de forma organizada a partir da conversa. O pedido original foi dito de modo mais informal, com o mesmo conteúdo.

```
Contexto: este é o projeto TriaSUS (backend Java/Spring Boot, painel web Angular,
app Flutter). Meu professor permitiu usar IA para fazer os testes, mas exige um
relatório de testes bem organizado, mostrando qual teste foi feito, e que eu
registre o prompt usado.

Tarefa:
1. Execute os testes do projeto (backend, app mobile e painel web) e as
   verificações de build.
2. Gere um relatório de testes em Markdown dentro de docs/, com:
   - identificação (data, versão do código, ambiente e ferramentas);
   - resumo por camada (quantos testes, quantos passaram e quantos falharam);
   - uma tabela com cada teste: ID, requisito relacionado, o que foi testado,
     entrada, resultado esperado, resultado obtido e tempo;
   - histórico das rodadas, inclusive falhas, se houver;
   - limitações: o que NÃO foi testado;
   - como reproduzir os testes.
3. Crie também um documento com o prompt usado e a declaração de uso de IA.

Regras:
- Use apenas resultados reais da execução; não invente testes nem resultados.
- Se uma camada não tiver testes automatizados, diga isso claramente.
- Não altere a estrutura do código nem os testes existentes.
```

## 4. Prompts do desenvolvimento do projeto

Os prompts usados com o Codex para construir o sistema (etapas de backend, autenticação, painel web e app) ficaram no arquivo `prompts.md`, que foi removido do repositório depois. Eles continuam no histórico do git:

```powershell
git show f90aff8:prompts.md
```
