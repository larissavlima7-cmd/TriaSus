# Instalação do TriaSUS

Como rodar o projeto na sua máquina. Os comandos são para **Windows (PowerShell)** e partem da **pasta raiz do projeto**.

## 1. O que instalar antes

| Ferramenta | Versão | Usada em |
|---|---|---|
| Git | qualquer recente | baixar o código |
| Java (JDK) | 21 | backend |
| Maven | 3.9 ou superior | backend |
| PostgreSQL | testado com 17 e 18 | banco de dados |
| Node.js e npm | 20.19+, 22.12+ ou 24+ | painel web |
| Flutter | com Dart 3.12.2 ou superior | app do cidadão |
| Android Studio | opcional | emulador Android |

## 2. Baixar o código

```powershell
git clone https://github.com/larissavlima7-cmd/TriaSus.git
```

```powershell
cd TriaSus
```

## 3. Banco de dados

Troque `18` pela versão do PostgreSQL instalada. Cada comando pede a senha do usuário `postgres`.

```powershell
& "C:\Program Files\PostgreSQL\18\bin\createdb.exe" -U postgres triasus_americana
```

```powershell
$env:PGCLIENTENCODING='UTF8'; & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d triasus_americana -f database\dump_triasus.sql
```

O arquivo já traz as tabelas e os dados de teste.

> **Atenção:** rodar o `dump_triasus.sql` de novo apaga as tabelas e recria tudo, perdendo o que foi cadastrado.

A tabela `documento_conteudo`, que guarda os arquivos anexados, é criada pelo backend quando ele inicia.

## 4. Backend (API)

O `JWT_SECRET` é obrigatório e precisa de pelo menos 32 caracteres. Use um valor seu, e não o publique.

```powershell
$env:JWT_SECRET='troque-por-um-segredo-com-32-ou-mais-caracteres'
```

O padrão é usuário `postgres` e senha `postgres`. Se a sua senha for outra:

```powershell
$env:SPRING_DATASOURCE_PASSWORD='sua-senha'
```

```powershell
cd backend; mvn spring-boot:run
```

A API fica em `http://localhost:8081/api`. Está pronta quando o terminal mostrar `Started TriasusApplication`. Deixe esse terminal aberto.

## 5. Painel web (profissional e recepção)

Em outro terminal, na raiz do projeto:

```powershell
cd frontend-web; npm install; npm start
```

Abra `http://localhost:4200`.

## 6. App do cidadão (Flutter)

Em outro terminal, na raiz do projeto:

```powershell
cd mobile-app; flutter pub get
```

**No emulador Android** (já aponta para a API da sua máquina):

```powershell
flutter run
```

**No celular físico**, na mesma rede Wi-Fi. Troque pelo IP do seu computador (veja com `ipconfig`) e libere a porta 8081 no firewall, se o Windows perguntar:

```powershell
flutter run --dart-define=API_BASE_URL=http://192.168.1.100:8081/api
```

**No navegador:** a porta 4200 já é do painel, então o app usa a 5000. Antes de iniciar o backend (passo 4), libere esse endereço:

```powershell
$env:APP_CORS_ALLOWED_ORIGIN='http://localhost:4200,http://localhost:5000'
```

Depois, rode o app:

```powershell
flutter run -d chrome --web-port=5000 --dart-define=API_BASE_URL=http://localhost:8081/api
```

## 7. Acessos de teste

Dados **fictícios**, que valem só para o banco criado no passo 3.

| Perfil | Onde | Login | Senha / dado |
|---|---|---|---|
| Cidadão (Mariana Souza) | App | CPF `390.533.447-05` | Nascimento `14/03/1958` |
| Profissional de saúde (Ana) | Painel web | `enfermagem@triasus.local` | `Triasus@123` |
| Recepção / ACS (Bruno) | Painel web | `recepcao@triasus.local` | `Triasus@123` |

## 8. Conferir se está tudo certo

```powershell
cd backend; mvn test
```

```powershell
cd mobile-app; flutter analyze; flutter test
```

```powershell
cd frontend-web; npm run build
```

O guia de testes está em [docs/testes.md](docs/testes.md), e os casos detalhados em [docs/relatorio-de-testes.md](docs/relatorio-de-testes.md).

## 9. Problemas comuns

| Mensagem ou sintoma | O que fazer |
|---|---|
| `A variável de ambiente JWT_SECRET é obrigatória` | Defina o `JWT_SECRET` no **mesmo terminal** em que o backend vai rodar. |
| `password authentication failed` | Defina `SPRING_DATASOURCE_PASSWORD` com a senha do seu PostgreSQL. |
| `Schema-validation` ao iniciar | O banco está incompleto ou antigo. Rode o dump de novo (passo 3). |
| Porta 8081 em uso | Feche a outra execução do backend. |
| App no navegador não faz login | Confira o `APP_CORS_ALLOWED_ORIGIN` e reinicie o backend. |
| App no celular não conecta | Confira o IP, a rede Wi-Fi e o firewall. |
