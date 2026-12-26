import {recommend} from './luna.js'

export async function lunaStatus(){
  try{
    const r=await fetch('/api/luna',{cache:'no-store',signal:AbortSignal.timeout(3000)})
    return r.ok && (await r.json()).configured===true
  }catch{return false}
}

// Conserve fatos locais faltantes, mas não repita frases já presentes na IA.
function combineFacts(text,facts) {
  const normalize=s=>s.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
  const answer=normalize(text)
  const missing=(facts.match(/[^.!?\n]+[.!?]?/g)||[]).map(s=>s.trim()).filter(s=>s&&!answer.includes(normalize(s)))
  return [text,...missing].join('\n')
}
const describe=p=>[p.name,p.category,p.price,p.colors?.length?'Cores cadastradas: '+p.colors.join(', '):'Cores a confirmar',p.sizes?.length?'Tamanhos cadastrados: '+p.sizes.join(', '):'Tamanho a confirmar',p.description,p.composition&&'Composição: '+p.composition,p.sizeGuide&&'Medidas: '+p.sizeGuide].filter(Boolean).join(' | ')
// Respect cloud rate-limit windows across all Luna dialogs in this tab.
let cloudRetryUntil=0
function rememberRetryAfter(res){
  const value=res.headers.get('Retry-After')
  if(!value)return
  const delay=/^\d+$/.test(value)?Number(value)*1000:Date.parse(value)-Date.now()
  if(Number.isFinite(delay)&&delay>0)cloudRetryUntil=Math.max(cloudRetryUntil,Date.now()+Math.min(delay,86400000))
}
export async function enhance({q,product,products,messages,response,filters}){
  if(q==='Nova busca'||response.authoritative||response.browse||response.filters&&!response.cards||/\S+@\S+|(?:\d[ .()+-]*){8,}/.test(q))return response
  if(Date.now()<cloudRetryUntil)return response
  const pool=response.cards
    ? recommend(q,products,response.filters,!!product,12)?.cards || response.cards
    : product ? [] : recommend('Me ajude a escolher',products,filters,false,12)?.cards || []
  const options=pool.slice(0,12)
  const data={
    q,history:messages.slice(-2).flatMap(m=>[m.q,m.text+' '+(m.cards||[]).map(c=>c.p.name).join(', ')]).map(s=>s.slice(0,220)),
    optionIds:options.map(c=>c.p.id||null),pieceId:product?.id||null,options:options.map(c=>describe(c.p).slice(0,320)),piece:product?describe(product).slice(0,480):'',
    facts:response.text.slice(0,360)
  }
  try{
    const res=await fetch('/api/luna',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10500)})
    if(!res.ok){if(res.status===429||res.status===503)rememberRetryAfter(res);return response}
    const {text,indices,contact}=await res.json()
    if(!text||!Array.isArray(indices)||indices.some(i=>!Number.isInteger(i)||!options[i]))return response
    const cards=[...new Set(indices)].map(i=>options[i])
    if(response.category && response.cards?.length && !cards.length)return response
    // Uma resposta válida pode esclarecer uma dúvida sem recomendar peças.
    const keepFacts=!response.cards && !cards.length && (product || !response.contact || /pagar|pagamento|pix|cart[aã]o|dinheiro|frete|entrega|retirad|retirar|envio/i.test(q)) && !response.text.includes('Oi!')
    return {...response,ai:true,text:keepFacts?combineFacts(text,response.text):text,cards,contact:contact===true||!!response.contact}
  }catch{return response}
}
