<h1 align="center">Guia Vegano de Cuiabá</h1>

<p align="center">
  Restaurantes, lanchonetes e lojas com comida vegana em Cuiabá, num mapa com filtros e avaliações de quem já foi.
</p>

<p align="center">
  <a href="https://mapa-vegano-cuiaba.vercel.app"><strong>Ver o site no ar</strong></a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178c6?style=for-the-badge&logo=typescript&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-3ecf8e?style=for-the-badge&logo=supabase&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-4169e1?style=for-the-badge&logo=postgresql&logoColor=white">
  <img alt="Leaflet" src="https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white">
</p>

<p align="center">
  <img src="docs/inicio.png" alt="Mapa de Cuiabá com os lugares numerados e a lista ao lado" width="900">
</p>

<p align="center">
  <img src="docs/celular.png" alt="Lista de lugares no celular" width="260">
</p>

---

## Sobre o projeto

Sou de Cuiabá e, quando paro de comer em casa, a pergunta é sempre a mesma: onde tem opção vegana por aqui? As listas que existem na internet são de 2019 ou 2022, e vários lugares delas já fecharam ou mudaram de endereço (a Raposa Vegana, por exemplo, saiu da Cândido Mariano).

Então fiz um guia da cidade, em forma de mapa, só com lugares que conferi um por um. Cada lugar mostra o quanto ele é vegano (100% vegano, vegetariano com pratos veganos ou só com alguma opção), e quem tem conta pode deixar uma nota e um comentário. Quem conhece um lugar que falta pode sugerir, e a sugestão passa por mim antes de ir para o mapa.

