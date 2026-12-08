# Relatório de Testes — TriaSUS

> Sistema de Pré-Triagem e Qualificação Documental para Encaminhamentos nas UBSs de Americana.

| | |
|---|---|
| **Data da execução** | 07/12/2026 |
| **Versão testada** | commit `edee234` (branch `main`) |
| **Ambiente** | Windows 10, Java 21 (OpenJDK 21.0.13), Maven 3.10.2, Node.js 26.13.1, npm 11.20.0, Flutter 3.47.9 / Dart 3.13.7 |
| **Execução dos testes** | Feita com auxílio de IA (Claude) — ver [prompt-ia.md](prompt-ia.md) |

## 1. Resumo

| Camada | Ferramenta | Testes | Passaram | Falharam | Resultado |
|---|---|:-:|:-:|:-:|:-:|
| Backend (Java / Spring Boot) | JUnit 5 + Hibernate Validator | 4 | 4 | 0 | ✅ |
| App mobile (Flutter) — execução padrão | `flutter test` | 19 | 19 | 0 | ✅ |
| App mobile (Flutter) — com demo de OTP ligada | `flutter test --dart-define=TRIASUS_DEMO_CONTACT_OTP=true` | 20 | 20 | 0 | ✅ |
| Painel web (Angular) | — | 0 | — | — | ⚠️ sem testes automatizados (ver seção 7) |

Verificações complementares (não são testes de comportamento): análise estática do Flutter sem problemas, e o painel Angular compila nos modos normal e demo (seção 4).

## 2. Backend — testes unitários

Arquivo: `backend/src/test/java/br/gov/sp/americana/triasus/TriasusUnitTests.java` · Comando: `cd backend; mvn test` · Tempo total: 0,593 s

| ID | Requisito | Teste | Entrada | Resultado esperado | Resultado | Tempo |
|---|---|---|---|---|:-:|:-:|
| CT-BE-01 | RNF05 | Valores dos enums de domínio (`deveValidarEnumsDoDominio`) | `PrioridadeOficial.MEDIA`, `SolicitacaoStatus.APTO_REGULACAO`, `OrigemAfericao.ACOLHIMENTO_UBS` | Nomes dos enums idênticos aos valores aceitos pelo banco (`MEDIA`, `APTO_REGULACAO`, `ACOLHIMENTO_UBS`) | ✅ Passou | 4 ms |
| CT-BE-02 | RF04 | Sinal vital válido é aceito (`deveValidarSinalVitalComFormatoValido`) | Origem `ACOLHIMENTO_UBS`, pressão `120x80`, FC 76, temperatura 36,5, glicemia 98, saturação 98 | Nenhuma violação de validação | ✅ Passou | 147 ms |
| CT-BE-03 | RF04 | Pressão arterial fora do padrão é rejeitada (`deveRejeitarPressaoArterialForaDoPadrao`) | Mesmos dados, com pressão `120X80` (X maiúsculo) | Pelo menos uma violação de validação (formato NNNxNN) | ✅ Passou | 22 ms |
| CT-BE-04 | RF05 | Aprovação exige prioridade oficial (`deveExigirPrioridadeOficialNaAprovacao`) | `AprovarSolicitacaoDTO(null, "Obs")` | Pelo menos uma violação (prioridade oficial obrigatória) | ✅ Passou | 6 ms |

## 3. App mobile (Flutter)

Arquivos em `mobile-app/test/` · Comando: `cd mobile-app; flutter test`

