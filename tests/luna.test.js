import test from 'node:test'
import assert from 'node:assert/strict'
import {recommend} from '../src/lib/luna.js'
const p={category:'Conjuntos',description:'Conjunto vermelho com renda.',name:'Encanto',price:38,sizes:['M'],colors:['Vermelho']}
const night={category:'Pijamas',name:'Pijama',price:19,sizes:['G']}
const products=[night,p,{...p,status:'sold_out'},{...p,demo:true},{...p,status:'hidden'},{...p,categorySlug:'sex-shop'}]
test('Luna reconhece a ocasião e refina o resultado',()=>{
 const r=recommend('Qual a lingerie usar para meu namorado?',products)
 assert.deepEqual(r.cards.map(c=>c.p),[p])
 const m=recommend('Tem no M?',products,r.filters)
 assert.equal(m.cards[0].p,p)
 assert.equal(recommend('até R$ 30',products,m.filters).cards,undefined)
 assert.equal(recommend('para dormir',products,r.filters).cards[0].p,night)
})
test('Luna respeita a combinação de cor e tamanho e o estoque',()=>{
 const item={...p,variants:[{size:'M',color:'Vermelho',stock_quantity:0},{size:'G',color:'Vermelho',stock_quantity:1}]}
 assert.equal(recommend('Quero vermelha M',[item]).cards,undefined)
 assert.equal(recommend('Quero vermelha G',[item]).cards[0].chosen,'Vermelho')
 assert.equal(recommend('o pijama tem elástico?',products,{},true),null)
})
