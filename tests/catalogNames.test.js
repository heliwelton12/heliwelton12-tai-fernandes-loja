import test from 'node:test'
import assert from 'node:assert/strict'
import {catalogNameChanges,presentCatalogProduct} from '../src/lib/catalogNames.js'
test('nomes finais não colidem na mesma categoria',()=>{
 const keys=catalogNameChanges.map(([c,,n])=>c+'|'+n)
 assert.equal(keys.length,new Set(keys).size)
})
test('revisão mantém os dados operacionais e respeita descrição e nomes editados',()=>{
 const p={id:'x',slug:'original',category:'Camisolas',name:'Camisola Encanto Rosé',price:22,colors:['Rosa','Branco'],description:'Descrição original'}
 const updated=presentCatalogProduct(p)
 assert.equal(updated.name,'Encanto de Renda')
 assert.equal(updated.slug,p.slug)
 assert.deepEqual(updated.colors,p.colors)
 assert.equal(updated.description,p.description)
 assert.equal(presentCatalogProduct({...p,name:'Nome escolhido pela loja'}).name,'Nome escolhido pela loja')
})