| ID | Requisito | Arquivo | Teste | Entrada | Resultado esperado | Resultado | Tempo |
|---|---|---|---|---|---|:-:|:-:|
| CT-MB-01 | RF08 | `unit/status_translation_test.dart` | Status da solicitação em linguagem simples | Quatro solicitações com status `RASCUNHO`, `EM_CONFERENCIA_UBS`, `PENDENCIA_DOCUMENTAL`, `APTO_REGULACAO` | Textos “Rascunho”, “Em conferência na UBS”, “Pendência de documento”, “Apto para regulação”; etapas 1, 2, 2 e 3; progresso 100% no apto | ✅ Passou | 28 ms |
| CT-MB-02 | RF01 | `unit/validators_test.dart` | CPF válido (com e sem máscara) | `39053344705` e `390.533.447-05` | Ambos aceitos | ✅ Passou | 23 ms |
| CT-MB-03 | RF01 | `unit/validators_test.dart` | CPF inválido é rejeitado | `11111111111`, `00000000000`, `12345678900`, `39053344799`, `123` | Todos rejeitados | ✅ Passou | 3 ms |
| CT-MB-04 | RF01 | `unit/validators_test.dart` | CNS com exatamente 15 dígitos | 15 dígitos válido; 14 dígitos, 16 dígitos e texto com letras | Só o de 15 dígitos numéricos é aceito | ✅ Passou | 3 ms |
| CT-MB-05 | RF01 | `unit/validators_test.dart` | Data de nascimento válida e conversão ISO | `14/03/1958`; `31/02/1990`; `15/13/1980`; `01/01/2999` | Só a primeira é aceita (dia, mês e data futura inválidos); `14/03/1958` vira `1958-03-14` | ✅ Passou | 8 ms |
| CT-MB-06 | RNF04 | `unit/validators_test.dart` | Formatação do tamanho de arquivo | 500, 1024, 1468006 e 5242880 bytes | “500 B”, “1 KB”, “1,4 MB”, “5,0 MB” | ✅ Passou | 3 ms |
| CT-MB-07 | RNF04 / RF03 | `unit/validators_test.dart` | Extensões de arquivo aceitas | `.pdf`, `.jpg`, `.png`; `.docx`, `.exe` | PDF, JPG e PNG aceitos; DOCX e EXE recusados | ✅ Passou | 4 ms |
| CT-MB-08 | RNF04 | `unit/validators_test.dart` | Limite de 5 MB no envio | PDF temporário de 5,5 MB (5.767.168 bytes) | Envio recusado com mensagem citando “5 MB”; arquivo temporário apagado ao final | ✅ Passou | 150 ms |
| CT-MB-09 | RF02 / RF03 | `widget/checklist_widget_test.dart` | Tela do checklist mostra itens do protocolo e dica | Tela `ChecklistScreen` com serviços simulados (mock) | Aparecem o título “Checklist de documentos”, a “Dica rápida:” e o botão “Revisar e enviar para UBS” | ✅ Passou | 1.46 s |
| CT-MB-10 | RF03 | `widget/checklist_widget_test.dart` | Contador de progresso ignora documentos rejeitados | Checklist da solicitação 1 do mock (inclui documento rejeitado) | Contador exibe “2 de 3 anexados”: o rejeitado não conta (regressão da correção do Codex) | ✅ Passou | 161 ms |
| CT-MB-11 | RF03 | `widget/checklist_widget_test.dart` | Envio bloqueado com item obrigatório faltando | Solicitação 1 do mock, com item obrigatório faltando | Botão “Revisar e enviar para UBS” desabilitado e aviso “Falta 1 documento para continuar” | ✅ Passou | 140 ms |
| CT-MB-12 | RF01 / RNF03 | `widget/login_widget_test.dart` | Tela de login renderiza os componentes | Tela de login do cidadão recém-aberta | Aparecem “Entrar na sua conta”, abas CPF e Cartão SUS, campos “Número do CPF” e “Data de Nascimento”, botões “Entrar” e “Entrar com gov.br” (marcado “em breve”) | ✅ Passou | 1.35 s |
| CT-MB-13 | RF01 | `widget/login_widget_test.dart` | Alternância CPF ↔ Cartão SUS | Toque na aba “Cartão SUS” | Campo passa a mostrar “Número do Cartão SUS (15 dígitos)” | ✅ Passou | 485 ms |
| CT-MB-14 | RF01 | `widget/login_widget_test.dart` | Login com campos vazios é bloqueado | Toque em “Entrar” sem preencher nada | Mensagens “Informe o seu CPF.” e “Informe sua data de nascimento.” exibidas; envio bloqueado | ✅ Passou | 231 ms |
| CT-MB-15 | Demo OTP | `widget/login_widget_test.dart` | Demo de código desligada por padrão *(só na execução padrão)* | Login com contato ainda não validado, sem a flag de demo | Aparece “Confirme seu WhatsApp” e “Confirmar e Continuar”; o código fictício e o campo de código não aparecem | ✅ Passou | 452 ms |
| CT-MB-16 | Demo OTP | `widget/login_widget_test.dart` | Código incorreto na demo *(só com a demo ligada)* | Flag ligada; login com CPF de teste e data `14/03/1958`; código `000000` | Mensagem “Código incorreto. Tente novamente.”; não vai para a tela inicial; nenhuma chamada de validação de contato ao servidor | ✅ Passou | 504 ms |
| CT-MB-17 | Demo OTP | `widget/login_widget_test.dart` | Código correto na demo *(só com a demo ligada)* | Flag ligada; mesmo login; código `123456` | Vai para a tela inicial local com o aviso “contato não validado no servidor”; nenhuma chamada de validação ao servidor | ✅ Passou | 501 ms |
| CT-MB-18 | RNF04 | `unit/validators_test.dart` | Upload no navegador: PDF dentro do limite é aceito | PDF de 1 KB (bytes) com nome `laudo.pdf` | Bytes devolvidos sem alteração (mesmo objeto) | ✅ Passou | 3 ms |
| CT-MB-19 | RNF04 / RF03 | `unit/validators_test.dart` | Upload no navegador: extensão não suportada é recusada | 10 bytes com nome `arquivo.exe` | Erro “Formato não suportado” | ✅ Passou | 2 ms |
| CT-MB-20 | RNF04 | `unit/validators_test.dart` | Upload no navegador: acima de 5 MB é recusado | Imagem `foto.jpg` com 5 MB + 1 byte | Erro citando o limite de “5 MB” | ✅ Passou | 2 ms |
| CT-MB-21 | Geral | `widget_test.dart` | App inicia sem erro (smoke test) | `TriaSusApp` montado no testador | Widget raiz renderizado | ✅ Passou | 520 ms |

