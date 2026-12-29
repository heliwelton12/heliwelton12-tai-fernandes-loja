// Defaults scoped to the four original products. Saved catalog edits take priority.
const defaults = {
  'ed5d05e2-66a2-438f-85c7-841d5c15483f': {
    name: 'Vibrador sugador em formato de rosa',
    description: 'Função: Sucção para estimulação externa do clitóris.\nFormato: Corpo arredondado com abertura central em forma de rosa.\nControle: Botão frontal.',
  },
  'cb18bd84-8b96-48b6-b4eb-c0602924368e': {
    name: 'Vibrador feminino Varinha Mágica',
    description: 'Função: Vibração com cabeça arredondada.\nModos: 20 padrões de vibração.\nVelocidades: 8 níveis de intensidade.\nControles: Botões no cabo para alternar modos e ajustar a velocidade.',
  },
  'adb0891a-8246-4497-8019-604db2d95e0d': {
    name: 'Vibrador lilás multivelocidade',
    description: 'Função: Vibração com ajuste de velocidade.\nAcabamento: Toque macio.\nAlimentação: 1 pilha AA.\nRuído: Modelo descrito como silencioso na imagem do produto.',
  },
  '43d9f436-0925-4963-b06f-1afd447742bd': {
    name: 'Estimulador por sucção para clitóris e mamilos',
    description: 'Função: Sucção localizada para clitóris e mamilos.\nControles: Três botões no corpo do aparelho.\nAlimentação: Recarga por cabo USB.\nFormato: Cabo curvo e bocal transparente.',
  },
}
const localIds = Object.keys(defaults)

export function withProductCopy(product) {
  const local = /^sexshop-0[1-4]$/.test(product.id)
  const info = defaults[local ? localIds[Number(product.id.slice(-1)) - 1] : product.id]
  if (!info) return product
  const generic = /^Produto Sex Shop 0[1-4]$/i.test(product.name)
  return {
    ...product,
    name: generic ? info.name : product.name,
    description: product.description ?? info.description,
  }
}

export function isIntimate(item) {
  return item.categorySlug === 'sex-shop' || item.category === 'Sex Shop'
}

export function detailRows(text = '') {
  return text.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
    const colon = line.indexOf(':')
    return colon > 0 && colon < 35 && line.slice(colon+1).trim()
      ? [line.slice(0,colon).trim(),line.slice(colon+1).trim()]
      : ['',line]
  })
}
