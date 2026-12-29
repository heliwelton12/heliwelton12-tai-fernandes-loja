import test from 'node:test'
import assert from 'node:assert/strict'
import { filterCatalog, hasCatalogFilters, DEFAULT_CATALOG_FILTERS } from '../src/lib/catalogFilters.js'
const items = [0, 35, 55, 55.01, 60, 90].map((price,i)=>({
  price, name: i===4 ? 'Rosa' : 'Conjunto', variants:[{size:'M',color:i===3?'Preto':'Branco'}],
}))
test('Faixa inclusiva com centavos e preço zero',()=>{
  const range={minPrice:55.01,maxPrice:60,sort:'price-asc'}
  assert.deepEqual(filterCatalog(items,range).map(p=>p.price),[55.01,60])
  assert.equal(hasCatalogFilters({maxPrice:0}),true)
  assert.deepEqual(filterCatalog(items,{maxPrice:0}),[items[0]])
  assert.deepEqual(filterCatalog(items,{minPrice:35,maxPrice:35}),[items[1]])
  assert.equal(filterCatalog(items,DEFAULT_CATALOG_FILTERS).length,items.length)
})
test('Preço respeita busca, variantes e ordenação',()=>{
  const range={minPrice:55,maxPrice:90,sort:'price-desc',size:'M',color:'Branco'}
  assert.deepEqual(filterCatalog(items,range,'conjunto').map(p=>p.price),[90,55])
  assert.deepEqual(filterCatalog(items,{...range,maxPrice:54.99}),[])
})
