# EcoCrédito Recife (PWA)

[![Testes](https://github.com/matheusamancio06/ecocredito-recife-app/actions/workflows/ci.yml/badge.svg)](https://github.com/matheusamancio06/ecocredito-recife-app/actions/workflows/ci.yml)

**Site no ar:** https://ecocredito-recife-app.vercel.app · **Código:** https://github.com/matheusamancio06/ecocredito-recife-app

Projeto acadêmico para o desafio **Gestão digital de resíduos sólidos urbanos** (Banco de Oportunidades da Prefeitura do Recife), sem vínculo oficial com a Prefeitura. O app faz **duas coisas**, de propósito:

1. **Registrar entulho** jogado na rua: o cidadão manda uma foto e marca o ponto no mapa; a **gestão de coleta** vê a fila, remove e **dá baixa**.
2. **Reciclar para acumular EcoCoins**: o cidadão entrega recicláveis numa cooperativa ou ecoestação, mostra o QR Code, o operador pesa e os EcoCoins entram no saldo. Os EcoCoins podem ser **trocados por Moeda Capiba**, a moeda social digital da Prefeitura do Recife.

Não substitui o Conecta Recife/156. Uma versão maior (triagem por equipes, painel de pontos críticos, catálogo de resgate de benefícios, avisos, integração com o 156, análise de foto por IA) foi construída antes e depois **retirada de propósito**, para o app ficar fácil de usar e de explicar. Ela não faz parte deste repositório.

## Como avaliar

- **No site:** abra o endereço acima e use **Criar conta** (e-mail e senha, ou Google). Toda conta nova entra como **cidadão**, com saldo zero.
- **Gestão de coleta e operador** exigem um e-mail confirmado pelo Google e cadastrado numa lista da hospedagem. É uma regra de segurança (ver *Contas e login*), então a conta de quem avalia não vira gestor sozinha.
- **Para ver todos os perfis**, rode no seu computador (próxima seção): em desenvolvimento a tela de entrada oferece personagens fictícios de cidadão, operador e gestão, com dados de exemplo.
- **Documentação:** arquitetura e endpoints em [`docs/api.md`](docs/api.md); modelagem do banco em [`docs/modelagem-banco.md`](docs/modelagem-banco.md); scripts SQL em [`database/`](database/).

## Rodar

Precisa do **Node 20 ou mais novo**.

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # mais de 150 testes das regras de negócio
```

Em desenvolvimento o app usa um PostgreSQL embutido (PGlite, na pasta `.data/`), criado sozinho na primeira requisição, e liga o **modo demonstração**: personagens fictícios e dados de exemplo.

Para testar **contas reais** no seu computador, copie `.env.example` para `.env.local` e defina `DEMO_MODE=0`. Para entrar pelo Google, preencha também as variáveis `GOOGLE_*`. Para usar um Postgres gerenciado, defina `DATABASE_URL` (ver *Produção*).

| Comando | Para que serve |
| --- | --- |
| `npm test` | testes das regras de negócio (Vitest, com o banco embutido) |
| `npm run typecheck` | confere os tipos (TypeScript) |
| `npm run lint` | confere estilo e erros comuns (ESLint) |
| `npm run build` e `npm start` | compila e executa a versão de produção |
| `npm run smoke -- <endereço>` | teste de fumaça contra um servidor no ar, por exemplo `npm run smoke -- http://localhost:3000` |
| `npm run db:export` | gera `database/schema.sql` e `database/seed.sql` a partir das migrações |
| `npm run db:seed` | aplica as migrações e carrega os pontos de coleta e a tabela de materiais num Postgres gerenciado (`DATABASE_URL`) |
| `npm run db:reset` | apaga o banco local (pare o servidor antes) |

## Tecnologias

Next.js 16 (App Router) e React 19, TypeScript, Tailwind CSS 4. PostgreSQL: PGlite no desenvolvimento e Supabase em produção, pelo driver `pg`. Zod para validar entradas, `jose` para o login com Google (OpenID Connect), Leaflet com OpenStreetMap para o mapa, `sharp` para tratar as fotos e Vitest para os testes. Hospedagem na Vercel (região de São Paulo). É um PWA: instala no celular e guarda registros feitos sem internet.

## Estrutura do repositório

```
src/app/          telas e rotas (App Router): páginas, rotas /api e ações do servidor
src/components/   componentes de tela: formulários, mapa, QR Code, fila offline
src/lib/          regras de negócio e acesso ao banco (credits, repo, signin, capiba...) e seus testes (*.test.ts)
src/data/         dados abertos da Prefeitura: bairros e pontos de coleta
database/         schema.sql (criação) e seed.sql (dados fictícios)
docs/             api.md (arquitetura e endpoints) e modelagem-banco.md
scripts/          smoke.mjs, export-sql.ts, seed-remote.ts, build-open-data.mjs
public/           service worker (sw.js) e página offline
.github/          workflows: ci.yml (testes) e keep-alive.yml (monitor diário)
```

## Telas

### Entrar
![Tela de entrar](docs/telas/entrar.png)

### Minha conta
![Tela minha conta](docs/telas/minha-conta.png)

### Meus registros
![Tela meus registros](docs/telas/meus-registros.png)

### Onde descartar e entregar
![Tela onde descartar e entregar](docs/telas/onde-descartar.png)

### Registrar entulho
![Tela registrar entulho](docs/telas/registrar.png)

### Reciclar
![Tela reciclar](docs/telas/reciclar.png)

### Troca por Capiba
![Tela troca por Capiba](docs/telas/capiba.png)


## Equipe e papéis (AV2)

Equipe de 3 integrantes, ADS · Uninassau Recife Graças · Prof. Breno Holanda.

| Integrante | Papel | Responsabilidades |
| --- | --- | --- |
| Matheus Amancio | Líder técnico e desenvolvedor full-stack | Participou de todo o projeto: arquitetura, back-end (rotas e regras), banco de dados (modelagem, scripts), integração com o front-end, publicação e a troca por Moeda Capiba |
| Rômulo César | Testes / QA | Testes do fluxo completo (registro de entulho, reciclagem e troca por Capiba), conferência dos perfis e das regras, relato de falhas |
| Cauã Danemberg | Front-end e apresentação | Telas e usabilidade no celular, revisão de usabilidade e capturas de tela do app |

## Contas e login

Cada pessoa tem a própria conta. Ela começa com **saldo zero**, e o **extrato** mostra cada entrada e saída que forma o saldo (entregas conferidas por um operador, trocas simuladas por Capiba e estornos).

- **E-mail e senha** (`/cadastro`): senha de 10 caracteres ou mais, guardada só como hash `scrypt`. Limite de tentativas por e-mail e por endereço de rede, e a mesma mensagem para e-mail inexistente e senha errada.
- **Entrar com Google** (OpenID Connect com PKCE): aparece quando as variáveis `GOOGLE_*` estão configuradas.
- **Gestão de coleta e operador** só existem para quem entra com o Google e está nas variáveis `GESTOR_EMAILS` ou `OPERADOR_EMAILS`. O cadastro por senha não confirma o e-mail, então nunca recebe esses perfis; senão, qualquer um se cadastraria com o endereço do gestor. O perfil é recalculado a cada entrada. Depois de entrar pelo Google, a conta pode criar uma senha em **Minha conta** e passar a entrar também por ela, mantendo o perfil.
- **Quem prova ser dono do e-mail fica com a conta:** se já existia um cadastro por senha com aquele endereço, o login do Google assume a conta, apaga a senha antiga e encerra as sessões.
- **Limites desta versão:** não há confirmação de e-mail nem "esqueci a senha" por e-mail (exigiria um serviço de envio). Quem usa um e-mail do Google recupera o acesso por ele: por 10 minutos depois de entrar pelo Google, **Minha conta** permite criar uma senha nova sem a antiga (fora desse prazo, a atual é exigida).
- **Demonstração** (`DEMO_MODE=1`): personagens fictícios para desenvolvimento e testes. No site com contas reais use `DEMO_MODE=0`: o login simulado passa a responder 404.

## Perfis

| Perfil | O que vê e faz |
| --- | --- |
| Cidadão | Três abas: **Registrar entulho** (foto + mapa, inclusive sem internet), **Meus registros** (aberto ou baixado, com antes e depois) e **Reciclar** (saldo, **troca simulada por Moeda Capiba**, saldo de Capibas e lista do que a Capiba compra, QR Code, extrato) |
| Gestão de coleta | Uma tela: resumo de 4 números, mapa e fila dos registros abertos (mais antigos primeiro) com **Dar baixa**, e a lista dos que já tiveram baixa |
| Operador de ponto | Em cooperativa ou ecoestação: confere o QR Code do cidadão, pesa e credita EcoCoins |

## Regras que sustentam o fluxo

**Registro de entulho**
- **Deduplicação (30 m)**: se já existe registro aberto no ponto, a segunda pessoa apenas confirma. A confirmação sobe a prioridade e o registro aparece também em "Meus registros" dela.
- **Reincidência (60 dias)**: se o ponto teve baixa recentemente e o entulho voltou, o novo registro é marcado; a gestão vê o selo.
- **Baixa**: só a gestão de coleta dá baixa, uma vez por registro. Resultado: *entulho removido* ou *não procedente* (com motivo). A foto do "depois" é opcional.
- **Fila offline**: sem internet, o registro e a foto ficam guardados no aparelho (IndexedDB) e são enviados sozinhos quando a conexão volta, com a data da captura preservada.
- O cidadão vê, na página do registro, os três pontos de descarte de entulho mais próximos (dados abertos).

**EcoCrédito**
- Código de uso único (10 caracteres, 120 s, invalidado ao gerar outro; ganha 10 min depois de conferido pelo operador), entrega pesada por operador de ponto com atendente, livro-razão só de acréscimos, limite diário por pessoa, e cada ponto só aceita os materiais que recebe.
- **Troca por Moeda Capiba**: o cidadão troca EcoCoins por Capibas (100 EcoCoins = 1 Capiba, **taxa de exemplo**; de 1 a 50 por troca, até 10 trocas por hora). A Capiba é emitida pela Prefeitura e vive no app Conecta Recife; por isso o crédito passa por um *gateway* (`src/lib/capiba.ts`). A troca é feita em duas etapas: o débito e o registro (PENDENTE) numa transação que trava a pessoa, e depois o pedido de crédito. Se o crédito falhar, o débito é **estornado uma única vez**. Duas trocas ao mesmo tempo não gastam o mesmo saldo. Limite de tentativas, teto diário, código QR e registro no mesmo ponto também são protegidos contra pedidos simultâneos, com travas do PostgreSQL.
- **A integração é simulada.** Só existe o gateway de simulação (ligado por padrão; `CAPIBA_SIMULADA=0` desliga): ele devolve um protocolo `SIM-…`. Como o saldo é real, a pessoa precisa marcar que sabe que os EcoCoins serão descontados e que **nenhuma Capiba de verdade é entregue**. Creditar Capiba de verdade exige acordo com a Prefeitura e uma API do Conecta Recife, que este protótipo não tem; trocar o gateway não mexe no resto.
- **Suas Capibas e o que dá para trocar.** A carteira mostra o saldo de Capibas recebidas por aqui (soma das trocas creditadas; simulado) e a lista do que a Capiba real compra na "feirinha" do Conecta Recife (`src/lib/capiba-catalog.ts`). Só consta o que a Prefeitura e a imprensa publicaram, em 2024:

  | Categoria | Itens |
  |---|---|
  | Transporte | créditos do VEM, créditos do BikePE, cupom da 99, Uber, LadyDriver |
  | Compras | vale-compras em empresas parceiras (como o Assaí Atacadista) |
  | Lazer e eventos | ingressos para espetáculos, passeios de catamarã, camisas e ingressos de jogos do Sport |
  | Sorteio | Bilhetes da Sorte do Capiba da Virada 2025 (1 bilhete = 10 Capibas) |

  O preço dos demais itens em Capibas não é divulgado, então não aparece. A oferta muda: o app (Destaques > Moeda Capiba > feirinha) é a fonte atual. **Não dá para gastar Capibas neste aplicativo**; o gasto é no Conecta Recife. Fontes: [página oficial](https://conecta.recife.pe.gov.br/servico/949), [Prefeitura, parceria com o Sport](https://www2.recife.pe.gov.br/noticias/12/04/2024/sport-vira-parceiro-da-prefeitura-na-moeda-social-capiba), [Diário de Pernambuco, 02/04/2024](https://www.diariodepernambuco.com.br/noticia/vidaurbana/2024/04/conheca-a-moeda-digital-social-lancada-pelo-recife-e-saiba-como-ganhar.html), [Impacta Nordeste, 04/12/2024](https://impactanordeste.com.br/capiba-a-moeda-social-gamificada-de-recife/) e [Blog do Finfa, 30/12/2024](https://blogdofinfa.com.br/2024/12/capiba-da-virada-2025-usuarios-da-moeda-digital-do-recife-podem-concorrer-a-premios.html), que reproduz a nota da Prefeitura sobre o sorteio.
- Quem não trocou continua com o saldo guardado na conta. Os EcoCoins não são dinheiro.

## Banco de dados (AV2)

- Modelagem lógica, diagrama e decisões: [`docs/modelagem-banco.md`](docs/modelagem-banco.md).
- Criação das tabelas: [`database/schema.sql`](database/schema.sql). Dados de demonstração simulados: [`database/seed.sql`](database/seed.sql), usados só em desenvolvimento e nos testes: o site no ar começa vazio. Os dois são gerados com `npm run db:export` a partir das migrações do app.
- O banco evolui por **migrações numeradas** em `src/lib/db.ts` (1: base do app; 2: troca por Moeda Capiba; 3: contas reais), aplicadas sozinhas e registradas em `schema_migrations`. Uma migração já publicada nunca é editada: cria-se a próxima.

## Testes e qualidade

- **`npm test`**: mais de 150 testes das regras (livro-razão, código QR, troca por Capiba, registro e baixa, contas e senhas, login com Google, LGPD, segurança) contra um PostgreSQL embutido.
- **Teste de fumaça** (`scripts/smoke.mjs`): confere um servidor de verdade, com rotas, permissão por perfil e cabeçalhos de segurança. No site no ar roda sem criar nenhum dado.
- **`typecheck`, `lint` e `npm audit`**: sem erros nem alertas nas dependências.
- **Pedidos simultâneos**: o banco dos testes executa uma operação por vez, então regras do tipo "conferir e depois gravar" não falham nele. Por isso o limite de tentativas, o teto diário, o código QR único e o registro no mesmo ponto foram verificados à parte, com dezenas de pedidos ao mesmo tempo num PostgreSQL de verdade, e hoje usam travas do PostgreSQL (`pg_advisory_xact_lock`). A troca por Capiba usa `SELECT ... FOR UPDATE`.
- **Integração contínua**: `.github/workflows/ci.yml` roda `typecheck`, `lint` e os testes; também pode ser executado à mão na aba *Actions*.

## Dados reais (Portal de Dados Abertos da Prefeitura do Recife, licença ODbL)

- **94 bairros com polígonos oficiais** (`src/data/bairros.json`): o bairro de cada registro vem de ponto-em-polígono.
- **229 pontos de descarte e coleta** (16 cooperativas, 11 ecoestações, 55 PEVs, 49 ecopontos e outros) em `src/data/collection-points.json`. O app lista os que aceitam entulho, recicláveis, eletrônicos ou óleo (219 dos 229); as demais categorias (poda, pneus, lâmpadas etc.) ficam no banco, mas não aparecem nas telas.
- Para atualizar as bases: `node scripts/build-open-data.mjs`.

## Privacidade e segurança

- Fotos reduzidas no aparelho e normalizadas no servidor: a rotação do EXIF é aplicada aos pixels e todos os metadados (inclusive o GPS da câmera) são descartados. **Nenhuma análise automática é feita na foto**: o app pede para não fotografar pessoas e placas, e só a gestão de coleta, quem registrou e quem confirmou o ponto veem a imagem.
- Aviso de privacidade com aceite versionado, exportação dos próprios dados (JSON) e encerramento de conta com anonimização.
- Sessões registradas no servidor: dá para encerrar um aparelho ou todos. Trocar a senha derruba os outros aparelhos.
- Limite de tentativas (entrada, cadastro, códigos de EcoCoins, envios por hora), senhas só como hash, cabeçalhos de segurança e política de conteúdo em produção. As contas reais não pedem CPF.

## Produção

- **Hospedagem**: Vercel (região de São Paulo) e banco no Supabase. O workflow `keep-alive.yml` consulta `/api/saude` todo dia, para o banco gratuito não pausar por inatividade.
- **Postgres gerenciado**: defina `DATABASE_URL` e o app usa o `pg` no lugar do banco embutido (as migrações rodam sozinhas na primeira requisição). Sem ela, continua no PGlite em disco.
- **Fotos**: com `DATABASE_URL` definida, as fotos passam a ser guardadas no próprio banco (`PHOTO_STORAGE=db`), porque hospedagem serverless não tem disco que sobreviva ao deploy. Force com `PHOTO_STORAGE=fs|db`.
- **Saúde**: `GET /api/saude` responde 503 se o banco não atende ou se as migrações estão atrás do código.
- **Obrigatórios**: `SESSION_SECRET` e `IDENTITY_PEPPER` (este nunca deve mudar).
- **Contas reais**: `DEMO_MODE=0`; `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` e `GOOGLE_REDIRECT_URI` (`https://SEU-SITE/api/auth/google/callback`); `GESTOR_EMAILS` e `OPERADOR_EMAILS`; `CONTATO_PRIVACIDADE`. Comece com um banco vazio, para não misturar com os dados fictícios.
- **Conexão segura com o banco**: com dados reais, use `PGSSL_CA` (certificado do Supabase) e **remova** `PGSSLMODE=no-verify`.
- **Proteção do banco no Supabase**: o app conecta direto ao Postgres e **não usa a API de Dados** do Supabase, que fica desligada. As tabelas têm segurança em nível de linha ligada, e os papéis públicos da API ficam sem permissão, inclusive nas tabelas futuras:

  ```sql
  REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
  REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
  ```

  Isso é configuração do banco, e não das migrações: precisa ser repetido num banco novo.
- Câmera, localização e instalação do PWA exigem HTTPS (ou `localhost`).
- **Login gov.br real** (`GOVBR_*`, ver `.env.example`): fluxo OIDC com código e PKCE conforme o roteiro oficial. **Ainda não foi exercitado no gov.br**: as credenciais só podem ser solicitadas por um órgão público. Novos usuários entram como cidadãos; os perfis de gestão de coleta e de operador são concedidos pela Prefeitura.

## O que depende da Prefeitura

- **Moeda Capiba**: acordo com a Prefeitura/Porto Digital, API para creditar Capibas no Conecta Recife, a taxa de conversão e o limite de emissão. A Capiba tem a Prefeitura como emissora; este sistema só pede o crédito.
- **Identificação na troca**: para creditar a pessoa certa no Conecta Recife seria preciso um identificador comum (hoje o sistema guarda só um código derivado do CPF). Isso exige base legal e ajuste do aviso de privacidade.
- **Quem é gestão de coleta e quem é operador**: hoje quem administra a hospedagem define pela lista de e-mails; um uso oficial precisa de um processo definido pelo órgão.
- **Credenciais**: gov.br (órgão público).
- **LGPD**: o app tem aviso de privacidade, exportação e exclusão da conta, e a equipe do projeto responde pelos dados. Um serviço oficial precisa definir controlador, Encarregado de Dados (DPO) e Relatório de Impacto (RIPD).
- Valores de EcoCoins por material e limites de uso são de exemplo (`src/lib/domain.ts`).

## Fontes

- [Bairros do Recife](https://dados.recife.pe.gov.br/pt_BR/dataset/area-urbana/resource/5c67ce14-1799-40c4-a37c-9daa04d1761c) e [Pontos de coleta seletiva e resíduos](https://dados.recife.pe.gov.br/dataset/pontos-de-coleta-seletiva), Portal de Dados Abertos da Prefeitura do Recife (ODbL).
- [Moeda Capiba, moeda social digital da Prefeitura do Recife no app Conecta Recife](https://movimentoeconomico.com.br/tecnologia/2024/04/02/conheca-a-capiba-a-moeda-social-digital-criada-no-recife-e-pioneira-no-pais/) (reportagem de abril de 2024; a página oficial e as regras vigentes devem ser conferidas com a Prefeitura).
- [Solicitar remoção de entulhos](https://conecta.recife.pe.gov.br/servico/245), Emlurb.
- [Roteiro técnico do Login Único gov.br](https://acesso.gov.br/roteiro-tecnico/iniciarintegracao.html).

## Licença

[MIT](LICENSE).