> Os testes da demo de OTP dependem da flag `TRIASUS_DEMO_CONTACT_OTP` (o arquivo de teste escolhe o caso por `if/else`): com a flag **desligada** roda o teste “sem flag”; com ela **ligada** rodam os dois testes de código incorreto/correto. Por isso são 19 testes na execução padrão e 20 com a demo ligada. Os tempos acima vêm da execução padrão (ou da execução com demo, quando o teste só existe nela).

## 4. Verificações de build e análise estática

| Verificação | Comando | Resultado |
|---|---|:-:|
| Compilação e testes do backend | `cd backend; mvn clean test` | ✅ BUILD SUCCESS |
| Análise estática do Flutter | `cd mobile-app; flutter analyze` | ✅ No issues found |
| Build do painel web (produção) | `cd frontend-web; npm run build` | ✅ Gerado (≈ 478,9 kB) |
| Build do painel web (demo) | `cd frontend-web; npm run build:demo` | ✅ Gerado |

## 5. Histórico das execuções

| Rodada | Versão | Resultado | Observação |
|---|---|---|---|
| 1 | `10c668b` (`main` do GitHub, 03/12) | Flutter: 14 testes, **12 passaram e 2 falharam** | Falharam: “Botão Revisar e enviar deve estar DESABILITADO…” (checklist) e “Deve bloquear envio e exibir validação com campos vazios” (login). Backend e builds já passavam. |
| 2 | `4163084` (correções do Codex aplicadas) | Todos passaram (16 padrão / 17 com demo) | O contador do checklist passou a ignorar documentos rejeitados e o teste de login foi ajustado. |
| 3 | `edee234` (upload de documentos no navegador) | Flutter: todos passaram (19 padrão / 20 com demo) | Correção do erro “Unsupported operation: _Namespace” ao anexar documento na versão web do app e 3 testes unitários novos (validação por bytes). A primeira execução desta rodada falhou de forma intermitente; repetindo, passou (ver seção 8). |

## 6. Verificação manual: anexar documento no navegador

Esta verificação **não é um teste automatizado**. Foi feita à mão, uma vez, para conferir a correção do envio de documentos na versão web do app.

| Item | Detalhe |
|---|---|
| **Ambiente** | App web compilado e servido em `http://127.0.0.1:4200`, API Spring Boot local (porta 8081) e PostgreSQL local. Dados de teste do seed e telefone fictício. |
| **Fluxo** | Login do cidadão de teste → confirmação de contato → pré-triagem (6 passos) → checklist de documentos → “Selecionar arquivo PDF” no item “Exame prévio” |
| **Antes da correção** | A mensagem “Unsupported operation: _Namespace” aparecia ao anexar. |
| **Depois da correção** | `POST /api/solicitacoes/1/documentos` respondeu **HTTP 201**; a tela mostrou “laudo-teste.pdf (193 B)”, o item como “Anexado” e o contador “1 de 4 anexados”. |
| **Limite desta verificação** | A janela de seleção de arquivos do sistema operacional foi **simulada por script** (um PDF de 193 bytes entregue no lugar), porque a automação não opera essa janela. O resto do fluxo foi o app real. |
| **Não verificado** | Foto pela câmera no navegador, reenvio de documento por pendência no navegador e envio acima de 5 MB no navegador (este só tem teste unitário). |


## 7. Limitações e o que não foi testado

- **Painel web (Angular) não tem testes automatizados.** Só se verificou que ele compila. Não há testes de componente nem de tela.
- **Backend: apenas testes unitários** de enums e validações de DTO. Não há testes de integração dos endpoints REST com o PostgreSQL (cadastro, devolução por pendência, exportação para o SISREG etc.).
- **Não há testes ponta a ponta** (app ↔ API ↔ banco) automatizados.
- Os testes de widget do Flutter usam serviços simulados (*mock*), não a API real.
- **Execuções intermitentes no Flutter.** Neste PC (Windows, com outros processos pesados rodando), a primeira execução de `flutter test` depois de alterar código falhou várias vezes com “did not complete” ou erro ao carregar um arquivo de teste. Repetir a execução resolveu em todos os casos observados, e os resultados deste relatório são os da execução que passou. A causa exata não foi identificada (suspeita: tempo limite na compilação a frio).
- O envio de documentos no navegador tem teste automatizado só da validação por bytes (extensão e 5 MB). O fluxo completo foi verificado manualmente (seção 6), não por teste automatizado.
- A demonstração de OTP é local e não valida contato no servidor; os testes cobrem só esse comportamento simulado.

## 8. Como reproduzir

```powershell
cd backend;      mvn test
cd mobile-app;   flutter pub get; flutter analyze; flutter test
cd mobile-app;   flutter test --dart-define=TRIASUS_DEMO_CONTACT_OTP=true
cd frontend-web; npm install; npm run build; npm run build:demo
```
