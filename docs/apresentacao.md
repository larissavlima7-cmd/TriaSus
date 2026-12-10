# Roteiro de Apresentação — TriaSUS

Guia para demonstrar o sistema: endereços, acessos de teste, preparação, ordem sugerida e plano B. Os dados de acesso são **fictícios**, do seed do projeto.

## 1. Endereços

| O quê | Endereço |
|---|---|
| Painel web (profissional / recepção) | https://triasus.vercel.app |
| App do cidadão, versão web | https://triasus-app.vercel.app |
| API (backend) | https://triasus-api.onrender.com |
| Código-fonte | https://github.com/larissavlima7-cmd/TriaSus |

Arquitetura: **Flutter** (app do cidadão) e **Angular** (painel das UBSs) falam com uma **API Spring Boot**, que usa **PostgreSQL**. Os dois clientes compartilham o mesmo banco, então o que o cidadão envia aparece para o profissional.

## 2. Acessos de teste

| Perfil | Onde | Login | Senha / dado |
|---|---|---|---|
| Cidadão (Mariana Souza) | App | CPF `390.533.447-05` | Nascimento `14/03/1958` |
| Profissional de saúde (Ana Enfermeira) | Painel web | `enfermagem@triasus.local` | `Triasus@123` |
| Recepção / ACS (Bruno) | Painel web | `recepcao@triasus.local` | `Triasus@123` |

No primeiro login do cidadão o app pede a confirmação de um telefone. Pode ser um número fictício.

## 3. Antes de apresentar

Faça isto de 15 a 30 minutos antes:

1. **Acorde a API.** Ela “dorme” quando fica parada e o primeiro acesso demora cerca de 1 minuto. Abra https://triasus-api.onrender.com/api/especialidades no navegador. Aparecer `401` é normal e significa que está no ar.
2. **Teste a internet** e deixe o celular com dados móveis pronto para usar como roteador.
3. **Abra as abas** do painel e do app web e deixe o login pronto.
4. **Ensaie o fluxo completo uma vez** (seção 4), de preferência logo antes de apresentar, sem fechar a sessão.
5. **Confira a validade do banco** gratuito na página `triasus-db` do Render, para não vencer antes da data.
6. **Tenha um plano B** (seção 6): prints ou um vídeo curto do fluxo.

## 4. Fluxo sugerido (5 a 8 minutos)

**1. Contexto (1 min).** Filas e retrabalho na regulação das UBSs de Americana: pedidos chegam sem documento, ilegíveis ou sem contato válido. O sistema qualifica o pedido **antes** de ir para a regulação. Não faz diagnóstico: a prioridade oficial é definida pelo profissional.

**2. Cidadão no app (2 a 3 min).**
- Login por CPF e data de nascimento (RF01).
- Confirmação do telefone/WhatsApp (RF08).
- **Iniciar pré-triagem**, em 6 passos: motivo, especialidade, sintomas, tempo de evolução, medições em casa (opcional) e revisão (RF02).
- **Checklist de documentos** da especialidade, com itens obrigatórios e opcionais. O botão de enviar fica bloqueado enquanto falta item obrigatório (RF03).
- Anexar um PDF ou foto (até 5 MB) e **Revisar e enviar para UBS**.
- Mostrar o botão **A+ Fonte** (acessibilidade para idosos, RNF03).

**3. Profissional no painel (2 a 3 min).** Entrar com o login de profissional.
- **Dashboard** e **Fila** de solicitações em conferência.
- Abrir a solicitação em **Conferência**: revisar os documentos, registrar sinais vitais do acolhimento (RF04), definir a prioridade oficial e aprovar, ou devolver apontando o documento com problema (RF05, RF06).

**4. Fechando o ciclo (1 min).**
- De volta ao app, o cidadão vê o status e a linha do tempo (RF08). Se houve devolução, reenvia só o documento pendente (RF06).
- Opcional, com o login de recepção: **Pré-triagem assistida**, em que a recepção cadastra para quem não tem acesso digital (RF07).

**5. Qualidade (1 min).** Relatório de testes em [relatorio-de-testes.md](relatorio-de-testes.md) e declaração de uso de IA em [prompt-ia.md](prompt-ia.md).

## 5. O que já foi verificado e o que falta ensaiar

| Etapa | Situação |
|---|---|
| Login do cidadão na API publicada | Verificado |
| Pré-triagem em 6 passos e anexo de PDF no app web | Verificado (em ambiente local) |
| Acento correto no checklist, no banco publicado | Verificado |
| Conferência, aprovação, devolução, sinais vitais e recepção no ar | **Não testado: ensaiar** |
| App Android (APK) instalado e usado no celular | **Não testado: ensaiar** |
| Foto pela câmera no navegador | Verificado: quando selecionado a opção câmera, o sistema só permite anexar arquivos e não libera o uso da câmera |

## 6. Plano B

| Problema | O que fazer |
|---|---|
| Internet caiu | Usar o celular como roteador. Se não resolver, mostrar os prints ou o vídeo. |
| Primeiro acesso muito lento | É a API acordando (até ~1 min). Aguardar e tentar de novo. |
| Login do painel ou do app dá erro | Reabrir a página e tentar de novo. Se persistir, no Render abrir o serviço `triasus-api` e usar **Manual Deploy → Restart**. |
| Documento não abre no painel | Anexos enviados antes de os arquivos passarem a ser salvos no banco se perderam. Devolva por pendência e reenvie pelo app. |
| Câmera não funciona no navegador | Anexar um PDF ou usar o app instalado no celular. |

**Restaurar o banco ao estado original** (apaga as solicitações criadas nos ensaios). Use a *External Database URL* do banco no Render, sem divulgar a senha:

```powershell
$env:PGCLIENTENCODING='UTF8'; & "C:\Program Files\PostgreSQL\17\bin\psql.exe" "COLE_A_EXTERNAL_DATABASE_URL" -f database\dump_triasus.sql
```

Depois, reinicie a API no Render.

## 7. Perguntas prováveis

- **O sistema faz diagnóstico?** Não. Ele organiza e confere documentos. A prioridade oficial é sempre definida por um profissional de saúde.
- **E a proteção de dados (LGPD)?** Tráfego por HTTPS, login com JWT, acesso por perfil (cidadão, recepção/ACS, profissional) e registro de auditoria.
- **A confirmação de telefone envia SMS ou WhatsApp?** Não. O app pede e registra o telefone, mas não há envio real de código, porque não há provedor de mensagens definido. Existe uma demonstração opcional de código fixo, desligada por padrão.
- **Por que há dados de teste públicos?** É um ambiente de demonstração. O seed é fictício e não deve receber dados reais de pacientes.
- **Quais são as limitações conhecidas?** A API demora no primeiro acesso e o painel web não tem testes automatizados (veja o relatório).
