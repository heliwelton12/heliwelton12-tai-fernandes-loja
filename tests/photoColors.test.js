import test from 'node:test'
import assert from 'node:assert/strict'
import { photoIndex, photoColor } from '../src/lib/photoColors.js'

const product = {id:'8c85ef92-fa01-41ec-876b-cfa7412f47a3', colors:['Rosa','Branco']}
const white = {type:'image',src:'https://example.com/1797476239529-2-omega_image_0-4-.webp?width=500'}
const pink = {type:'image',src:'1797476238209-0-omega_image_0-3-.webp'}
test('Fotos vinculadas mesmo após reordenar a galeria ou inserir vídeo',()=>{
  assert.equal(photoIndex(product,[pink,white],'Branco'),1)
  assert.equal(photoIndex(product,[white,pink],'Rosa'),1)
  assert.equal(photoIndex(product,[{...white,type:'video'},white],'Branco'),1)
  assert.equal(photoColor(product,white),'Branco')
})
test('Não atribui cores por posição nem reaproveita fotos de outra peça',()=>{
  assert.equal(photoIndex(product,[pink],'Branco'),-1)
  assert.equal(photoColor({...product,id:'outra'},pink),undefined)
  assert.equal(photoColor(product,{type:'image',color:' BRANCO '}),'Branco')
})
import {initialLink,linkError} from '../src/lib/photoColors.js'
import {getSecondaryPhoto} from '../src/lib/catalogFilters.js'
test('frente tem prioridade e o hover mostra costas da mesma cor',()=>{
 const media=[{type:'image',src:'b',view:'back',color:'Rosa'},{type:'image',src:'c',view:'back',color:'Branco'},{type:'image',src:'a',view:'front',color:'Branco'}]
 assert.equal(photoIndex(product,media,'Branco'),2)
 assert.equal(getSecondaryPhoto({...product,media,image:'a'}),'c')
})
test('posição exclusiva por cor, detalhes livres e vínculo removível',()=>{
 const a={color:'Rosa',view:'front'},b={color:'Branco',view:'front'},c={color:'Rosa',view:'detail'}
 assert.ok(linkError(product.colors,[a,a]))
 assert.ok(linkError(['Rosa'],[b]))
 assert.equal(linkError(product.colors,[a,b,c,c]),'')
 assert.equal(photoColor(product,{...pink,view:'general'}),undefined)
 assert.equal(initialLink(product,{media_type:'image',url:pink.src}).view,'front')
})
