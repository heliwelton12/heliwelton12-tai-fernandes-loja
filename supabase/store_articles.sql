-- Aplicar uma vez no Supabase. As capas iniciais são recursos da própria loja.
create table public.store_articles (
  id uuid primary key default gen_random_uuid(),
  revision uuid not null default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null check (length(btrim(title)) between 1 and 150),
  tag text not null check (length(btrim(tag)) between 1 and 32),
  cover text not null unique check (
    cover ~ '^/conteudos/[a-z]+[.]webp$' or
    cover ~ '^articles/[a-f0-9-]{36}[.](jpeg|png|webp)$'
  ),
  steps jsonb not null check (
    jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) between 1 and 30
    and not jsonb_path_exists(steps, 'strict $[*] ? (@.type() != "array" || @.size() != 2 || @[0].type() != "string" || @[1].type() != "string")')
    and octet_length(steps::text) <= 200000
  )
);

alter table public.store_articles enable row level security;
revoke all on public.store_articles from public, anon, authenticated;
grant select on public.store_articles to anon, authenticated;
grant insert, update, delete on public.store_articles to authenticated;
create policy articles_read on public.store_articles for select to anon, authenticated using (true);
create policy articles_manage on public.store_articles for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

insert into public.store_articles (tag, title, cover, steps, created_at)
select entry->>'tag', entry->>'title', entry->>'cover', entry->'steps',
       now() - pos * interval '1 second'
from jsonb_array_elements($data$
[
  {
    "tag": "Lavagem",
    "cover": "/conteudos/lavagem.webp",
    "title": "Como lavar lingerie de renda sem puxar os fios",
    "steps": [
      [
        "Antes de molhar",
        "Veja se a etiqueta permite lavagem em água. Separe as cores claras das escuras e feche os ganchos para que não prendam na renda."
      ],
      [
        "Na mão",
        "Dissolva um pouco de sabão para roupas delicadas em água fria, se a etiqueta permitir. Mova a peça devagar na água, sem esfregar a renda. Enxágue até sair a espuma."
      ],
      [
        "Na máquina",
        "Só use a máquina se a etiqueta permitir. Coloque a peça em um saquinho protetor, selecione o ciclo delicado e deixe jeans, zíperes e toalhas para outra lavagem."
      ],
      [
        "Para tirar a água",
        "Apoie a peça numa toalha limpa e pressione suavemente, sem torcer. Deixe secar à sombra em local ventilado."
      ]
    ]
  },
  {
    "tag": "Organização",
    "cover": "/conteudos/organizacao.webp",
    "title": "Como guardar o sutiã sem amassar o bojo",
    "steps": [
      [
        "Deixe secar por completo",
        "Depois de lavar, devolva o formato ao bojo com as mãos. Deixe o sutiã secar apoiado em uma superfície plana e ventilada, sem pendurá-lo pelas alças."
      ],
      [
        "Na gaveta",
        "Feche os colchetes e alinhe os sutiãs um atrás do outro, todos virados para o mesmo lado. Evite virar um bojo do avesso para encaixá-lo no outro."
      ],
      [
        "Na mala",
        "Preencha o espaço interno dos bojos com meias limpas e macias. Coloque os sutiãs por cima das roupas e deixe objetos pesados em outro compartimento."
      ]
    ]
  },
  {
    "tag": "Guia de etiquetas",
    "cover": "/conteudos/etiquetas.webp",
    "title": "Pode ir na máquina? Aprenda a ler a etiqueta do pijama",
    "steps": [
      [
        "Bacia de lavagem",
        "O número dentro da bacia é a temperatura máxima da água em graus Celsius. Uma mão dentro dela indica lavagem manual. A bacia riscada indica que a peça não deve ser lavada em água."
      ],
      [
        "Traços embaixo da bacia",
        "Um traço pede um processo suave e dois pedem um processo muito suave. Ajuste o programa da máquina e reduza a carga para evitar atrito."
      ],
      [
        "Triângulo e quadrado",
        "Triângulo riscado significa que não se deve usar alvejante. Um quadrado com um círculo dentro e um X por cima indica que a secadora de tambor é proibida."
      ],
      [
        "Ferro de passar",
        "Ferro riscado significa que a peça não pode ser passada. Quando há pontos dentro do ferro, quanto menos pontos, menor o calor permitido."
      ]
    ]
  },
  {
    "tag": "Secagem",
    "cover": "/conteudos/secagem.webp",
    "title": "Do tanque ao varal sem esticar as alças da camisola",
    "steps": [
      [
        "Retire o excesso de água",
        "Confira a etiqueta. Se a lavagem em água for permitida, apoie o tecido molhado com as duas mãos ao tirá-lo do tanque. Evite levantar a camisola só pelas alças."
      ],
      [
        "Escolha o apoio",
        "Se a etiqueta pedir secagem na horizontal, estenda a peça sobre uma toalha seca em uma superfície plana e ventilada. Troque a toalha se ficar úmida."
      ],
      [
        "Se puder usar o varal",
        "Distribua o peso da camisola sobre a barra, longe de superfícies ásperas. Evite prender a renda ou o elástico com pregadores. Guarde só depois que as costuras também estiverem secas."
      ]
    ]
  },
  {
    "tag": "Caimento",
    "cover": "/conteudos/caimento.webp",
    "title": "Baby doll ou camisola? Como escolher para dormir",
    "steps": [
      [
        "Observe como você dorme",
        "Se você se mexe bastante e prefere um short, experimente um baby doll. Se o elástico na cintura incomoda, uma camisola soltinha pode ser mais agradável."
      ],
      [
        "Compare com uma peça sua",
        "Abra seu pijama favorito sobre a cama. Meça o comprimento e a largura de uma lateral à outra na altura do quadril, sem esticar. Compare com as medidas da peça aberta, não com a circunferência do corpo."
      ],
      [
        "Olhe os detalhes",
        "Confira a presença de alças reguláveis, o tipo de elástico e onde ficam as costuras. Se estiver em dúvida, peça as medidas do modelo pelo WhatsApp."
      ]
    ]
  }
]
$data$::jsonb) with ordinality as items(entry,pos);
