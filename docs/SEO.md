# SEO e compartilhamento — Tai Fernandes Moda Íntima

## Objetivo

Esta documentação registra os elementos de SEO técnico e compartilhamento social da loja em produção, atualizados em 26/12/2026.

## Metadados principais

O `index.html` possui:

- `title` descritivo;
- `meta description`;
- `robots` público com `index, follow`;
- canonical;
- Open Graph;
- Twitter Card;
- `theme-color`;
- favicon e Apple Touch Icon;
- manifest;
- preload da imagem principal;
- preconnect das fontes.

## Open Graph

A imagem oficial de compartilhamento é [compartilhar-tai-20261226-v4.jpg](../public/compartilhar-tai-20261226-v4.jpg), JPEG quadrado em **1254 × 1254 px**, com margem superior e enquadramento aprovados. O `og:image` e o `twitter:image` apontam para o arquivo no domínio da implantação; em produção, usam a origem oficial. O banner anterior `og-image.jpg` continua disponível para os dados estruturados da loja. As imagens de compartilhamento anteriores são preservadas para links antigos. A apresentação e o cache da prévia dependem do aplicativo de destino.

## Favicon e ícones

| Arquivo | Uso |
|---|---|
| `public/favicon.ico` | Original preservado; 16, 32, 48, 64 e 128 px |
| `public/apple-touch-icon.png` | PNG 180 × 180 para iOS |
| `public/icon-192.png` | PNG 192 × 192 para manifest |
| `public/icon-512.png` | PNG 512 × 512 para manifest |
| `public/site.webmanifest` | Nome, cores e referência aos ícones da instalação |

Os PNGs usam a arte aprovada v4, redimensionada sem recorte. O manifest e o Apple Touch Icon têm links versionados para atualização de cache; o favicon original mantém a sua versão. O ícone instalado ainda pode ter moldura aplicada pelo sistema operacional.

## robots.txt

Arquivo:

```text
public/robots.txt
```

Regras atuais:

- home e loja pública podem ser rastreadas;
- `/admin` é bloqueado para robôs;
- sitemap é informado.

Além disso, a rota `/admin` aplica `noindex, nofollow, noarchive` em runtime.

## sitemap.xml

O site atual utiliza navegação de categorias dentro da mesma SPA, sem URLs públicas individuais para cada categoria. O sitemap registra a página inicial e a Política de Privacidade.

Arquivo:

```text
public/sitemap.xml
```

## Domínio

A hospedagem oficial atual do projeto é o Cloudflare Pages:

```text
https://taifernandes-modaintima.pages.dev/
```

## Otimização de imagens

A V43 mantém o hero em WebP e troca a logo pesada do cabeçalho por:

```text
public/logo-header.webp
```

Os arquivos antigos indicados em `REMOVER-ARQUIVOS-V43.txt` não são mais referenciados pelo código e podem ser removidos.

Após a limpeza, o conjunto local de arquivos em `public/` cai de aproximadamente 5,1 MB para 1,2 MB.

## Checklist de regressão SEO

- conferir favicon no navegador;
- conferir Open Graph em produção;
- confirmar canonical no domínio final;
- validar robots e sitemap no domínio final;
- executar PageSpeed/Lighthouse;
- revisar indexação do `/admin`;
- verificar se nenhuma URL antiga de hospedagem permaneceu nos metadados.


## V45 — dados estruturados e llms.txt

A V45 acrescenta:

- `public/llms.txt` com uma descrição curta da loja e das áreas públicas;
- JSON-LD `Store` no `index.html`;
- revisão de textos alternativos e nomes acessíveis das imagens.

A migração das URLs públicas para Cloudflare Pages está concluída. O domínio oficial é utilizado por canonical, Open Graph de produção e sitemap; a origem Netlify é histórica.
