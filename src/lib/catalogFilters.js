import {activeVariants, availableVariants, isInventorySoldOut, stockKnown} from './inventory.js'
export const DEFAULT_CATALOG_FILTERS = Object.freeze({
  size: '',
  color: '',
  availability: '',
  minPrice: '',
  maxPrice: '',
  sort: 'recent',
})

export function normalizeSearch(value) {
  return String(value ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').trim()
}

export function isSoldOut(product) {
  return product.status === 'sold_out' || product.soldOut === true || isInventorySoldOut(product)
}

function variantsOf(product) {
  return activeVariants(product)
}

function variantValues(product, field, fallbackField) {
  const variants = variantsOf(product)
  return variants.length
    ? variants.map((variant) => variant[field])
    : product[fallbackField] || []
}

export function getFilterOptions(products) {
  const uniqueSorted = (values) => [...new Map(values.filter(Boolean).map(value=>[normalizeSearch(value),value.trim()])).values()]
    .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))
  const sizes = uniqueSorted(products.flatMap((product) => variantValues(product, 'size', 'sizes')))
  const usualSizes = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG']
  sizes.sort((a, b) => {
    const index = (value) => usualSizes.includes(value) ? usualSizes.indexOf(value) : usualSizes.length
    return index(a) - index(b) || a.localeCompare(b, 'pt-BR', { numeric: true })
  })
  return {
    sizes,
    colors: uniqueSorted(products.flatMap((product) => variantValues(product, 'color', 'colors'))),
  }
}

export function matchesSearch(product, search) {
  const query = normalizeSearch(search)
  if (!query) return true
  const haystack = normalizeSearch([product.name, product.originalName, product.category, product.description].join(' '))
  return query.split(/\s+/).every((word) => haystack.includes(word))
}

export function hasCatalogFilters(filters, search = '') {
  return Boolean(filters.size || filters.color || filters.availability || filters.minPrice !== '' && filters.minPrice != null || filters.maxPrice !== '' && filters.maxPrice != null || search.trim())
}

export function filterCatalog(products, filters = DEFAULT_CATALOG_FILTERS, search = '') {
  const result = products.filter((product) => {
    if (!matchesSearch(product, search)) return false
    if (filters.minPrice != null && filters.minPrice !== '' && Number(product.price) < Number(filters.minPrice)) return false
    if (filters.maxPrice != null && filters.maxPrice !== '' && Number(product.price) > Number(filters.maxPrice)) return false
    if (filters.availability === 'available' && isSoldOut(product)) return false
    if (filters.availability === 'sold_out' && !isSoldOut(product)) return false
    if (filters.availability === 'confirmed' && (isSoldOut(product)||!availableVariants(product).some(v=>stockKnown(v)&&(!filters.size||v.size===filters.size)&&(!filters.color||normalizeSearch(v.color)===normalizeSearch(filters.color)))))return false
    if (filters.availability === 'unknown' && (isSoldOut(product)||((product.variants||[]).length>0&&!availableVariants(product).some(v=>!stockKnown(v)&&(!filters.size||v.size===filters.size)&&(!filters.color||normalizeSearch(v.color)===normalizeSearch(filters.color))))))return false
    if (filters.size || filters.color) {
      const variants = filters.availability==='available'?availableVariants(product):variantsOf(product)
      if (variants.length) {
        return variants.some((variant) =>
          (!filters.size || variant.size === filters.size) &&
          (!filters.color || normalizeSearch(variant.color) === normalizeSearch(filters.color))
        )
      }
      if ((product.variants||[]).length) return false
      return (!filters.size || (product.sizes || []).includes(filters.size)) &&
        (!filters.color || (product.colors || []).some(color=>normalizeSearch(color)===normalizeSearch(filters.color)))
    }
    return true
  })
  if (filters.sort === 'price-asc') return result.sort((a, b) => Number(a.price) - Number(b.price))
  if (filters.sort === 'price-desc') return result.sort((a, b) => Number(b.price) - Number(a.price))
  if (filters.sort === 'name') return result.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  return result.reverse().sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0))
}

export function getSecondaryPhoto(product) {
  const cover = product.media?.find(item => item.src === product.image)
  if (cover?.color) {
    const other = product.media.filter(item=>item.type === "image" && item.color === cover.color && item.src !== product.image)
    return other.find(item=>item.view === (cover.view === "back" ? "front" : "back"))?.src || other[0]?.src || ""
  }
  const photos = (product.media || []).filter((media) => media.type === 'image').map((media) => media.src)
  return [...photos, ...(product.images || [])].find((src) => src && src !== product.image) || ''
}

export function getInitialSelection(product, filters = DEFAULT_CATALOG_FILTERS) {
  const variants = availableVariants(product)
  if (variants.length) {
    const choice = variants.find((variant) =>
      (!filters.size || variant.size === filters.size) &&
      (!filters.color || normalizeSearch(variant.color) === normalizeSearch(filters.color))
    ) || variants[0]
    return { size: choice.size || '', color: choice.color || '' }
  }
  const sizes = product.sizes || []
  const colors = product.colors || []
  return {
    size: sizes.includes(filters.size) ? filters.size : sizes[0] || '',
    color: colors.find(color=>normalizeSearch(color)===normalizeSearch(filters.color)&&filters.color) || colors[0] || '',
  }
}

export function displaySizes(sizes) {
  return [...new Set(['PP','P','M','G','GG', ...sizes])]
}
