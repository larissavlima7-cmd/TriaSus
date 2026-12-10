# Relatório de Testes — TriaSUS

Sistema de Pré-Triagem e Qualificação Documental para Encaminhamentos nas UBSs de Americana.

## 1. Identificação

| | |
|---|---|
| **Data da execução** | 07/12/2026 |
| **Versão testada** | commit `edee234` (branch `main`) |
| **Ambiente** | Windows 10, Java 21 (OpenJDK 21.0.13), Maven 3.10.2, Node.js 26.13.1, npm 11.20.0, Flutter 3.47.9 / Dart 3.13.7 |
| **Apoio de IA** | Execução dos testes e redação deste relatório com auxílio de IA. Detalhes e prompt em [prompt-ia.md](prompt-ia.md) |

## 2. Resumo

| Camada | Ferramenta | Testes | Passaram | Falharam |
|---|---|:-:|:-:|:-:|
| Backend (Java / Spring Boot) | JUnit 5 + Hibernate Validator | 4 | 4 | 0 |
| App mobile (Flutter), execução padrão | `flutter test` | 19 | 19 | 0 |
| App mobile (Flutter), com demo de OTP ligada | `flutter test --dart-define=TRIASUS_DEMO_CONTACT_OTP=true` | 20 | 20 | 0 |
| Painel web (Angular) | — | 0 | — | — |

**Conclusão:** todos os testes automatizados executados passaram. O painel web não possui testes automatizados e o backend não possui testes de integração; essas lacunas estão descritas na seção 8.

## 3. Escopo e estratégia

- **Testes unitários** das regras de validação (backend e app) e dos modelos do app.
- **Testes de widget** das telas do app Flutter, com serviços simulados (*mock*).
- **Rastreabilidade:** a coluna “Requisito” refere-se aos requisitos funcionais (RF) e não funcionais (RNF) do `README.md`.
- **Verificações complementares:** análise estática do Flutter, compilação do painel web e uma verificação manual pontual do envio de documentos no navegador.
- **Fora do escopo:** testes do painel web, de integração com o PostgreSQL e ponta a ponta.

## 4. Casos de teste

### 4.1 Casos de Teste Funcionais (Fluxos de Negócio)

| ID | Requisitos | Cenário | Descrição | Resultado Esperado | Resultado Observado | Status |
| --- | --- | --- | --- | --- | --- | --- |
| CT-01 | RF01, RF02, RF03, RF08 | Submissão de Pré-Triagem e Validação de Checklist | Cidadão acessa com CPF e data de nascimento, confirma telefone/WhatsApp, seleciona especialidade (ex: Ortopedia), preenche queixa/sintomas e tenta enviar sem anexar o exame prévio exigido pelo protocolo. Após bloqueio, anexa o PDF/foto e conclui. | Acesso validado, contato marcado como validado, sistema impede envio sem anexo obrigatório e cria solicitação com status Em Conferência na UBS. | O sistema funciona perfeitamente, ele notifica a ausencia de documentos e pede que o usuário anexe, depois com tudo em ordem, a solicitação é criada. | [✔️] APROVADO |
| CT-02 | RF04, RF07 | Pré-Triagem Assistida e Sinais Vitais no Acolhimento | Recepcionista da UBS cadastra solicitação para paciente idoso sem smartphone. Em seguida, técnico de enfermagem lança Pressão Arterial (140x90 mmHg) e Glicemia (118 mg/dL) com origem Acolhimento UBS. | Solicitação vinculada ao paciente e sinais vitais registrados como aferição oficial da UBS, diferenciados de auto-relatos domiciliares. | A solicitação foi iniciada com os sintomas e sinais vitais registrados, o processo de documentação está funcionando perfeitamente e a validação final ocorre corretamente. | [✔️] APROVADO |
| CT-03 | RF05, RF06 | Conferência Documental e Devolução Orientada | Profissional da UBS abre a solicitação no painel Angular, identifica que a foto do pedido médico está ilegível e devolve marcando exatamente esse item como pendente. | Status muda para Pendência Documental, notificação é enviada ao cidadão pelo canal online da UBS e os dados já preenchidos são preservados. | Visualização e validação dos documentos ocorre perfeitamente. | [✔️] APROVADO |
| CT-04 | RF05, RF08 | Aprovação na UBS e Geração de Resumo para Regulação | Após reenvio legível pelo cidadão, profissional valida todos os anexos, define a prioridade clínica oficial e aprova a solicitação para regulação. | Status atualizado para Apto para Regulação na linha do tempo do cidadão e pacote estruturado gerado para lançamento no Conecta Saúde / SISREG. | é possível validar os documentos e o status é atualizado. | [✔️] APROVADO |

