import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_CATALOG_FILTERS, filterCatalog, getFilterOptions, getSecondaryPhoto, hasCatalogFilters, normalizeSearch, getInitialSelection } from '../src/lib/catalogFilters.js'

const products = [
  { id: 'a', name: 'Conjunto Rosé', category: 'Conjuntos', description: 'Renda delicada', price: 38, createdAt: '2026-12-20', status: 'available', variants: [{ size: 'M', color: 'Rosa', active: true }, { size: 'G', color: 'Preto', active: true }, { size: 'GG', color: 'Verde', active: false }] },
  { id: 'b', name: 'Conjunto Bela', category: 'Conjuntos', price: 25, createdAt: '2026-12-22', status: 'sold_out', sizes: ['P', 'M'], colors: ['Preto'] },
  { id: 'c', name: 'Conjunto Clara', category: 'Conjuntos', price: 45, createdAt: '2026-12-21', status: 'available', sizes: ['M'], colors: ['Preto', 'Branco'] },
]
const ids = (items) => items.map(({ id }) => id)
const filters = (value) => ({ ...DEFAULT_CATALOG_FILTERS, ...value })

test('busca sem acentos e com múltiplas palavras na descrição', () => {
  assert.equal(normalizeSearch('  ROSÉ  '), 'rose')
  assert.deepEqual(ids(filterCatalog(products, filters({}), 'rose renda')), ['a'])
})

test('tamanho e cor devem pertencer à mesma variante ativa', () => {
  assert.deepEqual(ids(filterCatalog(products, filters({ size: 'M', color: 'Preto' }))), ['b', 'c'])
  assert.deepEqual(ids(filterCatalog(products, filters({ size: 'G', color: 'Preto' }))), ['a'])
  assert.deepEqual(ids(filterCatalog(products, filters({ size: 'GG', color: 'Verde' }))), [])
})

test('filtros de disponibilidade e ordenação não modificam catálogo original', () => {
  assert.deepEqual(ids(filterCatalog(products, filters({ availability: 'available', sort: 'price-asc' }))), ['a', 'c'])
  assert.deepEqual(ids(filterCatalog(products, filters({ availability: 'sold_out' }))), ['b'])
  assert.deepEqual(ids(filterCatalog(products, filters({ sort: 'price-desc' }))), ['c', 'a', 'b'])
  assert.deepEqual(ids(filterCatalog(products, filters({ sort: 'name' }))), ['b', 'c', 'a'])
  assert.deepEqual(ids(filterCatalog(products)), ['b', 'c', 'a'])
  assert.deepEqual(ids(products), ['a', 'b', 'c'])
})

test('opções de filtro omitem variantes inativas e ordenam tamanhos', () => {
  assert.deepEqual(getFilterOptions(products), { sizes: ['P','M','G'], colors: ['Branco','Preto','Rosa'] })
})

test('busca vazia e filtros padrão não são aplicados', () => {
  assert.equal(hasCatalogFilters(DEFAULT_CATALOG_FILTERS, '  '), false)
  assert.equal(hasCatalogFilters(filters({ color: 'Preto' })), true)
  assert.deepEqual(filterCatalog(products, filters({ color: 'Amarelo' })), [])
})

test('foto secundária ignora vídeos, duplicatas e galeria vazia', () => {
  const product = { image: 'capa.webp', media: [{ type: 'video', src: 'video.mp4' }, { type: 'image', src: 'capa.webp' }, { type: 'image', src: 'outra.webp' }] }
  assert.equal(getSecondaryPhoto(product), 'outra.webp')
  assert.equal(getSecondaryPhoto({ image: 'capa.webp', images: ['capa.webp'] }), '')
  assert.equal(getSecondaryPhoto({ image: 'capa.webp', images: ['capa.webp','foto2.webp'] }), 'foto2.webp')
})

test('a compra rápida preserva a variante filtrada quando existe', () => {
  assert.deepEqual(getInitialSelection(products[0], filters({ size: 'G' })), { size: 'G', color: 'Preto' })
  assert.deepEqual(getInitialSelection(products[2], filters({ color: 'Branco' })), { size: 'M', color: 'Branco' })
  assert.deepEqual(getInitialSelection(products[0], filters({ size: 'GG' })), { size: 'M', color: 'Rosa' })
})
test('cores iguais com capitalização distinta aparecem uma vez e filtram as duas peças',()=>{
 const a={id:'a',name:'A',colors:['Rosa e Branco']},b={id:'b',name:'B',colors:['Rosa e branco']}
 assert.equal(getFilterOptions([a,b]).colors.length,1)
 assert.equal(filterCatalog([a,b],filters({color:'Rosa e Branco'})).length,2)
})
