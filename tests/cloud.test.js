import test from 'node:test'
import assert from 'node:assert/strict'
import {onRequestPost,onRequestGet} from '../functions/api/luna.js'
import {enhance} from '../src/lib/lunaCloud.js'
let sequence=0
const request=(body={q:'Quero uma peça em renda',history:[],options:['Conjunto de renda']})=>new Request('https://store.test/api/luna',{method:'POST',headers:{Origin:'https://store.test','Content-Type':'application/json','CF-Connecting-IP':'test-'+(++sequence)},body:JSON.stringify(body)})
const mock=indices=>({LUNA_FREE_ENABLED:'1',AI:{run:async()=>({choices:[{message:{content:JSON.stringify({texto:'Que tal este conjunto de renda?',indices})}}]})}})
test('Luna funciona no modo catálogo até a conexão',async()=>{
 assert.equal((await onRequestGet({env:{}}).json()).configured,false)
 assert.equal((await onRequestPost({request:request(),env:{}})).status,503)
})
test('Luna aceita só referências válidas às opções do catálogo',async()=>{
 const good=await onRequestPost({request:request(),env:mock([0])})
 assert.deepEqual((await good.json()).indices,[0])
 assert.equal((await onRequestPost({request:request(),env:mock([1])})).status,502)
})
test('cota esgotada mantém resposta local',async t=>{
 t.mock.method(globalThis,'fetch',async()=>new Response('',{status:429}))
 const response={text:'Resposta local'}
 assert.equal(await enhance({q:'Quero um presente',products:[],messages:[],response}),response)
})
test('diagnóstico separa a presença do vínculo e a ativação sem expor valores',async()=>{
 const {AI}=mock([])
 for(const [env,binding,enabled] of [[{AI},true,false],[{LUNA_FREE_ENABLED:'1'},false,true],[mock([]),true,true]]){
   assert.deepEqual(await onRequestGet({env}).json(),{configured:binding&&enabled,binding,enabled})
 }
})

test('Gemma recebe configuração para resposta direta e JSON estruturado',async()=>{
 let payload
 const env={LUNA_FREE_ENABLED:'1',AI:{run:async(model,params)=>{
   payload=params
   assert.equal(model,'@cf/google/gemma-4-26b-a4b-it')
   return {choices:[{message:{content:'{"texto":"Uma camisola é uma peça única; o baby doll tem blusa e short.","indices":[],"equipe":false}'}}]}
 }}}
 const r=await onRequestPost({request:request({q:'Qual a diferença entre camisola e baby doll?',history:[],options:[]}),env})
 assert.equal(r.status,200)
 assert.deepEqual(payload.chat_template_kwargs,{enable_thinking:false})
 assert.deepEqual(payload.response_format,{type:'json_object'})
 assert.equal(payload.max_completion_tokens,350)
 assert.deepEqual(await r.json(),{text:'Uma camisola é uma peça única; o baby doll tem blusa e short.',indices:[],contact:false})
})
test('aceita resposta em objeto e JSON entre cercas de código',async()=>{
 const expected={text:'Que tal uma peça leve?',indices:[0],contact:false}
 for(const response of [{texto:expected.text,indices:[0],equipe:false},'\x60\x60\x60json\n{"texto":"Que tal uma peça leve?","indices":[0],"equipe":false}\n\x60\x60\x60']){
   const env={LUNA_FREE_ENABLED:'1',AI:{run:async()=>({response})}}
   const r=await onRequestPost({request:request(),env})
   assert.equal(r.status,200)
   assert.deepEqual(await r.json(),expected)
 }
})
test('registra falha da IA sem conteúdo privado e mantém modo local',async t=>{
 const logger=t.mock.method(console,'warn',()=>{})
 const env={LUNA_FREE_ENABLED:'1',AI:{run:async()=>{throw Object.assign(new Error('texto que não deve chegar ao log'),{code:'TEST_FAILURE'})}}}
 const r=await onRequestPost({request:request(),env})
 assert.equal(r.status,503)
 assert.deepEqual(await r.json(),{local:true})
 assert.deepEqual(logger.mock.calls[0].arguments,['luna_fallback','{"stage":"ai_request","code":"TEST_FAILURE"}'])
})
test('resposta do modelo inválida não vira erro genérico de configuração',async t=>{
 const logger=t.mock.method(console,'warn',()=>{})
 const env={LUNA_FREE_ENABLED:'1',AI:{run:async()=>({response:'texto sem JSON'})}}
 const r=await onRequestPost({request:request(),env})
 assert.equal(r.status,502)
 assert.deepEqual(await r.json(),{local:true})
 assert.deepEqual(logger.mock.calls[0].arguments,['luna_fallback','{"stage":"ai_response"}'])
})
test('pergunta livre aceita resposta da IA sem cartão, mesmo com opção local',async t=>{
 const text='Uma camisola é uma peça única; o baby doll tem blusa e short.'
 t.mock.method(globalThis,'fetch',async()=>Response.json({text,indices:[],contact:false}))
 const p={name:'Camisola',category:'Camisolas',price:22,sizes:['M']}
 const response={text:'Separei uma opção para você.',cards:[{p}],filters:{type:'camisola'}}
 const result=await enhance({q:'Qual a diferença entre camisola e baby doll?',products:[p],messages:[],response,filters:{}})
 assert.equal(result.ai,true)
 assert.equal(result.text,text)
 assert.deepEqual(result.cards,[])
})
test('mantém encaminhamento da loja quando a IA não pede contato',async t=>{
 t.mock.method(globalThis,'fetch',async()=>Response.json({text:'A equipe pode confirmar essa informação.',indices:[],contact:false}))
 const response={text:'A equipe confirma o estoque.',contact:true}
 const result=await enhance({q:'Tem em estoque?',product:{name:'Camisola'},products:[],messages:[],response,filters:{}})
 assert.equal(result.contact,true)
})

test('não repete fatos de composição que a IA já informou',async t=>{
 const facts='A descrição não informa se o tecido é de algodão. Posso te encaminhar para a equipe confirmar.'
 const text='A descrição não informa se o tecido é de algodão. Posso te encaminhar para a equipe confirmar essa informação?'
 t.mock.method(globalThis,'fetch',async()=>Response.json({text,indices:[],contact:true}))
 const result=await enhance({q:'É de algodão?',product:{name:'Pijama'},products:[],messages:[],response:{text:facts,contact:true}})
 assert.equal(result.text,text)
 assert.equal(result.contact,true)
})
test('preserva informações de pagamento junto com retirada se a IA omitir um fato',async t=>{
 const text='A retirada é combinada pelo WhatsApp.'
 t.mock.method(globalThis,'fetch',async()=>Response.json({text,indices:[],contact:true}))
 const response={text:'A retirada é combinada pelo WhatsApp. As opções na sacola são Pix, Cartão e Dinheiro.',contact:true}
 const result=await enhance({q:'Aceita Pix e cartão? Posso retirar?',products:[],messages:[],response})
 assert.equal(result.text,text+'\nAs opções na sacola são Pix, Cartão e Dinheiro.')
 assert.equal(result.contact,true)
})
