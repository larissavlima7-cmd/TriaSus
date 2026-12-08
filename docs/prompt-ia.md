# Declaração de Uso de IA — TriaSUS

Este documento registra como ferramentas de inteligência artificial foram utilizadas na etapa de testes e entrega do projeto, incluindo o prompt empregado. O resultado dos testes está em [relatorio-de-testes.md](relatorio-de-testes.md).

## 1. Ferramentas utilizadas

| Ferramenta | Uso |
|---|---|
| **Claude** (Claude Code, Anthropic) | Execução dos testes e das verificações de build, organização dos resultados e redação do relatório de testes. Também apoiou a configuração de publicação (Render e Vercel), a limpeza da estrutura do repositório e a correção do envio de documentos na versão web do app. |
| **Codex** (OpenAI) | Apoio ao desenvolvimento do sistema e à revisão final do código, incluindo a demonstração de confirmação por código (OTP) e correções que fizeram os testes do app passarem. |

## 2. Escopo do uso na etapa de testes

**A IA fez:**

- Executou os testes que já existiam no repositório e registrou o resultado de cada caso.
- Reuniu os resultados em relatório: resumo por camada, tabela de casos de teste, histórico das rodadas (inclusive falhas), limitações e instruções de reprodução.
- Escreveu 3 testes unitários novos, para a validação de arquivos no navegador, junto da correção que os motivou.

**A IA não fez:**

- Não alterou testes existentes para fazê-los passar.
- Não criou testes para o painel web nem testes de integração com o banco. Essas lacunas estão descritas na seção “Limitações” do relatório.

## 3. Prompt utilizado

> O texto abaixo é a versão organizada do pedido feito à IA durante a sessão de trabalho.

```
Contexto: projeto TriaSUS (backend Java/Spring Boot, painel web Angular e
aplicativo Flutter), com testes automatizados já existentes.

Tarefa:
1. Execute os testes do projeto (backend, app mobile e painel web) e as
   verificações de build.
2. Gere um relatório de testes em Markdown dentro de docs/, contendo:
   - identificação (data, versão do código, ambiente e ferramentas);
   - resumo por camada (total, aprovados e reprovados);
   - tabela de casos de teste: ID, requisito relacionado, o que foi testado,
     entrada, resultado esperado e resultado obtido;
   - histórico das rodadas de execução, inclusive falhas, se houver;
   - limitações: o que não foi testado;
   - como reproduzir os testes.
3. Registre no repositório o prompt utilizado e a declaração de uso de IA.

Regras:
- Use apenas resultados reais da execução; não invente testes nem resultados.
- Se uma camada não tiver testes automatizados, informe isso claramente.
- Não altere a estrutura do código nem os testes existentes.
```

## 4. Prompts do desenvolvimento do projeto

Os prompts usados com o Codex para construir o sistema (backend, autenticação, painel web e aplicativo) estavam no arquivo `prompts.md`, removido do repositório depois. Eles continuam no histórico do git:

```powershell
git show f90aff8:prompts.md
```