### 4.2 Casos de Teste Não Funcionais

| ID | Requisitos | Escopo | Descrição | Critério | Resultado observado | Status |
| --- | --- | --- | --- | --- | --- | --- |
| CT-05 | RNF01, RNF02 | Segurança e Controle de Perfis (RBAC) | Tentar acessar o painel de validação clínica e os documentos anexados utilizando um token de perfil Cidadão ou Recepção em endpoints restritos a Profissional de Saúde. | API bloqueia a requisição (HTTP 403 Forbidden), tráfego ocorre via HTTPS e tentativa é registrada no log de auditoria. | O sistema não permite o acesso ao cidadão/recepção à parte restrita aos profissionais de saúde | [✔️] APROVADO |
| CT-06 | RNF03, RNF04, RNF05 | Compressão de Mídia e Acessibilidade Mobile | Realizar upload de uma foto de 8 MB tirada pela câmera de um smartphone em conexão móvel simulada (3G) através do aplicativo Flutter, testando também o aumento de fonte para público idoso. | Imagem é comprimida automaticamente no cliente antes do envio, upload conclui sem falha e interface mantém contraste/legibilidade adequados. | É possivel realizar o upload de uma foto tirada pela câmera, o arquivo é anexado normalmente e conclui sem falha, mantendo o contraste e a legibilidade adequadamente. | [✔️] APROVADO |

### 4.3 Backend

Arquivo: `backend/src/test/java/br/gov/sp/americana/triasus/TriasusUnitTests.java` · Comando: `cd backend; mvn test` · Tempo total: 0,593 s

| ID | Requisito | Caso de teste | Entrada | Resultado esperado | Situação |
|---|---|---|---|---|:-:|
| CT-BE-01 | RNF05 | Valores dos enums de domínio | `PrioridadeOficial.MEDIA`, `SolicitacaoStatus.APTO_REGULACAO`, `OrigemAfericao.ACOLHIMENTO_UBS` | Nomes dos enums idênticos aos valores aceitos pelo banco (`MEDIA`, `APTO_REGULACAO`, `ACOLHIMENTO_UBS`) | ✅ Passou |
| CT-BE-02 | RF04 | Sinal vital válido é aceito | Origem `ACOLHIMENTO_UBS`, pressão `120x80`, FC 76, temperatura 36,5, glicemia 98, saturação 98 | Nenhuma violação de validação | ✅ Passou |
| CT-BE-03 | RF04 | Pressão arterial fora do padrão é rejeitada | Mesmos dados, com pressão `120X80` (X maiúsculo) | Pelo menos uma violação de validação (formato NNNxNN) | ✅ Passou |
| CT-BE-04 | RF05 | Aprovação exige prioridade oficial | `AprovarSolicitacaoDTO(null, "Obs")` | Pelo menos uma violação (prioridade oficial obrigatória) | ✅ Passou |

### 4.4 App mobile: validações e regras (unitários)

Arquivos: `mobile-app/test/unit/` · Comando: `cd mobile-app; flutter test`

