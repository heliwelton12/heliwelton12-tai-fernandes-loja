<div align="center">

<a href="https://taifernandes-modaintima.pages.dev/">
  <img src="public/icon-512.png" width="128" height="128" alt="Retrato ilustrado da Tai Fernandes Moda Íntima" />
</a>

# Tai Fernandes — Moda Íntima

### Loja virtual responsiva com catálogo administrável e pedidos pelo WhatsApp

Projeto real desenvolvido para organizar a presença digital da **Tai Fernandes Moda Íntima**, reunindo catálogo, favoritos, sacola, checkout, painel administrativo e integração com Supabase.

<br>

<a href="https://taifernandes-modaintima.pages.dev/">
  <img src="https://img.shields.io/badge/ACESSAR%20LOJA-0EA5E9?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Acessar Tai Fernandes Moda Íntima" />
</a>

<br><br>

<img src="https://img.shields.io/badge/STATUS-PUBLICADO-22C55E?style=flat-square" alt="Publicado" />
<img src="https://img.shields.io/badge/HOSPEDAGEM-CLOUDFLARE%20PAGES-F38020?style=flat-square&logo=cloudflare&logoColor=white" alt="Cloudflare Pages" />
<img src="https://img.shields.io/badge/BACKEND-SUPABASE-3ECF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
<img src="https://img.shields.io/badge/VERS%C3%83O-1.0.0-334155?style=flat-square" alt="Versão 1.0.0" />

</div>

---

## Sobre o projeto

A aplicação foi construída com foco em uma experiência simples para a cliente e em autonomia para a administração da loja.

A loja pública permite navegar pelo catálogo, pesquisar produtos, favoritar itens, montar a sacola e finalizar o pedido pelo WhatsApp. O painel administrativo permite gerenciar produtos, categorias, mídias, disponibilidade e configurações sem alterar o código da aplicação.

