# Relatório de Testes — TriaSUS

> Sistema de Pré-Triagem e Qualificação Documental para Encaminhamentos nas UBSs de Americana.

| | |
|---|---|
| **Data da execução** | 07/12/2026 |
| **Versão testada** | commit `4163084` (branch `main`), sem alterações de código além da limpeza de arquivos soltos |
| **Ambiente** | Windows 10, Java 21 (OpenJDK 21.0.13), Maven 3.10.2, Node.js 26.13.1, npm 11.20.0, Flutter 3.47.9 / Dart 3.13.7 |
| **Execução dos testes** | Feita com auxílio de IA (Claude) — ver [prompt-ia.md](prompt-ia.md) |

## 1. Resumo

| Camada | Ferramenta | Testes | Passaram | Falharam | Resultado |
|---|---|:-:|:-:|:-:|:-:|
| Backend (Java / Spring Boot) | JUnit 5 + Hibernate Validator | 4 | 4 | 0 | ✅ |
| App mobile (Flutter) — execução padrão | `flutter test` | 16 | 16 | 0 | ✅ |
| App mobile (Flutter) — com demo de OTP ligada | `flutter test --dart-define=TRIASUS_DEMO_CONTACT_OTP=true` | 17 | 17 | 0 | ✅ |
| Painel web (Angular) | — | 0 | — | — | ⚠️ sem testes automatizados (ver seção 6) |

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
| CT-MB-01 | RF08 | `unit/status_translation_test.dart` | Status da solicitação em linguagem simples | Quatro solicitações com status `RASCUNHO`, `EM_CONFERENCIA_UBS`, `PENDENCIA_DOCUMENTAL`, `APTO_REGULACAO` | Textos “Rascunho”, “Em conferência na UBS”, “Pendência de documento”, “Apto para regulação”; etapas 1, 2, 2 e 3; progresso 100% no apto | ✅ Passou | 31 ms |
| CT-MB-02 | RF01 | `unit/validators_test.dart` | CPF válido (com e sem máscara) | `39053344705` e `390.533.447-05` | Ambos aceitos | ✅ Passou | 23 ms |
| CT-MB-03 | RF01 | `unit/validators_test.dart` | CPF inválido é rejeitado | `11111111111`, `00000000000`, `12345678900`, `39053344799`, `123` | Todos rejeitados | ✅ Passou | 2 ms |
| CT-MB-04 | RF01 | `unit/validators_test.dart` | CNS com exatamente 15 dígitos | 15 dígitos válido; 14 dígitos, 16 dígitos e texto com letras | Só o de 15 dígitos numéricos é aceito | ✅ Passou | 2 ms |
| CT-MB-05 | RF01 | `unit/validators_test.dart` | Data de nascimento válida e conversão ISO | `14/03/1958`; `31/02/1990`; `15/13/1980`; `01/01/2999` | Só a primeira é aceita (dia, mês e data futura inválidos); `14/03/1958` vira `1958-03-14` | ✅ Passou | 7 ms |
| CT-MB-06 | RNF04 | `unit/validators_test.dart` | Formatação do tamanho de arquivo | 500, 1024, 1468006 e 5242880 bytes | “500 B”, “1 KB”, “1,4 MB”, “5,0 MB” | ✅ Passou | 4 ms |
| CT-MB-07 | RNF04 / RF03 | `unit/validators_test.dart` | Extensões de arquivo aceitas | `.pdf`, `.jpg`, `.png`; `.docx`, `.exe` | PDF, JPG e PNG aceitos; DOCX e EXE recusados | ✅ Passou | 2 ms |
| CT-MB-08 | RNF04 | `unit/validators_test.dart` | Limite de 5 MB no envio | PDF temporário de 5,5 MB (5.767.168 bytes) | Envio recusado com mensagem citando “5 MB”; arquivo temporário apagado ao final | ✅ Passou | 151 ms |
| CT-MB-09 | RF02 / RF03 | `widget/checklist_widget_test.dart` | Tela do checklist mostra itens do protocolo e dica | Tela `ChecklistScreen` com serviços simulados (mock) | Aparecem o título “Checklist de documentos”, a “Dica rápida:” e o botão “Revisar e enviar para UBS” | ✅ Passou | 1.11 s |
| CT-MB-10 | RF03 | `widget/checklist_widget_test.dart` | Contador de progresso ignora documentos rejeitados | Checklist da solicitação 1 do mock (inclui documento rejeitado) | Contador exibe “2 de 3 anexados”: o rejeitado não conta (regressão da correção do Codex) | ✅ Passou | 136 ms |
| CT-MB-11 | RF03 | `widget/checklist_widget_test.dart` | Envio bloqueado com item obrigatório faltando | Solicitação 1 do mock, com item obrigatório faltando | Botão “Revisar e enviar para UBS” desabilitado e aviso “Falta 1 documento para continuar” | ✅ Passou | 114 ms |
| CT-MB-12 | RF01 / RNF03 | `widget/login_widget_test.dart` | Tela de login renderiza os componentes | Tela de login do cidadão recém-aberta | Aparecem “Entrar na sua conta”, abas CPF e Cartão SUS, campos “Número do CPF” e “Data de Nascimento”, botões “Entrar” e “Entrar com gov.br” (marcado “em breve”) | ✅ Passou | 1.31 s |
| CT-MB-13 | RF01 | `widget/login_widget_test.dart` | Alternância CPF ↔ Cartão SUS | Toque na aba “Cartão SUS” | Campo passa a mostrar “Número do Cartão SUS (15 dígitos)” | ✅ Passou | 383 ms |
| CT-MB-14 | RF01 | `widget/login_widget_test.dart` | Login com campos vazios é bloqueado | Toque em “Entrar” sem preencher nada | Mensagens “Informe o seu CPF.” e “Informe sua data de nascimento.” exibidas; envio bloqueado | ✅ Passou | 219 ms |
| CT-MB-15 | Demo OTP | `widget/login_widget_test.dart` | Demo de código desligada por padrão *(só na execução padrão)* | Login com contato ainda não validado, sem a flag de demo | Aparece “Confirme seu WhatsApp” e “Confirmar e Continuar”; o código fictício e o campo de código não aparecem | ✅ Passou | 392 ms |
| CT-MB-16 | Demo OTP | `widget/login_widget_test.dart` | Código incorreto na demo *(só com a demo ligada)* | Flag ligada; login com CPF de teste e data `14/03/1958`; código `000000` | Mensagem “Código incorreto. Tente novamente.”; não vai para a tela inicial; nenhuma chamada de validação de contato ao servidor | ✅ Passou | 455 ms |
| CT-MB-17 | Demo OTP | `widget/login_widget_test.dart` | Código correto na demo *(só com a demo ligada)* | Flag ligada; mesmo login; código `123456` | Vai para a tela inicial local com o aviso “contato não validado no servidor”; nenhuma chamada de validação ao servidor | ✅ Passou | 459 ms |
| CT-MB-18 | Geral | `widget_test.dart` | App inicia sem erro (smoke test) | `TriaSusApp` montado no testador | Widget raiz renderizado | ✅ Passou | 511 ms |