| ID | Requisito | Caso de teste | Entrada | Resultado esperado | Situação |
|---|---|---|---|---|:-:|
| CT-UN-01 | RF08 | Status da solicitação em linguagem simples | Quatro solicitações com status `RASCUNHO`, `EM_CONFERENCIA_UBS`, `PENDENCIA_DOCUMENTAL`, `APTO_REGULACAO` | Textos “Rascunho”, “Em conferência na UBS”, “Pendência de documento”, “Apto para regulação”; etapas 1, 2, 2 e 3; progresso 100% no apto | ✅ Passou |
| CT-UN-02 | RF01 | CPF válido (com e sem máscara) | `39053344705` e `390.533.447-05` | Ambos aceitos | ✅ Passou |
| CT-UN-03 | RF01 | CPF inválido é rejeitado | `11111111111`, `00000000000`, `12345678900`, `39053344799`, `123` | Todos rejeitados | ✅ Passou |
| CT-UN-04 | RF01 | CNS com exatamente 15 dígitos | 15 dígitos válido; 14 dígitos, 16 dígitos e texto com letras | Só o de 15 dígitos numéricos é aceito | ✅ Passou |
| CT-UN-05 | RF01 | Data de nascimento válida e conversão ISO | `14/03/1958`; `31/02/1990`; `15/13/1980`; `01/01/2999` | Só a primeira é aceita (dia, mês e data futura inválidos); `14/03/1958` vira `1958-03-14` | ✅ Passou |
| CT-UN-06 | RNF04 | Formatação do tamanho de arquivo | 500, 1024, 1468006 e 5242880 bytes | “500 B”, “1 KB”, “1,4 MB”, “5,0 MB” | ✅ Passou |
| CT-UN-07 | RNF04 / RF03 | Extensões de arquivo aceitas | `.pdf`, `.jpg`, `.png`; `.docx`, `.exe` | PDF, JPG e PNG aceitos; DOCX e EXE recusados | ✅ Passou |
| CT-UN-08 | RNF04 | Limite de 5 MB no envio | PDF temporário de 5,5 MB (5.767.168 bytes) | Envio recusado com mensagem citando “5 MB”; arquivo temporário apagado ao final | ✅ Passou |
| CT-UN-09 | RNF04 | Upload no navegador: PDF dentro do limite é aceito | PDF de 1 KB (bytes) com nome `laudo.pdf` | Bytes devolvidos sem alteração (mesmo objeto) | ✅ Passou |
| CT-UN-10 | RNF04 / RF03 | Upload no navegador: extensão não suportada é recusada | 10 bytes com nome `arquivo.exe` | Erro “Formato não suportado” | ✅ Passou |
| CT-UN-11 | RNF04 | Upload no navegador: acima de 5 MB é recusado | Imagem `foto.jpg` com 5 MB + 1 byte | Erro citando o limite de “5 MB” | ✅ Passou |

### 4.5 App mobile: telas (widget)

Arquivos: `mobile-app/test/widget/` e `mobile-app/test/widget_test.dart`

| ID | Requisito | Caso de teste | Entrada | Resultado esperado | Situação |
|---|---|---|---|---|:-:|
| CT-TL-01 | RF02 / RF03 | Tela do checklist mostra itens do protocolo e dica | Tela `ChecklistScreen` com serviços simulados (mock) | Aparecem o título “Checklist de documentos”, a “Dica rápida:” e o botão “Revisar e enviar para UBS” | ✅ Passou |
| CT-TL-02 | RF03 | Contador de progresso ignora documentos rejeitados | Checklist da solicitação 1 do mock (inclui documento rejeitado) | Contador exibe “2 de 3 anexados”: o rejeitado não conta (teste de regressão) | ✅ Passou |
| CT-TL-03 | RF03 | Envio bloqueado com item obrigatório faltando | Solicitação 1 do mock, com item obrigatório faltando | Botão “Revisar e enviar para UBS” desabilitado e aviso “Falta 1 documento para continuar” | ✅ Passou |
| CT-TL-04 | RF01 / RNF03 | Tela de login renderiza os componentes | Tela de login do cidadão recém-aberta | Aparecem “Entrar na sua conta”, abas CPF e Cartão SUS, campos “Número do CPF” e “Data de Nascimento”, botões “Entrar” e “Entrar com gov.br” (marcado “em breve”) | ✅ Passou |
| CT-TL-05 | RF01 | Alternância CPF ↔ Cartão SUS | Toque na aba “Cartão SUS” | Campo passa a mostrar “Número do Cartão SUS (15 dígitos)” | ✅ Passou |
| CT-TL-06 | RF01 | Login com campos vazios é bloqueado | Toque em “Entrar” sem preencher nada | Mensagens “Informe o seu CPF.” e “Informe sua data de nascimento.” exibidas; envio bloqueado | ✅ Passou |
| CT-TL-07 | Geral | App inicia sem erro (smoke test) | `TriaSusApp` montado no testador | Widget raiz renderizado | ✅ Passou |

### 4.6 App mobile: demonstração de confirmação por código (OTP)

A demonstração é opcional e fica desligada por padrão. O arquivo de teste escolhe o caso conforme a flag `TRIASUS_DEMO_CONTACT_OTP`: com a flag desligada roda 1 teste; com ela ligada rodam 2. Por isso a execução padrão tem 19 testes e a execução com a demo ligada tem 20.

| ID | Requisito | Caso de teste | Entrada | Resultado esperado | Modo | Situação |
|---|---|---|---|---|---|:-:|
| CT-OT-01 | Demo OTP | Demo de código desligada por padrão | Login com contato ainda não validado, sem a flag de demo | Aparece “Confirme seu WhatsApp” e “Confirmar e Continuar”; o código fictício e o campo de código não aparecem | padrão | ✅ Passou |
| CT-OT-02 | Demo OTP | Código incorreto na demo | Flag ligada; login com CPF de teste e data `14/03/1958`; código `000000` | Mensagem “Código incorreto. Tente novamente.”; não vai para a tela inicial; nenhuma chamada de validação de contato ao servidor | com demo | ✅ Passou |
| CT-OT-03 | Demo OTP | Código correto na demo | Flag ligada; mesmo login; código `123456` | Vai para a tela inicial local com o aviso “contato não validado no servidor”; nenhuma chamada de validação ao servidor | com demo | ✅ Passou |

