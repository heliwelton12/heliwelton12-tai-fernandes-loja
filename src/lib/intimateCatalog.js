// Defaults scoped to the four original products. Saved catalog edits take priority.
const defaults = {
  'ed5d05e2-66a2-438f-85c7-841d5c15483f': {
    name: 'Vibrador sugador em formato de rosa',
    description: 'Função: Sucção para estimulação externa do clitóris.\nFormato: Corpo arredondado com abertura central em forma de rosa.\nControle: Botão frontal.',
  },
  'cb18bd84-8b96-48b6-b4eb-c0602924368e': {
    name: 'Massageador Varinha Mágica recarregável',
    originalName: 'Vibrador Feminino Varinha Mágica',
    photo: 'varinha-magica',
    originalPhoto: '5c557380-26d4-4de6-bc11-432bae66efb9',
    description: 'Função: Vibração com 20 modos e 8 velocidades.\nMaterial: Silicone macio.\nAlimentação: Recarregável.\nFormato: Portátil, com cabeça arredondada.\nControles: Botões no cabo para alternar modos e ajustar a velocidade.',
  },
  'adb0891a-8246-4497-8019-604db2d95e0d': {
    name: 'Vibrador Rabbit Jelly lilás',
    originalName: 'Vibrador lilás multivelocidade',
    photo: 'rabbit-jelly',
    originalPhoto: '507b4bdc-b87c-49a6-bd19-76a843e8a714',
    description: 'Função: Vibração com ajuste de velocidade.\nFormato: Haste com estimulador externo lateral.\nAcabamento: Toque macio.\nAlimentação: 1 pilha AA.\nRuído: Descrito como silencioso na ficha técnica.',
  },
  '43d9f436-0925-4963-b06f-1afd447742bd': {
    name: 'Estimulador por sucção SUC-01',
    originalName: 'Vibrador Estimulador Sugador de Clitóris e Mamilo',
    photo: 'suc-01',
    originalPhoto: '7d492f37-a180-4d2d-a5c0-fd3095a037a9',
    description: 'Função: 10 frequências de sucção.\nIndicação: Estimulação externa de clitóris e mamilos.\nControles: Três botões no corpo do aparelho.\nAlimentação: Recarga por cabo USB.\nFormato: Cabo curvo e bocal transparente.\nCores: Foto ilustrativa. Confirme a cor disponível com a Tai antes de finalizar.',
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
    name: generic || product.name === info.originalName ? info.name : product.name,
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

// Uma foto na vitrine do Sex Shop. Os arquivos originais permanecem no painel.
export function withStoreCover(product) {
  if (!isIntimate(product)) return product
  const local = /^sexshop-0[1-4]$/.test(product.id)
  const info = defaults[local ? localIds[Number(product.id.slice(-1)) - 1] : product.id]
  const media = product.media || []
  const first = media.find(m => m.type === 'image' && m.src)
  const useSupplied = info?.photo && (local || first?.id === info.originalPhoto)
  const image = useSupplied ? '/products/' + info.photo + '.webp'
    : first?.src || product.image || product.images?.[0] || ''
  const gallery = image ? [{ ...first, type: 'image', src: image, isCover: true }] : []
  const videos = media.filter(m => m.type === 'video' && m.src)
  if (!videos.length && product.video) videos.push({ type: 'video', src: product.video })
  gallery.push(...videos.map(video => ({ ...video, isCover: false })))
  return { ...product, image, images: image ? [image] : [], media: gallery }
}
