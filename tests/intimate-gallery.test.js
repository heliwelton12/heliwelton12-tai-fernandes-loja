import test from 'node:test'
import assert from 'node:assert/strict'
import { withStoreCover } from '../src/lib/intimateCatalog.js'
import { getSecondaryPhoto } from '../src/lib/catalogFilters.js'

const photo = { type:'image', src:'info.webp', id:'7d492f37-a180-4d2d-a5c0-fd3095a037a9' }
const video = { type:'video', src:'demo.mp4', isCover:false }
const item = { id:'43d9f436-0925-4963-b06f-1afd447742bd', categorySlug:'sex-shop', media:[photo, video], images:[photo.src] }
test('SUC-01 substitui a ficha pela capa sem perder o vídeo nem alterar o cadastro', () => {
  const result = withStoreCover(item)
  assert.deepEqual(result.media.map(m=>m.src), ['/products/suc-01.webp',video.src])
  assert.deepEqual(result.images, [result.image])
  assert.equal(getSecondaryPhoto(result),'')
  assert.equal(item.media[0].src,'info.webp')
})
test('A capa escolhida depois pela Tai tem prioridade e não há segunda imagem',()=>{
  const next = withStoreCover({...item,media:[{ type:'image', src:'nova.webp' },photo]})
  assert.deepEqual(next.images,['nova.webp'])
  assert.equal(next.media.length,1)
})
test('Rosa mantém foto e vídeo. Outras categorias mantêm a galeria inteira',()=>{
  const rose = {...item,id:'rose',media:[video,photo]}
  assert.deepEqual(withStoreCover(rose).media.map(m=>m.src),[photo.src,video.src])
  const other = {...item,categorySlug:'pijamas',media:[photo,photo,video]}
  assert.equal(withStoreCover(other),other)
})