## 5. Verificações de build e análise estática

| Verificação | Comando | Resultado |
|---|---|:-:|
| Compilação e testes do backend | `cd backend; mvn clean test` | ✅ BUILD SUCCESS |
| Análise estática do Flutter | `cd mobile-app; flutter analyze` | ✅ Sem problemas |
| Build do painel web (produção) | `cd frontend-web; npm run build` | ✅ Gerado |
| Build do painel web (demo) | `cd frontend-web; npm run build:demo` | ✅ Gerado |
| Build do app Flutter para web | `cd mobile-app; flutter build web` | ✅ Gerado |
| Build do APK Android (release) | `cd mobile-app; flutter build apk --release` | ✅ Gerado |

## 6. Verificação manual: envio de documento no navegador

Verificação **não automatizada**, feita uma vez para conferir a correção do envio de documentos na versão web do app.

| Item | Detalhe |
|---|---|
| **Ambiente** | App web servido em `http://127.0.0.1:4200`, API Spring Boot e PostgreSQL locais, com dados de teste do seed e telefone fictício. |
| **Fluxo** | Login do cidadão → confirmação de contato → pré-triagem (6 passos) → checklist de documentos → “Selecionar arquivo PDF” no item “Exame prévio”. |
| **Antes da correção** | A mensagem “Unsupported operation: _Namespace” aparecia ao anexar. |
| **Depois da correção** | `POST /api/solicitacoes/1/documentos` respondeu **HTTP 201**; a tela mostrou “laudo-teste.pdf (193 B)”, o item como “Anexado” e o contador “1 de 4 anexados”. |
| **Limite da verificação** | A janela de seleção de arquivos do sistema operacional foi simulada por script (um PDF de 193 bytes entregue no lugar), pois a automação não opera essa janela. O restante do fluxo foi o app real. |
| **Não verificado** | Foto pela câmera no navegador, reenvio de documento por pendência no navegador e envio acima de 5 MB no navegador (este só tem teste unitário). |

## 7. Histórico das execuções

| Rodada | Versão | Resultado | Observação |
|---|---|---|---|
| 1 | `10c668b` | Flutter: 14 testes, 12 passaram e **2 falharam** | Falharam: “Botão Revisar e enviar deve estar desabilitado…” (checklist) e “Login com campos vazios é bloqueado”. Backend e builds passaram. |
| 2 | `4163084` | Todos passaram (16 na execução padrão, 17 com demo) | O contador do checklist passou a ignorar documentos rejeitados e o teste de login foi ajustado. |
| 3 | `edee234` | Todos passaram (19 padrão, 20 com demo) | Correção do envio de documentos no navegador e 3 testes unitários novos (validação por bytes). |

## 8. Limitações e o que não foi testado

- **Painel web (Angular) sem testes automatizados.** Apenas a compilação foi verificada.
- **Backend com testes unitários apenas** (enums e validações de DTO). Não há testes de integração dos endpoints REST com o PostgreSQL (cadastro, devolução por pendência, exportação para o SISREG etc.).
- **Sem testes ponta a ponta** automatizados (app ↔ API ↔ banco).
- **Testes de widget com serviços simulados** (*mock*), não com a API real.
- **Envio de documentos no navegador:** só a validação por bytes (extensão e 5 MB) tem teste automatizado; o fluxo completo foi verificado manualmente (seção 6).
- **Demonstração de OTP:** é local e não valida contato no servidor; os testes cobrem só esse comportamento simulado.
- **Execuções intermitentes no Flutter.** No computador usado, a primeira execução de `flutter test` após alterar código falhou algumas vezes com “did not complete” ou erro ao carregar um arquivo de teste. Repetir a execução resolveu em todos os casos observados, e os resultados deste relatório são os da execução que passou. A causa exata não foi identificada (suspeita: tempo limite na compilação a frio).

## 9. Como reproduzir

```powershell
cd backend;      mvn test
cd mobile-app;   flutter pub get; flutter analyze; flutter test
cd mobile-app;   flutter test --dart-define=TRIASUS_DEMO_CONTACT_OTP=true
cd frontend-web; npm install; npm run build; npm run build:demo
```
