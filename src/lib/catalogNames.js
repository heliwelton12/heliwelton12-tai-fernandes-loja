// Revisão editorial de nomes existentes. A migração usa as mesmas chaves e
// mantém IDs, slugs, imagens, categorias, variantes e estoque.
export const catalogNameChanges = [
  ['Camisolas','Camisola Encanto Rosé','Encanto de Renda'],
  ['Conjuntos','Conjunto Amor em Renda','Amor em Renda'],
  ['Conjuntos','Conjunto Encanto de Corações','Encanto de Corações'],
  ['Lingeries','Lingerie 03','Laços de Paixão','Modelo com laços decorativos nas taças, tiras finas e calcinha combinando.'],
  ['Lingeries','Lingerie 02','Charme em Laços','Modelo com laços decorativos nas taças e tiras na cintura.'],
  ['Lingeries','Lingerie 04','Renda e Desejo','Modelo em renda com tiras decorativas na cintura e nas pernas.'],
  ['Lingeries','Lingerie Rosa com Bolinha','Doce Coração','Modelo com estampa de corações, detalhes em renda e laço central.'],
  ...[
    'Laços de Amor','Sonho de Lavanda','Doce Beijo','Doce Mel','Coração Noturno','Doce Ursinho','Pérola Romântica','Doce Morango','Mundo Encantado','Marine Charm'
  ].map(n=>['Pijamas','Pijama Feminino '+n,n]),
  ['Pijamas','Pijama Feminino Pink Charm','Sweet Charm'],
  ...[
    ['Jardim Encantado','Jardim Encantado'],['Encanto de Coelhinhos','Encanto de Coelhinhos'],['Jardim de Girassóis','Jardim de Girassóis'],['Jardim Rosé','Jardim Delicado']
  ].map(([a,b])=>['Pijamas','Pijama Curto Feminino '+a,b]),
  ...[
    ['Branco com Renda','Pérola de Renda'],['Preto com Renda','Noite de Renda'],['Vinho com Renda','Renda Majestosa'],['Rosa com Renda','Renda Delicada'],
    ['Hello Kitty Gamer','Hello Kitty Gamer'],['Stitch Listras Lilás','Stitch Listras'],['Stitch Corações Azul','Stitch Corações'],['Margarida Lilás','Margaridas'],
    ['Stitch Donuts','Stitch Donuts'],['Love Hearts','Love Hearts'],['Sweet Ice Cream','Sweet Ice Cream'],['Mickey Melancia','Mickey Melancia'],
    ['Stitch Musical Pink','Stitch Musical Candy'],['Florzinha Pink','Florzinha do Campo'],['Coelhinhos Candy','Coelhinhos Candy'],
    ['Stitch & Angel Encanto','Stitch & Angel Encanto'],['Mickey Green','Mickey Adventure'],['Stitch Candy','Stitch Candy'],
    ['Stitch & Angel Tie-Dye','Stitch & Angel Tie-Dye'],['Stitch & Angel Love','Stitch & Angel Love'],
    ['Stitch Musical','Stitch Musical'],['Florzinha','Florzinha'],['Feminino Stitch & Angel Floral','Stitch & Angel Floral'],
    ['Feminino Stitch Donuts','Stitch Donuts Classic'],['Feminino Stitch & Angel','Stitch & Angel Duo'],['Feminino Minnie Charm','Minnie Charm']
  ].map(([a,b])=>['Baby Doll','Baby Doll '+a,b])
]
const changes=new Map(catalogNameChanges.map(([category,name,next,description])=>[category+'\n'+name,{name:next,description}]))

// Permite conferir a revisão no preview antes da atualização definitiva no banco.
// Nome já editado no painel tem precedência por não corresponder à chave antiga.
export function presentCatalogProduct(product){
  const edit=changes.get(product.category+'\n'+product.name)
  if(!edit)return product
  return {...product,originalName:product.name,name:edit.name,description:product.description?.trim()||edit.description||''}
}
