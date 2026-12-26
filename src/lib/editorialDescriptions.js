// Revisão editorial baseada nas descrições cadastradas. Mantém edições posteriores.
const revisions = [
  {
    "id": "96567ddd-615f-4229-acff-7c0015baaf79",
    "old": "Baby Doll Coelhinhos Candy, composto por blusinha de alças finas e short com cós elástico. Possui estampa divertida de personagens com orelhinhas de coelho, detalhes coloridos e acabamento em babadinhos. Confortável e perfeito para momentos de descanso.",
    "new": "Regata de alças finas e short com cós elástico. A estampa de personagens com orelhinhas de coelho e os babados no acabamento dão um toque divertido ao baby doll."
  },
  {
    "id": "5b44e130-3cdb-460f-ada1-864f37198774",
    "old": "Baby Doll Florzinha, composto por blusinha branca de alças finas e short rosa estampado com cós elástico. Confortável, delicado e perfeito para momentos de descanso.",
    "new": "Baby doll com blusa de alças finas e short estampado com cós elástico. A combinação da blusa branca com o short rosa é perfeita para quem gosta de estampas delicadas."
  },
  {
    "id": "e9b3623a-f2f5-4346-86b8-47110a2f5022",
    "old": "Baby Doll Florzinha Pink, composto por blusinha de alças finas e short com cós elástico. Possui estampa divertida da Florzinha, das Meninas Superpoderosas, e acabamento delicado em babadinhos. Confortável e ideal para momentos de descanso.",
    "new": "Blusa de alças finas e short com cós elástico, com estampa da Florzinha, das Meninas Superpoderosas. O acabamento em babados complementa o modelo."
  },
  {
    "id": "7db936c4-1978-49bb-b087-74ea2baa906a",
    "old": "Baby Doll Hello Kitty Gamer, com blusa branca de alças finas, estampa divertida e short azul-turquesa com cós elástico. Conforto e charme para suas noites!",
    "new": "Blusa branca de alças finas com estampa da Hello Kitty e short azul-turquesa com cós elástico. Um baby doll de duas peças para usar em casa."
  },
  {
    "id": "3d804937-7128-4030-b517-d30df3e99042",
    "old": "Baby Doll Love Hearts, composto por blusinha de alças finas e short com cós elástico. Possui estampa delicada de corações em tons de rosa, vermelho e preto, com acabamento ondulado. Leve, confortável e perfeito para momentos de descanso.",
    "new": "Baby doll de alças finas e short com cós elástico, estampado com corações em rosa, vermelho e preto. O acabamento ondulado acompanha o desenho da peça."
  },
  {
    "id": "fd40aca6-c1c5-4041-aec0-d3969cc5775f",
    "old": "Baby Doll Margarida Lilás, composto por blusinha de alças finas e short com cós elástico. Possui estampa divertida da Margarida com flores e poás brancos, além de acabamento delicado em babadinhos. Leve e confortável para momentos de descanso.",
    "new": "Blusa de alças finas e short com cós elástico. A estampa da Margarida com flores e poás brancos combina com o acabamento em babados."
  },
  {
    "id": "3d186809-28cb-4fdc-861f-b19d85278b8f",
    "old": "Baby Doll Mickey Green, composto por blusinha branca de alças finas com estampa do Mickey e short verde estampado com cós elástico e acabamento em babadinhos brancos. Confortável e perfeito para momentos de descanso.",
    "new": "Baby doll composto por blusa branca de alças finas com estampa do Mickey e short verde estampado. O short tem cós elástico e babados brancos."
  },
  {
    "id": "d5967207-100e-4c94-9171-94c7aba8eb8e",
    "old": "Baby Doll Mickey Melancia, composto por blusinha de alças finas e short com cós elástico. Possui estampa divertida do Mickey com melancias e acabamento delicado em babadinhos. Leve, confortável e perfeito para momentos de descanso.",
    "new": "Blusa de alças finas e short com cós elástico, em estampa de Mickey e melancias. O acabamento em babados completa o modelo."
  },
  {
    "id": "7a16c072-bd64-4875-990d-ff3976a835cc",
    "old": "Baby doll feminino com estampa encantadora da Minnie. Possui blusinha de alças finas e short com cós elástico, ambos com delicado acabamento franzido, proporcionando charme e conforto.",
    "new": "Baby doll com estampa da Minnie, blusa de alças finas e short com cós elástico. As duas peças têm acabamento franzido."
  },
  {
    "id": "9f05e2a0-8fae-4e5d-b99d-ca90d2a3182b",
    "old": "Baby Doll preto com alças ajustáveis, busto em renda floral e delicado laço. Acompanha short com cós elástico, proporcionando conforto e elegância para suas noites!",
    "new": "Blusa com alças ajustáveis, busto em renda floral e laço decorativo. Acompanha short com cós elástico."
  },
  {
    "id": "8456e308-df27-493f-8cde-a2bbfe6a3ede",
    "old": "Baby Doll branco com alças ajustáveis, busto em renda floral e delicado laço. Acompanha short com cós elástico e acabamento suave, proporcionando conforto e elegância!",
    "new": "Blusa de alças ajustáveis com renda floral no busto e laço decorativo. O short tem cós elástico."
  },
  {
    "id": "be9df8f8-e5ce-4216-8747-3457d58057b8",
    "old": "Baby Doll rosa com alças finas, busto em renda floral e delicado laço. Acompanha short com cós elástico, unindo charme e conforto para suas noites!",
    "new": "Baby doll com blusa de alças finas, busto em renda floral e laço decorativo. Acompanha short com cós elástico."
  },
  {
    "id": "d334dc8b-8ae5-499c-ba3a-8d6779cee8ea",
    "old": "Baby Doll vinho com alças ajustáveis, busto em renda floral e delicado laço. Acompanha short com cós elástico, proporcionando conforto e elegância para suas noites!",
    "new": "Blusa de alças ajustáveis com renda floral no busto e laço. O modelo acompanha short com cós elástico."
  },
  {
    "id": "1152e634-d3a9-4c4d-a5a4-f2755582dce2",
    "old": "Baby doll feminino com estampa encantadora de Stitch e Angel. Possui blusinha de alças finas e short com cós elástico, com acabamento delicado em babadinhos.",
    "new": "Baby doll com estampa de Stitch e Angel. Blusa de alças finas e short com cós elástico, com acabamento em babados."
  },
  {
    "id": "7058ab4e-15a3-4ed6-9425-e47c02ff9a7f",
    "old": "Baby Doll Stitch & Angel Encanto, composto por blusinha de alças finas e short com cós elástico. Estampa delicada com Stitch, Angel e corações, além de acabamento em babadinhos. Perfeito para noites confortáveis.",
    "new": "Blusa de alças finas e short com cós elástico, com estampa de Stitch, Angel e corações. Os babados dão detalhe ao acabamento."
  },
  {
    "id": "335e50f4-a204-4961-a47c-ed6598457eb8",
    "old": "Baby doll feminino com estampa encantadora de Stitch e Angel. Possui blusinha de alças finas e short com cós elástico, em tons de azul e rosa, com delicado acabamento em babadinhos.",
    "new": "Baby doll de duas peças com estampa de Stitch e Angel em tons de azul e rosa. Possui blusa de alças finas, short com cós elástico e babados no acabamento."
  },
  {
    "id": "596ce385-b9ed-4ae3-87f5-d6f403454ce6",
    "old": "Baby Doll Stitch & Angel Love, composto por blusinha branca de alças finas com estampa romântica e short preto estampado com cós elástico e acabamento ondulado branco. Confortável, delicado e ideal para momentos de descanso.",
    "new": "Blusa branca de alças finas estampada e short preto estampado com cós elástico. O acabamento branco ondulado contrasta com o short."
  },
  {
    "id": "62ec98e9-2e9e-4c3b-ae9f-6c546f3d0a53",
    "old": "Baby Doll Stitch & Angel Tie-Dye, composto por blusinha de alças finas e short com cós elástico. Possui estampa colorida em tons de azul e rosa, com detalhes delicados em babadinhos. Confortável e perfeito para momentos de descanso.",
    "new": "Blusa de alças finas e short com cós elástico, com estampa colorida em azul e rosa. O acabamento em babados acompanha a estampa."
  },
  {
    "id": "6466028c-d4de-491f-8d06-afcedf3ee296",
    "old": "Baby Doll Stitch Candy, composto por blusinha de alças finas e short com cós elástico. Possui estampa divertida do Stitch em tons de azul e lilás, com acabamento delicado em babadinhos. Confortável e ideal para momentos de descanso.",
    "new": "Baby doll com estampa do Stitch em tons de azul e lilás, composto por blusa de alças finas e short com cós elástico. Acabamento em babados."
  },
  {
    "id": "74d5e225-2466-4499-b8ef-dd0ac2072841",
    "old": "Baby Doll Stitch Corações Azul, composto por blusinha de alças finas e short com cós elástico. Possui estampa divertida do Stitch com corações em tons de azul e rosa, além de acabamento delicado em babadinhos. Confortável e perfeito para momentos de descanso.",
    "new": "Blusa de alças finas e short com cós elástico. A estampa do Stitch com corações azuis e rosas é acompanhada de babados."
  },
  {
    "id": "b8640ee2-d24c-4a5f-8b3f-98b3cacdd403",
    "old": "Baby Doll Stitch Donuts, composto por blusinha de alças finas e short com cós elástico. Possui estampa divertida do Stitch com rosquinhas coloridas e acabamento delicado em babadinhos. Leve e confortável para momentos de descanso.",
    "new": "Baby doll de duas peças com estampa do Stitch e rosquinhas coloridas. Blusa de alças finas, short com cós elástico e acabamento em babados."
  },
  {
    "id": "04ef6d56-1ae2-4869-b2df-11c97f49d35e",
    "old": "Baby doll feminino com estampa divertida do Stitch e donuts. Possui blusinha de alças finas e short com cós elástico, além de delicados babadinhos no acabamento.",
    "new": "Blusa de alças finas e short com cós elástico, com estampa de Stitch e donuts. Acabamento em babados."
  },
  {
    "id": "d17f612e-5c6c-4f88-b9e5-9403c982f421",
    "old": "Baby Doll Stitch Listras Lilás, composto por blusinha de alças finas e short com cós elástico. Possui estampa divertida do Stitch com listras lilás, pequenos corações e acabamento delicado em babadinhos. Leve e confortável para momentos de descanso.",
    "new": "Baby doll com estampa do Stitch, listras lilás e pequenos corações. A blusa tem alças finas e o short, cós elástico; acabamento em babados."
  },
  {
    "id": "ac166dfa-ef45-4d08-a657-2e7ce95960f5",
    "old": "Baby Doll Stitch Musical, composto por blusinha branca de alças finas com estampa do Stitch e short rosa estampado com cós elástico e acabamento delicado. Confortável e perfeito para momentos de descanso.",
    "new": "Blusa branca com alças finas e estampa do Stitch. Acompanha short rosa estampado com cós elástico."
  },
  {
    "id": "7abd3737-c905-48d2-abdf-2b5485594ac9",
    "old": "Baby Doll Stitch Musical Pink, composto por blusinha de alças finas e short com cós elástico. Possui estampa do Stitch com notas musicais e poás brancos, além de acabamento delicado em babadinhos. Confortável e perfeito para momentos de descanso.",
    "new": "Blusa de alças finas e short com cós elástico. Estampa do Stitch com notas musicais e poás brancos, com acabamento em babados."
  },
  {
    "id": "8427b84a-f658-4986-828c-f503c5626dbc",
    "old": "Baby Doll Sweet Ice Cream, composto por blusinha de alças finas e short com cós elástico. Possui estampa divertida de sorvetinhos e picolés, com acabamento delicado em babadinhos. Leve e confortável para momentos de descanso.",
    "new": "Baby doll com estampa de sorvetes e picolés. Composto por blusa de alças finas e short com cós elástico e acabamento em babados."
  },
  {
    "id": "8c85ef92-fa01-41ec-876b-cfa7412f47a3",
    "old": "Camisola delicada, disponível nas cores rosa e branco, com busto em renda floral, alças finas e detalhe de laço frontal. Possui saia soltinha em tecido leve, proporcionando conforto e um caimento elegante. Ideal para noites de charme e delicadeza.",
    "new": "Camisola curta com alças finas, busto em renda floral e laço no centro do decote. A saia tem caimento solto. Uma opção para dormir ou presentear."
  },
  {
    "id": "23251afd-30b4-4284-b9d1-355697bb2417",
    "old": "Conjunto de lingerie vermelho com estampa de corações, detalhes delicados em renda e acabamento romântico. Possui sutiã com aro, alças ajustáveis e calcinha fio dental combinando. Ideal para quem busca charme e elegância.",
    "new": "Sutiã com aro e alças ajustáveis, acompanhado de calcinha fio dental. A estampa de corações e os detalhes em renda dão acabamento ao conjunto."
  },
  {
    "id": "6767ba98-cba0-4b23-b76a-a0e27ccd1a9c",
    "old": "Conjunto de lingerie em tule com delicados bordados de corações e detalhes em renda preta. Possui sutiã com aro e alças ajustáveis, acompanhado de calcinha combinando. Uma peça romântica, elegante e cheia de charme.",
    "new": "Conjunto com sutiã de aro e alças ajustáveis e calcinha coordenada. O tule bordado com corações contrasta com os detalhes em renda preta."
  },
  {
    "id": "7c1cd46e-b664-4f91-90e3-3334297adbfc",
    "old": "Modelo com laços decorativos nas taças e tiras na cintura.",
    "new": "Lingerie com laços decorativos nas taças e tiras que contornam a cintura."
  },
  {
    "id": "775f9a37-fca1-4e98-998c-5f90339d8907",
    "old": "Modelo com estampa de corações, detalhes em renda e laço central.",
    "new": "Lingerie estampada com corações, detalhes em renda e laço central."
  },
  {
    "id": "826fa898-0928-4be0-b3fa-85319838fa48",
    "old": "Modelo com laços decorativos nas taças, tiras finas e calcinha combinando.",
    "new": "Modelo de tiras finas com laços decorativos nas taças e calcinha coordenada."
  },
  {
    "id": "b2cb3d61-e477-4338-a691-d3975dea6705",
    "old": "Modelo em renda com tiras decorativas na cintura e nas pernas.",
    "new": "Lingerie com detalhes em renda e tiras decorativas na cintura e nas pernas."
  },
  {
    "id": "618ab633-e0ec-4598-8257-99f0ba6a5a44",
    "old": "Pijama feminino preto com delicada estampa de pequenos corações vermelhos, brancos e rosados. Composto por blusa de manga curta com gola redonda e short com cintura elástica. Seu visual moderno e romântico proporciona uma combinação de conforto, praticidade e elegância. Perfeito para noites de descanso e momentos de relaxamento.",
    "new": "Pijama de duas peças com blusa de manga curta e gola redonda, e short com cintura elástica. Estampa de pequenos corações vermelhos, brancos e rosados sobre fundo preto."
  },
  {
    "id": "1a9bb13e-35cd-45ad-8ba4-c28352ee73db",
    "old": "Pijama feminino rosa pink com estampa divertida de beijinhos e corações em tons de rosa-claro. Composto por blusa de manga curta com gola redonda e short com cintura elástica. Seu visual vibrante e romântico combina conforto, personalidade e estilo. Ideal para noites de descanso e momentos especiais de relaxamento.",
    "new": "Blusa de manga curta com gola redonda e short com cintura elástica. A estampa de beijinhos e corações em rosa-claro contrasta com o fundo pink."
  },
  {
    "id": "05e7fc8b-94fb-434d-b2c6-2e4a8a517d3b",
    "old": "Pijama feminino amarelo com divertida estampa de abelhinhas e flores delicadas. Composto por blusa de manga curta com decote em V e short com cintura elástica. Seu design alegre e encantador combina conforto, praticidade e delicadeza. Ideal para noites tranquilas e momentos de descanso cheios de charme.",
    "new": "Pijama com estampa de abelhinhas e flores. A blusa tem mangas curtas e decote em V; o short, cintura elástica."
  },
  {
    "id": "6b3f97d5-b580-475e-8236-e291e9b7b4a4",
    "old": "Pijama feminino com delicada estampa de moranguinhos sobre fundo rosa-claro. Composto por blusa de manga curta com decote em V, fechamento frontal por botões brancos e short com cintura elástica. Os acabamentos brancos valorizam o visual romântico e encantador. Uma combinação perfeita de conforto, delicadeza e estilo para suas noites de descanso.",
    "new": "Pijama curto com estampa de morangos sobre fundo rosa-claro. A blusa tem mangas curtas, decote em V e botões brancos. Acompanha short com cintura elástica."
  },
  {
    "id": "88a20230-cd3e-4b6f-a137-b81646a28cc1",
    "old": "Pijama feminino com encantadora estampa de ursinhos e pequenos corações sobre fundo rosa salmão. Composto por blusa de manga curta com gola redonda e short com cintura elástica. Seu design delicado e caimento confortável são ideais para noites tranquilas e momentos de relaxamento. Uma combinação de fofura, praticidade e estilo.",
    "new": "Blusa de manga curta e gola redonda com estampa de ursinhos e corações em fundo rosa salmão. Acompanha short com cintura elástica."
  },
  {
    "id": "26f24a5b-4274-4e73-9ce1-e84ccec6a8b5",
    "old": "Pijama curto feminino azul-marinho com estampa delicada de coelhinhos e detalhes florais. Possui blusa de botões, mangas curtas e short com cós elástico, além de acabamento branco que traz charme à peça.",
    "new": "Pijama curto com estampa de coelhinhos e motivos florais sobre fundo azul-marinho. Blusa de manga curta com botões e short com cós elástico; acabamento branco."
  },
  {
    "id": "0218ec9d-397e-4a14-bb2a-a919dd628691",
    "old": "Pijama curto feminino com delicada estampa de girassóis e abelhinhas. Possui blusa de botões, mangas curtas e short com cós elástico, além de acabamento em preto que dá um charme especial à peça.",
    "new": "Pijama com estampa de girassóis e abelhinhas, blusa de manga curta com botões e short com cós elástico. O acabamento preto contorna as peças."
  },
  {
    "id": "d2154cb8-0110-4dea-b89b-c6ed90b45e06",
    "old": "Pijama curto feminino com estampa delicada, blusa de botões e short com cós elástico. Leve, confortável e perfeito para momentos de descanso.",
    "new": "Pijama curto estampado, com blusa de botões e short com cós elástico. Uma opção prática para a rotina em casa."
  },
  {
    "id": "c213732d-3aa2-4936-828e-10f342c8f4be",
    "old": "Pijama curto feminino com estampa floral colorida e delicada. Possui blusa de botões, mangas curtas e short com cós elástico, além de acabamento branco que traz um toque especial à peça.",
    "new": "Pijama curto de estampa floral colorida, com blusa de manga curta e botões, short com cós elástico e acabamento branco."
  },
  {
    "id": "0b92d8cc-79dd-40aa-a6ba-62fb8de05995",
    "old": "Pijama feminino vermelho com estampa romântica de lacinhos e corações em tons de rosa, preto e branco. Composto por blusa de manga curta com gola redonda e short com cintura elástica. Sua cor vibrante e seus detalhes delicados unem charme, conforto e personalidade. Ideal para noites aconchegantes e momentos de relaxamento com muito estilo.",
    "new": "Blusa de manga curta com gola redonda e short com cintura elástica. A estampa de laços e corações em rosa, preto e branco destaca-se no fundo vermelho."
  },
  {
    "id": "2d6a1a10-d6fd-4391-8b21-ffa936c784f3",
    "old": "Pijama feminino composto por blusa de manga curta com decote em V, fechamento frontal por botões rosa pink e short com cintura elástica. A combinação do azul-marinho com acabamentos em pink traz charme e elegância ao conjunto. Ideal para noites de descanso e momentos de conforto, sem abrir mão do estilo.",
    "new": "Pijama azul-marinho de duas peças. Blusa de manga curta com decote em V e botões pink, short com cintura elástica e acabamentos contrastantes."
  },
  {
    "id": "2e37abe8-d3d0-40c3-a573-aff8c2146dc4",
    "old": "Pijama feminino com divertida estampa de unicórnios, arco-íris e estrelinhas. Composto por blusa de manga curta com decote em V, fechamento frontal por botões brancos e short com cintura elástica. Os acabamentos brancos complementam o visual delicado e encantador. Perfeito para noites de descanso com conforto, alegria e estilo.",
    "new": "Pijama com estampa de unicórnios, arco-íris e estrelas. Blusa de manga curta, decote em V e botões brancos; short com cintura elástica."
  },
  {
    "id": "4301e657-2ae2-4dda-9624-a68cb733a0f9",
    "old": "Pijama feminino com delicada estampa de lacinhos brancos e rosados sobre fundo cinza-pérola. Composto por blusa de manga curta com decote em V, fechamento frontal por botões brancos e short com cintura elástica. Os acabamentos em rosa realçam a delicadeza e a elegância do conjunto. Ideal para noites de descanso com conforto, charme e romantismo.",
    "new": "Pijama de manga curta com decote em V, botões brancos e short com cintura elástica. A estampa de laços brancos e rosados aparece sobre fundo cinza-pérola."
  },
  {
    "id": "938dc97a-013f-4474-ac36-e41a350042a8",
    "old": "Pijama feminino lilás com delicada estampa de coelhinhos em estilo de quadrinhos. Composto por blusa de manga curta com decote em V e short com cintura elástica. A tonalidade lavanda transmite leveza e delicadeza, enquanto a modelagem proporciona conforto e praticidade. Perfeito para noites aconchegantes e momentos de descanso.",
    "new": "Pijama com estampa de coelhinhos em quadrinhos. Blusa de manga curta com decote em V e short com cintura elástica."
  },
  {
    "id": "04fa3604-2006-488c-ad5a-9208b616c842",
    "old": "Pijama feminino de duas peças, composto por blusa de manga curta com decote em V, fechamento frontal por botões e short com cintura elástica. A cor pink vibrante com acabamentos em preto proporciona um visual moderno e elegante. Ideal para noites de descanso e momentos de relaxamento, unindo conforto, praticidade e estilo.",
    "new": "Blusa de manga curta com decote em V e fechamento por botões, acompanhada de short com cintura elástica. O pink contrasta com os acabamentos pretos."
  }
]
const byId = new Map(revisions.map(r=>[r.id,r]))
export function editorialDescription(id, description){
 const revision=byId.get(id)
 return revision&&description===revision.old?revision.new:description||''
}
export {revisions}

