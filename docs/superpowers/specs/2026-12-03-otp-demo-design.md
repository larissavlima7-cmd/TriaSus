# Demonstracao local de confirmacao por codigo

## Intencao

Permitir demonstrar a experiencia de envio e confirmacao de telefone no app do cidadao e no cadastro assistido, sem integrar um provedor de mensagens nem alterar dados reais.

## Abordagem escolhida

Um modo de demonstracao isolado nos clientes mobile e web simula o envio e a confirmacao de um codigo fixo `123456`. O codigo e exibido na interface como codigo demonstrativo. O modo deve estar desligado em builds de producao e ser ativado explicitamente para demonstracoes locais.

Uma integracao OTP real no backend foi descartada para este escopo: nao ha provedor definido e a demonstracao nao entrara em producao. A confirmacao simulada nao chama endpoints de validacao, nao atualiza `contato_validado` e nao deve enviar cadastros ao backend.

## Objetivos

- Simular solicitacao de codigo, entrada, erro para codigo incorreto e sucesso para o codigo de demonstracao.
- Usar o mesmo comportamento de demonstracao no app mobile e no cadastro assistido web.
- Identificar claramente na UI quando o fluxo e demonstrativo e que os dados nao foram gravados.
- Manter o modo demonstrativo inativo em producao e fora do comportamento normal por padrao.

## Fora de escopo

- SMS, WhatsApp, endpoints, persistencia de desafios ou validacao real de contato.
- Alteracoes de schema, entidades ou servicos do backend.
- Mudancas nas regras de aprovacao/transicao de solicitacoes.

## Restricoes e seguranca

- Nao modificar `database/dump_triasus.sql`.
- No Flutter, ativar apenas com `--dart-define=TRIASUS_DEMO_CONTACT_OTP=true`; o padrao e desativado.
- No Angular, separar configuracao de desenvolvimento e producao; producao fixa `demoContactVerification: false`.
- O fluxo assistido demonstrativo nunca chama o endpoint que cria uma solicitacao real.
- A UI deve dizer que `123456` e um codigo ficticio e que a confirmacao nao valida contato no servidor.

## Comportamento

- Mobile: apos login de demonstracao, a tela permite simular envio do codigo; exibe o codigo ficticio, valida a entrada e so entao segue para a tela inicial, mantendo aviso de que a validacao e apenas demonstrativa.
- Web assistida: ao habilitar a demonstracao, a equipe pode simular envio e confirmacao. O painel mostra o resultado localmente e nao submete a solicitacao real.
- Codigo incorreto mostra erro sem avancar. Codigo correto avanca apenas no cliente.
- Com demonstracao desativada, o fluxo segue o comportamento normal existente e nao aceita codigo ficticio.

## Criterios de aceite

- `123456` e aceito somente no modo de demonstracao; outro codigo e recusado.
- As duas interfaces indicam que o codigo e simulado e que nenhum dado foi salvo/validado no backend.
- A demonstracao web nao chama a API de criacao de pre-triagem.
- Build de producao do Angular e execucao Flutter padrao nao ativam a demonstracao.
- Testes cobrem codigo incorreto, codigo correto e modo demonstrativo desativado.
