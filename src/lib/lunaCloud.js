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
const describe=p=>[p.name,p.category,p.price,p.colors?.join(', '),p.sizes?.join(', '),p.description].filter(Boolean).join(' | ')
export async function enhance({q,product,products,messages,response,filters}){
  if(q==='Nova busca'||response.filters&&!response.cards||/\S+@\S+|(?:\d[ .()+-]*){8,}/.test(q))return response
  const pool=response.cards
    ? recommend(q,products,filters,!!product,12)?.cards || response.cards
    : product ? [] : recommend('Me ajude a escolher',products,filters,false,12)?.cards || []
  const options=pool.slice(0,12)
  const data={
    q,history:messages.slice(-2).flatMap(m=>[m.q,m.text+' '+(m.cards||[]).map(c=>c.p.name).join(', ')]),
    options:options.map(c=>describe(c.p).slice(0,320)),piece:product?describe(product):'',
    facts:response.text
  }
  try{
    const res=await fetch('/api/luna',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(10500)})
    if(!res.ok)return response
    const {text,indices,contact}=await res.json()
    if(!text||!Array.isArray(indices)||indices.some(i=>!Number.isInteger(i)||!options[i]))return response
    const cards=indices.map(i=>options[i])
    // Uma resposta válida pode esclarecer uma dúvida sem recomendar peças.
    const keepFacts=!response.cards && !cards.length && (product || !response.contact || /pagar|pagamento|pix|cart[aã]o|dinheiro|frete|entrega|retirad|retirar|envio/i.test(q)) && !response.text.includes('Oi!')
    return {...response,ai:true,text:keepFacts?combineFacts(text,response.text):text,cards,contact:contact===true||!!response.contact}
  }catch{return response}
}
