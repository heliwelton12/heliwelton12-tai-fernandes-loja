import test from 'node:test'
import assert from 'node:assert/strict'
import {recommend} from '../src/lib/luna.js'
const p={category:'Conjuntos',description:'Conjunto vermelho com renda.',name:'Encanto',price:38,sizes:['M'],colors:['Vermelho']}
const night={category:'Pijamas',name:'Pijama',price:19,sizes:['G']}
const lingerie={category:'Lingeries',categorySlug:'lingeries',description:'Laços decorativos.',name:'Laços de Paixão',price:35,sizes:['M'],colors:['Vermelho']}
const incomplete={category:'Lingeries',name:'Paixão em Laços',price:45}
const baby={category:'Baby Doll',name:'Stitch',price:18,sizes:['M']}
const products=[night,p,lingerie,incomplete,baby,{...p,status:'sold_out'},{...p,demo:true},{...p,status:'hidden'},{...p,category:'Sex Shop',categorySlug:'sex-shop'}]
test('Luna reconhece a ocasião e mantém a categoria solicitada',()=>{
 const r=recommend('Qual a lingerie usar para meu namorado?',products)
 assert.equal(r.cards[0].p,lingerie)
 assert.ok(r.cards.every(c=>c.p.category==='Lingeries'))
 const m=recommend('Tem no M?',products,r.filters)
 assert.equal(m.cards[0].p,lingerie)
 assert.equal(m.cards.length,1)
 assert.equal(recommend('até R$ 30',products,m.filters).cards,undefined)
 assert.equal(recommend('para dormir',products,r.filters).cards[0].p,night)
})
test('busca explícita de lingeries não sugere conjuntos nem baby dolls e inclui cadastros a confirmar',()=>{
 const r=recommend('Me mande as lingeries da categoria lingerie',products,{type:'baby-doll',size:'G'})
 assert.equal(r.category,'Lingeries')
 assert.equal(r.browse,true)
 assert.deepEqual(r.cards.map(c=>c.p),[lingerie,incomplete])
 assert.deepEqual(recommend('mostre os conjuntos',products,r.filters).cards.map(c=>c.p),[p])
 assert.equal(recommend('lingerie tamanho GG',products).cards,undefined)
 assert.equal(recommend('qual a diferença entre lingerie e baby doll?',products),null)
})
test('Luna respeita a combinação de cor e tamanho e o estoque',()=>{
 const item={...p,variants:[{size:'M',color:'Vermelho',stock_quantity:0},{size:'G',color:'Vermelho',stock_quantity:1}]}
 assert.equal(recommend('Quero vermelha M',[item]).cards,undefined)
 assert.equal(recommend('Quero vermelha G',[item]).cards[0].chosen,'Vermelho')
 assert.equal(recommend('o pijama tem elástico?',products,{},true),null)
})
test('perguntas sobre a peça atual não viram recomendações de outras peças',()=>{
 assert.equal(recommend('Quais são os tamanhos?',products,{},true),null)
 assert.equal(recommend('Tem essa peça na cor vermelha?',products,{},true),null)
})