É o terceiro projeto da série. Os outros são o [Beleza vegana brasileira](https://veganismo-brasileiro.vercel.app), um catálogo de cosméticos veganos, e um painel de dados sobre o veganismo no Brasil.

## Funcionalidades

**Para quem visita**

- Mapa de Cuiabá com um marcador numerado por lugar e o símbolo do nível (● 100% vegano, ◐ vegetariano, ○ só com opções), no mesmo número da lista.
- Lista ao lado do mapa, sincronizada com ele: passar o mouse na lista destaca o marcador, clicar no marcador abre a ficha.
- Busca por nome, bairro ou prato, sem diferenciar acentos ("acai" acha "açaí").
- Filtros por nível, por tipo de lugar e por nota, e três ordens (mais veganos primeiro, melhor avaliados, nome).
- Ficha de cada lugar com endereço, telefone, Instagram, botão de rota no Google Maps, link de WhatsApp quando o número é celular, e a fonte onde o lugar foi conferido.
- Lugares que só fazem entrega aparecem na lista, mas não no mapa.
- O endereço da página muda quando você abre um lugar (`/?lugar=raposa-vegana`), então dá para mandar o link para alguém.
- No celular, um botão alterna entre lista e mapa.

**Para quem tem conta**

- Login sem senha, com link mágico do Supabase. Na primeira vez a pessoa escolhe o nome que aparece nas avaliações; o e-mail não aparece para ninguém.
- Avaliação de 1 a 5 estrelas com comentário opcional. Cada pessoa tem uma avaliação por lugar e pode editar ou apagar a sua.
- Formulário para sugerir lugares, com limite de 5 sugestões por dia.

**Painel `/admin`**

- Fila de sugestões: confiro o lugar, completo os dados e publico, ou recuso.
- Moderação de avaliações: esconder uma avaliação tira ela da lista e da média. A autora continua vendo a dela, marcada como "em revisão", e editar não tira a avaliação da moderação.
- Cadastro e edição de lugares. A localização pode ser colada como link do Google Maps, e o app tira as coordenadas do link.

## Arquitetura

```
Navegador ──► Next.js na Vercel
               ├─ /                 página estática com todos os lugares; regerada quando alguém avalia
               ├─ /entrar           pede o link de entrada ──► Supabase Auth
               ├─ /auth/callback    troca o código do e-mail pela sessão
               ├─ /sugerir          formulário (exige login)
               ├─ /admin            painel (exige e-mail de admin)
               ├─ /api/*            rotas da API
               └─ proxy.ts          renova a sessão e barra quem não é admin no painel
                       │
                       └─► Supabase Postgres via Drizzle ORM
                              tabelas: places, reviews, profiles, suggestions (RLS ligado)
```

Algumas decisões:

- **Mapa sem chave paga.** Leaflet com o mapa do OpenStreetMap, em tons de cinza para os marcadores aparecerem. Não precisa de cartão de crédito nem de chave do Google.
- **Filtro no navegador.** São dezenas de lugares, então a lista inteira vem na página e os filtros respondem na hora, sem ir ao servidor. A mesma função de filtro (`src/lib/places.ts`) é usada pela API.
- **Página estática, login no navegador.** A página inicial é gerada uma vez e servida pronta. Quem está logado é descoberto depois, por `/api/eu`, então a página continua rápida para todo mundo.
- **Uma avaliação por pessoa por lugar.** Quem garante é o banco (`unique (place_id, user_id)`), e avaliar de novo edita a anterior (`on conflict do update`). A nota também tem `check` entre 1 e 5 no banco, além da validação na API.
- **Média calculada no SQL**, com `avg(...) filter (where hidden = false)`, para as avaliações escondidas não contarem.
- **RLS sem políticas.** O app só fala com o banco pelo servidor. Ligar o Row Level Security fecha as tabelas para a API REST pública do Supabase.
- **Consulta diária ao banco.** O plano gratuito do Supabase pausa projetos sem uso por cerca de uma semana. Um cron da Vercel (`vercel.json`) chama `/api/lugares` uma vez por dia para evitar a pausa. Se ele pausar mesmo assim, é só reativar em **Resume project**, no painel do Supabase.
- **Redirecionamento seguro no login.** O link do e-mail só volta para caminhos do próprio site (`safeNext`), para ninguém usar o login para mandar a pessoa a outro site.

## API

| Método | Rota | O que faz |
| --- | --- | --- |
| `GET` | `/api/lugares` | Lista os lugares, com nota média e total de avaliações |
| `GET` | `/api/lugares?q=acai&tipo=lanchonete&nivel=vegano&nota=4&ordem=nota` | Busca e filtros |
| `GET` | `/api/lugares/:slug` | Um lugar e as avaliações dele |
| `PUT` | `/api/lugares/:slug/avaliacao` | Cria ou edita a sua avaliação (login) |
| `DELETE` | `/api/lugares/:slug/avaliacao` | Apaga a sua avaliação (login) |
| `GET` `PUT` | `/api/eu` | Quem está logado; muda o nome público |
| `POST` | `/api/sugestoes` | Sugere um lugar (login) |
| `POST` | `/api/entrar` | Envia o link de entrada por e-mail |

As rotas em `/api/admin/*` (lugares, sugestões e avaliações) exigem login de admin.

## Como os lugares foram escolhidos

Comecei pelas listas que já existiam (HappyCow, matérias do Olhar Direto, Gazeta Digital e do blog Mulheres Viajantes) e conferi cada lugar no Google Maps em dezembro de 2026: se ainda existe, o endereço atual e se ainda tem opção vegana. Ficaram de fora os que aparecem como fechados, como o Tempero de Gaia e o Índigo Vegano, e a Pranta, que fica na região de Chapada dos Guimarães.

Cada lugar guarda o link da fonte e a data da conferência, e os dois aparecem na ficha. O mapa começa com 12 lugares.

> Horários e cardápios mudam. Confirme com o lugar antes de ir.

## Tecnologias

| Camada | Escolha |
| --- | --- |
| Framework | Next.js 16 (App Router, Route Handlers) e React 19 |
| Linguagem | TypeScript |
| Mapa | Leaflet e React Leaflet, mapa do OpenStreetMap |
| Banco de dados | PostgreSQL no Supabase |
| ORM e migrações | Drizzle ORM e Drizzle Kit |
| Login | Supabase Auth com link mágico (`@supabase/ssr`) |
| Estilo | CSS puro, com Grid |
| Testes | Vitest, com um Postgres de verdade no GitHub Actions |
| Hospedagem | Vercel |

## Estrutura

```
src/
  app/
    page.tsx, explorer.tsx     página inicial: lista, filtros e mapa
    map-view.tsx               mapa (Leaflet)
    place-detail.tsx           ficha do lugar e avaliações
    review-form.tsx            formulário de avaliação
    entrar/, auth/callback/    login por link
    sugerir/                   sugestão de lugar
    admin/                     painel
    api/                       rotas da API
  db/schema.ts                 tabelas (Drizzle)
  lib/places.ts                tipos, filtros, ordenação e links
  lib/validate.ts              validação do que chega na API
  lib/data.ts                  consultas ao banco
  proxy.ts                     sessão e proteção do painel
drizzle/                       migrações SQL (a 0002 cadastra os lugares iniciais)
tests/                         testes (Vitest)
```

## Como rodar

Pré-requisitos: Node.js 20 ou mais novo e um projeto no [Supabase](https://supabase.com) (o plano gratuito basta).

```bash
git clone https://github.com/ggramosa/mapa-vegano-cuiaba.git
cd mapa-vegano-cuiaba
npm install
cp .env.example .env.local   # preencha com os dados do seu projeto Supabase
npm run db:migrate           # cria as tabelas e cadastra os lugares
npm run dev
```

O site abre em `http://localhost:3000`. No Supabase, em **Authentication > URL Configuration**, inclua `http://localhost:3000/auth/callback` (e o endereço de produção) nas URLs de redirecionamento. Para entrar no painel, coloque seu e-mail em `ADMIN_EMAILS`.

| Variável | Para quê |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública do Supabase (ou `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) |
| `DATABASE_URL` | Conexão Postgres (na Vercel, a integração cria `POSTGRES_URL`, que também é aceita) |
| `ADMIN_EMAILS` | E-mails que podem entrar no painel, separados por vírgula |

## Testes

```bash
npm test             # filtros, ordenação, validação e links
npm run typecheck
```

Os testes do banco (`tests/data.test.ts`) rodam quando `TEST_DATABASE_URL` aponta para um Postgres vazio. Eles aplicam as migrações e conferem a média das notas, a regra de uma avaliação por pessoa, a moderação e o limite de sugestões. No GitHub Actions eles rodam a cada push, com um Postgres de serviço.

## Próximos passos

- [ ] Fotos nas avaliações (Supabase Storage)
- [ ] Horário de funcionamento e filtro "aberto agora"
- [ ] Incluir Várzea Grande e Chapada dos Guimarães