> **Em produção:** [taifernandes-modaintima.pages.dev](https://taifernandes-modaintima.pages.dev/) — atualização de 26/12/2026. A vitrine, a Luna com Workers AI, a migração de fotos, o painel administrativo e o fluxo de compra até o WhatsApp foram verificados no ambiente oficial. Confira os resultados e os limites da validação em [TESTES.md](TESTES.md).

## Tecnologias

<p>
  <img src="https://skillicons.dev/icons?i=react,vite,js,css,supabase,git,github,cloudflare" alt="React, Vite, JavaScript, CSS, Supabase, Git, GitHub e Cloudflare" />
</p>

- React 19
- Vite 7
- JavaScript / JSX
- CSS responsivo
- Supabase Database
- Supabase Auth
- Supabase Storage
- WhatsApp para finalização dos pedidos
- Git / GitHub para versionamento
- Cloudflare Pages e Pages Functions como hospedagem e API oficiais
- Workers AI com AI Gateway para a Luna
- integração contínua GitHub → Cloudflare Pages

## Funcionalidades principais

### Loja pública

- página inicial responsiva;
- categorias dinâmicas;
- carrossel horizontal de categorias;
- busca global de produtos e categorias;
- página individual de cada categoria;
- seção de novidades;
- galeria de fotos e vídeos no modal de produto;
- seleção de tamanho e cor quando cadastrados;
- controle de quantidade;
- favoritos persistidos no navegador;
- dados do cliente persistidos localmente, com opção de apagar nome/WhatsApp;
- sacola persistida no navegador;
- checkout com Pix, Cartão e Dinheiro;
- retirada ou entrega conforme configuração da loja;
- troco para pagamentos em dinheiro;
- finalização do pedido pelo WhatsApp;
- Luna, assistente virtual de compras com IA e modo catálogo em caso de indisponibilidade;
- confirmação 18+ para a categoria Sex Shop;
- indicação de produto esgotado;
- produtos demonstrativos ocultos automaticamente em produção;
- acesso rápido ao painel quando uma administradora já está autenticada;
- Política de Privacidade em `/privacidade`;
- página 404 própria para rotas inexistentes;
- animações sutis com respeito a `prefers-reduced-motion`.

### Painel administrativo

Disponível em `/admin`.

- autenticação com Supabase Auth;
- verificação de permissão administrativa por `public.is_admin()`;
- cadastro, edição e exclusão de produtos;
- status Disponível, Esgotado e Oculto;
- marcação de Novidade e Demonstração;
- múltiplas fotos e vídeo;
- escolha da foto de capa e vínculo de mídias por cor e vista da peça;
- tamanhos e cores;
- público de Pijamas;
- catálogo agrupado por categoria;
- categorias do catálogo fechadas por padrão;
- no mobile, apenas uma categoria do catálogo fica aberta por vez;
- formulário e upload de mídia refinados para iPhone/Android;
- busca e filtro de produtos;
- criação de categorias com descrição curta;
- edição de nome e descrição das categorias;
- exclusão segura apenas de categorias vazias;
- capa personalizada das categorias;
- ordenação das categorias;
- ocultar/exibir categorias sem apagar seus produtos;
- duplicação segura de produtos, incluindo variantes e mídias;
- configurações da loja, atendimento, pagamentos, retirada, entrega e rodapé.

## Estrutura principal

```text
public/                      # Identidade visual, SEO e arquivos estáticos
functions/api/luna.js         # API server-side da Luna
tests/                       # Testes automatizados
src/
├── App.jsx                  # Loja pública
├── AdminApp.jsx             # Painel administrativo
├── main.jsx                 # Entrada e seleção das rotas públicas/admin
├── PrivacyPage.jsx          # Política de Privacidade
├── NotFoundPage.jsx         # Página 404
├── styles.css               # Estilos da loja
├── admin.css                # Estilos do painel
└── lib/
    ├── catalogBackend.js    # Leitura do catálogo no Supabase
    ├── storeSettings.js     # Configurações dinâmicas da loja
    └── supabaseClient.js    # Cliente Supabase

supabase/
├── schema.sql
├── seed.sql
├── store_settings.sql
├── category_covers.sql
├── v42_category_visibility.sql
├── v44_security_audit.sql
├── v44_security_hardening.sql
├── v46_category_editing.sql
├── migrations/             # Vínculos de fotos e segurança dos triggers
└── v25_admin_display_name.sql  # histórico; não é dependência do painel atual

docs/
├── ARQUITETURA.md
├── BANCO-DE-DADOS.md
├── PAINEL-ADMIN.md
├── FLUXO-DE-COMPRA.md
├── PRIVACIDADE.md
├── SEO.md
├── SEGURANCA.md
├── CHECKLIST-PRE-LANCAMENTO.md
└── DEPLOY.md
```

## Executar localmente

### 1. Instalar dependências

```bash
npm ci
```

### 2. Criar `.env.local`

Use `.env.example` como referência e informe somente as chaves públicas do frontend:

```env
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
```

Nunca coloque `service_role`, senha do banco ou qualquer segredo administrativo no frontend.

### 3. Iniciar o desenvolvimento

```bash
npm run dev -- --host
```

O `--host` permite testar o projeto em um celular conectado à mesma rede do computador.

### 4. Testar o build de produção localmente

```bash
node --test tests/*.test.js
npm run build
npm run preview -- --host
```

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `VITE_SUPABASE_URL` | URL pública do projeto Supabase |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | chave pública usada pelo frontend |
| `VITE_SHOW_DEMO_PRODUCTS` | somente para ambientes de teste; mantenha ausente em produção |
| `LUNA_FREE_ENABLED` | variável de servidor: `1` para habilitar a IA |
| `LUNA_AI_GATEWAY_ID` | variável de servidor: ID do AI Gateway |
| `AI` | binding Workers AI (não é uma variável VITE) |

O Vite local não executa a Pages Function; valide a IA integrada no Cloudflare Pages. Consulte [LUNA.md](LUNA.md) para diagnóstico, proteção e configuração.

## Persistência local do cliente

O navegador utiliza `localStorage` para dados que não precisam de conta:

| Chave | Conteúdo |
|---|---|
| `tf-cart` | produtos da sacola |
| `tf-favorites` | IDs dos favoritos |
| `tf-profile` | nome e WhatsApp salvos em “Meus dados” |
| `tf-adult-confirmed` | confirmação 18+ para Sex Shop |

## Identidade visual e compartilhamento

| Recurso | Arquivo |
|---|---|
| Favicon do navegador (16/32/48/64/128 px) | [favicon.ico](public/favicon.ico) |
| Ícone iOS (180 × 180) | [apple-touch-icon.png](public/apple-touch-icon.png) |
| Ícones Android/PWA (192 e 512 px) | [icon-192.png](public/icon-192.png) · [icon-512.png](public/icon-512.png) |
| WhatsApp / Open Graph (1254 × 1254) | [Arte oficial](public/compartilhar-tai-20261226-v4.jpg) |
| Configuração de instalação | [site.webmanifest](public/site.webmanifest) |

O favicon original e a imagem social aprovada são preservados. Os ícones de instalação utilizam o retrato aprovado, com redimensionamento proporcional e sem recorte.

## Documentação

- [LUNA.md](LUNA.md) — configuração e proteção da IA.
- [docs/RELEASE-V1.0.0.md](docs/RELEASE-V1.0.0.md) — registro da versão estável.
- [docs/SEGURANCA.md](docs/SEGURANCA.md) — controles do banco e do frontend.
- [CHANGELOG.md](CHANGELOG.md) — histórico das versões.
- [TESTES.md](TESTES.md) — testes executados, pendências e regressão final.
- [docs/ARQUITETURA.md](docs/ARQUITETURA.md) — visão técnica do sistema.
- [docs/BANCO-DE-DADOS.md](docs/BANCO-DE-DADOS.md) — Supabase, tabelas, RLS e Storage.
- [docs/PAINEL-ADMIN.md](docs/PAINEL-ADMIN.md) — funcionamento do painel.
- [docs/FLUXO-DE-COMPRA.md](docs/FLUXO-DE-COMPRA.md) — jornada da cliente até o WhatsApp.
- [docs/DEPLOY.md](docs/DEPLOY.md) — desenvolvimento local e publicação.
- [docs/PRIVACIDADE.md](docs/PRIVACIDADE.md) — dados locais, WhatsApp e direitos da cliente.
- [docs/SEO.md](docs/SEO.md) — metadados, favicon, Open Graph, sitemap e robots.
- [docs/CHECKLIST-PRE-LANCAMENTO.md](docs/CHECKLIST-PRE-LANCAMENTO.md) — checklist consolidado dos vídeos e da revisão final.

## Publicação e manutenção

- `main`: código estável que publica a loja oficial no Cloudflare Pages.
- `desenvolvimento/v2-catalogo`: ambiente de revisão e prévia.
- Build: `npm run build`, diretório `dist`, raiz do repositório e Pages Functions em `functions/`.
- Valide as alterações no preview antes de promover para `main`, registre-as no CHANGELOG e documente os testes. Não execute seeds nem migrações indiscriminadamente no banco de produção.
- Produtos e estoque são administrados exclusivamente pelo painel/Supabase, sem necessidade de novo deploy para editar o catálogo.

## Próximas etapas

1. acompanhar o comportamento do site em produção;
2. registrar novas melhorias e correções no `CHANGELOG.md`;
3. manter os testes de regressão documentados no `TESTES.md`;
4. continuar refinando desempenho, acessibilidade e experiência mobile;
5. consolidar a próxima versão estável após novas evoluções do projeto.
