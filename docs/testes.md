# Testes do TriaSUS

Quais testes existem, como rodar e o que foi verificado. O detalhe de cada caso automatizado está no [relatório de testes](relatorio-de-testes.md).

Para preparar a máquina e o banco, siga o [INSTALL.md](../INSTALL.md).

## 1. Comandos

Os comandos são para **Windows (PowerShell)** e partem da **pasta raiz do projeto**.

### Backend (JUnit)

```powershell
cd backend; mvn test
```

Não precisa de banco de dados.

### App do cidadão (Flutter)

```powershell
cd mobile-app; flutter pub get; flutter analyze; flutter test
```

Com a demonstração de código por telefone ligada:

```powershell
cd mobile-app; flutter test --dart-define=TRIASUS_DEMO_CONTACT_OTP=true
```

Se a primeira execução falhar com “did not complete” logo após alterar o código, rode de novo.

### Painel web (Angular)

Não há testes automatizados. A verificação é a compilação:

```powershell
cd frontend-web; npm install; npm run build; npm run build:demo
```

## 2. O que os testes automatizados cobrem

| Camada | Quantidade | O que é testado |
|---|:-:|---|
| Backend | 4 | Valores dos enums, formato da pressão arterial e prioridade obrigatória na aprovação |
| App: regras | 11 | CPF, Cartão SUS, data de nascimento, status em linguagem simples, tipo e tamanho dos arquivos |
| App: telas | 7 | Login, checklist de documentos, bloqueio de envio incompleto e abertura do app |
| App: demonstração de código | 1 ou 2 | 1 teste com a demonstração desligada (padrão), 2 com ela ligada |

Total no app: **19** na execução padrão e **20** com a demonstração.

## 3. Última execução: 10/12/2026 (commit `a02039f`)

| Verificação | Resultado |
|---|:-:|
| `mvn test` | ✅ 4 de 4 |
| `flutter analyze` | ✅ Sem problemas |
| `flutter test` | ✅ 19 de 19 |
| `flutter test` com a demonstração | ✅ 20 de 20 |
| `npm run build` e `npm run build:demo` | ✅ Compilados |

### Verificação manual dos documentos e da conferência

Feita em 10/12/2026 na máquina local, com um banco temporário carregado do dump e dados de teste.

| Verificação | Como | Resultado |
|---|---|:-:|
| Enviar e reenviar um documento | Chamadas à API, com uma imagem PNG | ✅ Aceito |
| Baixar o documento como profissional | Chamada à API | ✅ Arquivo igual ao enviado |
| Tela “Conferência Documental” | Navegador | ✅ Listou o pedido enviado |
| Botão “Visualizar” | Navegador | ✅ Pré-visualização abriu, sem erros no console |

### Funções novas (commit `763a2b4`)

Feita em 10/12/2026 na máquina local, com banco temporário e dados de teste. A compilação do backend (com os 4 testes), `flutter analyze`, `flutter test` (19 de 19 e 20 de 20) e `npm run build` passaram.

| Verificação | Como | Resultado |
|---|---|:-:|
| Recepção não abre pedido, documento nem sinais vitais | Chamadas à API | ✅ Recusado (403) |
| Depois de liberado, não aceita novo envio nem troca de documento | Chamadas à API | ✅ Recusado (422) |
| Histórico de situações com data e hora | API, painel e app | ✅ |
| Perguntas por especialidade e histórico de saúde | Painel e app, no navegador | ✅ |
| Documento devolvido, motivo e aviso no sino | App, no navegador | ✅ |
| Reenvio do documento devolvido | App, no navegador, com imagem PNG | ✅ Voltou para conferência |
| Alto contraste e tamanho da fonte | Painel e app, no navegador | ✅ |

Não foi testado em celular Android. No site publicado, o fluxo completo não foi percorrido.

## 4. Roteiro manual

Para repetir o fluxo principal depois de uma mudança. Os acessos de teste estão no [INSTALL.md](../INSTALL.md#7-acessos-de-teste).

| Nº | Passo | Resultado esperado |
|:-:|---|---|
| 1 | No app, entrar como cidadão e criar uma pré-triagem | Checklist da especialidade aparece |
| 2 | Tentar enviar sem um documento obrigatório | Envio bloqueado |
| 3 | Anexar os documentos obrigatórios e enviar | Situação “Em conferência na UBS” |
| 4 | No painel, entrar como profissional e abrir **Conferência Documental** | Pedido aparece em “Para conferir” |
| 5 | Abrir o pedido e clicar em **Visualizar** | Documento é exibido |
| 6 | Devolver um documento por pendência, informando o motivo | Pedido passa para “Aguardando reenvio” |
| 7 | No app, reenviar o documento pendente | Pedido volta para “Para conferir” |
| 8 | Validar, definir a prioridade e liberar | Situação “Apto para regulação” |
| 9 | Reiniciar a API e clicar de novo em **Visualizar** | Documento continua abrindo |

## 5. O que não é testado

- O painel web não tem testes automatizados.
- O backend não tem testes de integração com o banco.
- Não há testes automatizados de ponta a ponta (app, API e banco).
