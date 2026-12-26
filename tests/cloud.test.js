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
   assert.deepEqual(await onRequestGet({env}).json(),{configured:binding&&enabled,binding,enabled,gateway:false})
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

test('gateway opcional usa limite central, sem cache ou logs; configuração inválida falha de forma segura',async()=>{
 const api=await import('../functions/api/luna.js?gateway')
 let args
 const env={...mock([0]),LUNA_AI_GATEWAY_ID:'luna-tai-fernandes'}
 env.AI={run:async(...input)=>{args=input;return {response:{texto:'Uma opção delicada.',indices:[0]}}}}
 assert.equal((await api.onRequestGet({env}).json()).gateway,true)
 assert.equal((await api.onRequestPost({request:request(),env})).status,200)
 assert.deepEqual(args[2],{gateway:{id:'luna-tai-fernandes',skipCache:true,collectLog:false}})
 const invalid={...env,LUNA_AI_GATEWAY_ID:'invalid space'}
 assert.equal((await api.onRequestGet({env:invalid}).json()).configured,false)
 assert.equal((await api.onRequestPost({request:request(),env:invalid})).status,503)
})
test('rejeita conteúdo fora dos limites e dados pessoais sem chamar o modelo',async()=>{
 const api=await import('../functions/api/luna.js?validation')
 let calls=0
 const env={...mock([]),AI:{run:async()=>{calls++;return {response:{texto:'Olá!',indices:[]}}}}}
 for(const body of [{q:'Olá',options:[{}]},{q:'Olá',options:[],history:[1]},{q:'Olá',options:[],piece:{}},{q:'Olá',options:[],history:Array(5).fill('a')}]){
   assert.equal((await api.onRequestPost({request:request(body),env})).status,400)
 }
 assert.equal((await api.onRequestPost({request:request({q:'Olá',options:[],facts:'é'.repeat(7000)}),env})).status,413)
 assert.deepEqual(await (await api.onRequestPost({request:request({q:'Meu e-mail é teste@example.invalid',options:[]}),env})).json(),{local:true})
 const other=new Request('https://store.test/api/luna',{method:'POST',headers:{Origin:'https://store.test','Content-Type':'application/json','Sec-Fetch-Site':'cross-site'},body:'{}'})
 assert.equal((await api.onRequestPost({request:other,env})).status,403)
 assert.equal(calls,0)
})
const fixed=(ip)=>new Request('https://store.test/api/luna',{method:'POST',headers:{Origin:'https://store.test','Content-Type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify({q:'Quero uma peça leve',options:[]})})
test('limite de cinco inferências por minuto por origem e vinte por instância',async()=>{
 const api=await import('../functions/api/luna.js?burst')
 const env=mock([])
 for(let i=0;i<5;i++)assert.equal((await api.onRequestPost({request:fixed('source-A'),env})).status,200)
 const limited=await api.onRequestPost({request:fixed('source-A'),env})
 assert.equal(limited.status,429)
 assert.ok(Number(limited.headers.get('Retry-After'))>0)
 assert.deepEqual(await limited.json(),{local:true})
 for(let i=0;i<15;i++)assert.equal((await api.onRequestPost({request:fixed('source-'+i),env})).status,200)
 assert.equal((await api.onRequestPost({request:fixed('source-Z'),env})).status,429)
})
test('impede inferências concorrentes para a mesma origem e libera o bloqueio após a resposta',async()=>{
 const api=await import('../functions/api/luna.js?concurrent')
 let release,started
 const running=new Promise(resolve=>{release=resolve})
 const ready=new Promise(resolve=>{started=resolve})
 const env={LUNA_FREE_ENABLED:'1',AI:{run:async()=>{started();await running;return {response:{texto:'Uma opção leve.',indices:[]}}}}}
 const call=api.onRequestPost({request:fixed('one'),env});await ready
 assert.equal((await api.onRequestPost({request:fixed('one'),env})).status,429)
 release()
 assert.equal((await call).status,200)
 assert.equal((await api.onRequestPost({request:fixed('one'),env})).status,200)
})
test('quando a cota diária esgota, suspende novas inferências e não contorna o gateway',async t=>{
 const api=await import('../functions/api/luna.js?quota')
 t.mock.method(console,'warn',()=>{})
 let calls=0
 const env={LUNA_FREE_ENABLED:'1',LUNA_AI_GATEWAY_ID:'luna-tai-fernandes',AI:{run:async()=>{calls++;throw Object.assign(new Error('quota'),{code:3036})}}}
 const denied=await api.onRequestPost({request:request(),env})
 assert.equal(denied.status,429)
 assert.ok(Number(denied.headers.get('Retry-After'))>0)
 assert.equal((await api.onRequestPost({request:request(),env})).status,429)
 assert.equal(calls,1)
})
test('gateway com limite temporário aplica espera sem reinferência direta',async t=>{
 const api=await import('../functions/api/luna.js?gateway-limit')
 t.mock.method(console,'warn',()=>{})
 let calls=0
 const env={LUNA_FREE_ENABLED:'1',LUNA_AI_GATEWAY_ID:'luna-tai-fernandes',AI:{run:async()=>{calls++;throw Object.assign(new Error('rate limit'),{status:429})}}}
 const denied=await api.onRequestPost({request:request(),env})
 assert.equal(denied.status,429)
 assert.equal(denied.headers.get('Retry-After'),'60')
 assert.equal((await api.onRequestPost({request:request(),env})).status,429)
 assert.equal(calls,1)
})
test('cliente usa o catálogo local até o prazo Retry-After sem repetir chamada',async t=>{
 const {enhance:withCooldown}=await import('../src/lib/lunaCloud.js?cooldown')
 let count=0
 t.mock.method(globalThis,'fetch',async()=>{count++;return new Response('',{status:429,headers:{'Retry-After':'60'}})})
 const data={q:'Quero um presente',products:[],messages:[],response:{text:'Resposta local'}}
 assert.equal(await withCooldown(data),data.response)
 assert.equal(await withCooldown(data),data.response)
 assert.equal(count,1)
})
