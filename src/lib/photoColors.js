import { normalizeSearch } from './catalogFilters.js'

// Fotos do catálogo anterior, sem campo de cor. A identificação independe da ordem.
const legacyColors = {
  "6767ba98-cba0-4b23-b76a-a0e27ccd1a9c": {
    "1797475527124-0-omega_image_0-2-.webp": "Preto",
    "1797475456121-0-47ba80b3-8496-4e6a-b3c3-1bc8bb296eeb.webp": "Preto",
    "1797475656552-0-135b37be-12ec-49de-8687-8c9a5afe3ffd.webp": "Rosa",
    "1797475775614-0-a6179a34-2e50-480b-b064-f6f6c5f73958.webp": "Vermelho"
  },
  "8c85ef92-fa01-41ec-876b-cfa7412f47a3": {
    "1797476238209-0-omega_image_0-3-.webp": "Rosa",
    "1797476238925-1-00fbfba0-5d40-41e4-8b55-777b7ab49505.webp": "Rosa",
    "1797476239529-2-omega_image_0-4-.webp": "Branco",
    "1797476240114-3-bc08752c-3164-4b25-8bd5-7ac101002444.webp": "Branco"
  }
}

export function photoColor(product, media) {
  if (media?.type !== 'image') return
  const filename = media.src?.split(/[?#]/)[0].split('/').pop()
  const color = media.color || (media.view ? null : legacyColors[product.id]?.[filename])
  if (!color) return
  return product.colors?.find(option => normalizeSearch(option) === normalizeSearch(color))
}

export function photoIndex(product, media, color) {
  if (!color) return -1
  const front = media.findIndex(item => item.view === "front" && photoColor(product, item) === color)
  return front >= 0 ? front : media.findIndex(item => photoColor(product, item) === color)
}

export function initialLink(product, item) {
  if (item.photo_view) return {color:item.photo_color || '', view:item.photo_view}
  const color = photoColor(product,{src:item.url,type:item.media_type}) || ''
  if (!color) return {color:'',view:'general'}
  const file = item.url.split('/').pop().split('?')[0]
  const view = /^(1797476238925|1797476240114)-/.test(file) ? 'back'
    : file.startsWith('1797475456121-') ? 'detail' : 'front'
  return {color,view}
}

export function linkError(colors, links) {
  const pairs = new Set()
  for (const link of links) {
    if (!link || link.view === 'general') continue
    if (!colors.includes(link.color)) return 'Escolha uma cor cadastrada ou deixe a foto como geral.'
    if (link.view === 'detail') continue
    const key = normalizeSearch(link.color) + ':' + link.view
    if (pairs.has(key)) return 'Há duas fotos de ' + (link.view === 'front' ? 'frente' : 'costas') + ' em ' + link.color + '. Marque a extra como detalhe.'
    pairs.add(key)
  }
  return ''
}

export function photoLabel(product,item,index) {
  if (item.type === 'video') return 'Ver vídeo'
  const view = {front:'Frente',back:'Costas',detail:'Detalhe'}[item.view]
  return ['Ver foto '+(index+1),photoColor(product,item),view].filter(Boolean).join(' · ')
}
