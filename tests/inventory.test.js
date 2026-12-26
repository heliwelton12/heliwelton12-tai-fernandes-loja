import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveSelection,selectionStock,validateLine,reconcileVariants,variantKey,validateCart,isInventorySoldOut,parseStock} from '../src/lib/inventory.js'
import {filterCatalog,DEFAULT_CATALOG_FILTERS} from '../src/lib/catalogFilters.js'
import {prepareSale,salesSummary,validatePrice,summarizeInventory} from '../src/lib/adminOperations.js'
import {recommend} from '../src/lib/luna.js'
import {editorialDescription,revisions} from '../src/lib/editorialDescriptions.js'
import {isPreviewHost} from '../src/lib/previewMode.js'
const p={id:'p',name:'Encanto',category:'Camisolas',price:22,status:'available',sizes:['M','G'],colors:['Rosa','Branco'],variants:[{id:'m',size:'M',color:'Rosa',stock_quantity:2,active:true},{id:'g',size:'G',color:'Branco',stock_quantity:0,active:true},{id:'u',size:'M',color:'Branco',stock_quantity:null,active:true}]}
test('stock exact, unknown is distinct from zero',()=>{
 assert.equal(selectionStock(p,'M','Rosa').max,2)
 assert.equal(selectionStock(p,'M','Branco').state,'unknown')
 assert.equal(selectionStock(p,'G','Branco').state,'sold_out')
 assert.equal(selectionStock(p,'G','Rosa').state,'unavailable')
 assert.deepEqual(resolveSelection(p,'G','Branco','color'),{size:'M',color:'Branco'})
 assert.ok(validateLine(p,'M','Rosa',3))
 assert.equal(validateLine(p,'M','Rosa',2),'')
 assert.equal(isInventorySoldOut({...p,variants:[p.variants[1]]}),true)
})
test('preserve variant IDs and quantity, never auto enable absent combinations',()=>{
 const {rows,retired}=reconcileVariants(p.variants,['M','G','GG'],['Rosa','Branco'],{[variantKey('M','Rosa')]:{stock:'4'}})
 assert.equal(rows.find(v=>v.id==='m').stock_quantity,4)
 assert.equal(rows.find(v=>v.id==='g').stock_quantity,0)
 assert.equal(rows.find(v=>v.size==='GG'&&v.color==='Rosa').active,false)
 assert.equal(rows.find(v=>v.id==='u').stock_quantity,null)
 assert.equal(retired.length,0)
 assert.equal(reconcileVariants(p.variants,['G'],['Branco']).retired.length,2)
 for(const bad of [-1,0.5,'x',Infinity])assert.throws(()=>parseStock(bad))
 assert.equal(parseStock(''),null)
})
test('cart rejects stale stock or combination and reconfirms changed prices',()=>{
 const line={id:p.id,name:p.name,price:20,selectedSize:'M',selectedColor:'Rosa',quantity:2}
 assert.equal(validateCart([line],[p]).changed,true)
 assert.equal(validateCart([line],[p]).cart[0].price,22)
 assert.ok(validateCart([line,line],[p]).error)
 assert.ok(validateCart([{...line,selectedColor:'Azul'}],[p]).error)
})
test('price range and confirmed matching variant',()=>{
 const f={...DEFAULT_CATALOG_FILTERS}
 assert.equal(filterCatalog([p],{...f,minPrice:'23'}).length,0)
 assert.equal(filterCatalog([p],{...f,minPrice:'20',maxPrice:'22'}).length,1)
 assert.equal(filterCatalog([p],{...f,availability:'confirmed',color:'Branco'}).length,0)
 assert.equal(filterCatalog([p],{...f,availability:'confirmed',size:'M',color:'Rosa'}).length,1)
})
test('Luna stock confirmation and ranges follow actual data',()=>{
 const q=recommend('Camisolas M rosa entre R$ 20 e R$ 30 com estoque confirmado',[p])
 assert.equal(q.cards.length,1)
 assert.equal(q.cards[0].chosenSize,'M')
 assert.equal(q.cards[0].chosen,'Rosa')
 assert.match(q.cards[0].availability,/Restam 2/)
 assert.equal(recommend('Camisola M branca pronta entrega',[p]).cards,undefined)
 assert.equal(recommend('Camisola entre 30 e 50',[p]).cards,undefined)
})
test('sales merge lines, validate totals, never imply unknown quantity is counted',()=>{
 const line={product_id:p.id,variant_id:'m',quantity:1}
 const items=prepareSale([p],[line,line])
 assert.equal(items[0].quantity,2)
 assert.equal(items[0].stock_known,true)
 assert.throws(()=>prepareSale([p],[line,line,line]))
 assert.equal(prepareSale([p],[{...line,variant_id:'u'}])[0].stock_known,false)
 const total=salesSummary([{created_at:new Date().toISOString(),total:44,items,status:'confirmed'}])
 assert.equal(total.total,44);assert.equal(total.units,2)
 assert.equal(summarizeInventory([p]).unknown,1)
 assert.equal(validatePrice('22,90'),22.9);assert.throws(()=>validatePrice('-1'))
})
test('editorial review covers 48 products and preserves later manual edits',()=>{
 assert.equal(revisions.length,48)
 for(const entry of revisions){assert.ok(entry.new.length>20);assert.equal(editorialDescription(entry.id,entry.old),entry.new);assert.equal(editorialDescription(entry.id,'Novo texto confirmado'),'Novo texto confirmado')}
})
test('preview never enables local write controls on official domain',()=>{
 assert.equal(isPreviewHost('taifernandes-modaintima.pages.dev'),false)
 assert.equal(isPreviewHost('desenvolvimento-v2-2-operacao.taifernandes-modaintima.pages.dev'),true)
 assert.equal(isPreviewHost('taifernandes-modaintima.pages.dev.evil.test'),false)
})
