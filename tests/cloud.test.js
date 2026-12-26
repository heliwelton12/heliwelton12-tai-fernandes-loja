import test from 'node:test'
import assert from 'node:assert/strict'
import {onRequestPost,onRequestGet} from '../functions/api/luna.js'
import {enhance} from '../src/lib/lunaCloud.js'
const request=()=>new Request('https://store.test/api/luna',{method:'POST',headers:{Origin:'https://store.test','Content-Type':'application/json'},body:JSON.stringify({q:'Quero uma peça em renda',history:[],options:['Conjunto de renda']})})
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