> Os testes da demo de OTP dependem da flag `TRIASUS_DEMO_CONTACT_OTP` (o arquivo de teste escolhe o caso por `if/else`): com a flag **desligada** roda o teste “sem flag”; com ela **ligada** rodam os dois testes de código incorreto/correto. Por isso são 16 testes na execução padrão e 17 com a demo ligada. Os tempos acima vêm da execução padrão (ou da execução com demo, quando o teste só existe nela).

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

## 6. Limitações e o que não foi testado

- **Painel web (Angular) não tem testes automatizados.** Só se verificou que ele compila. Não há testes de componente nem de tela.
- **Backend: apenas testes unitários** de enums e validações de DTO. Não há testes de integração dos endpoints REST com o PostgreSQL (cadastro, devolução por pendência, exportação para o SISREG etc.).
- **Não há testes ponta a ponta** (app ↔ API ↔ banco) automatizados.
- Os testes de widget do Flutter usam serviços simulados (*mock*), não a API real.
- A demonstração de OTP é local e não valida contato no servidor; os testes cobrem só esse comportamento simulado.

## 7. Como reproduzir

```powershell
cd backend;      mvn test
cd mobile-app;   flutter pub get; flutter analyze; flutter test
cd mobile-app;   flutter test --dart-define=TRIASUS_DEMO_CONTACT_OTP=true
cd frontend-web; npm install; npm run build; npm run build:demo
```
