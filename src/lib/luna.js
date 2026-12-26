import {normalizeSearch as norm,isSoldOut} from './catalogFilters.js'
import {photoIndex} from './photoColors.js'

const moods = [
  ['romance', /namorad|marido|encontro|romantic|surpreend|lua de mel|noite especial|sensual|sexy/],
  ['sleep', /dormir|sono|descans|confortavel|aconcheg/],
  ['gift', /presentear|presente/]
]
const types = [
  ['camisolas',/\bcamisolas?\b/],
  ['pijamas',/\bpijamas?\b/],
  ['baby-doll',/\bbaby[ -]?dolls?\b/],
  ['conjuntos',/\bconjuntos?\b/],
  ['lingeries',/\blingeries?\b/]
]
const labels = {'camisolas':'Camisolas','pijamas':'Pijamas','baby-doll':'Baby Doll','conjuntos':'Conjuntos','lingeries':'Lingeries'}
const romantic = ['lingeries','conjuntos','camisolas','baby-doll']
const sleep = ['camisolas','pijamas','baby-doll']
const categoryOf = p => norm(p.categorySlug||p.category).replace(/\s+/g,'-')
const categoryType = p => types.find(([,pattern])=>pattern.test(norm(p.category)))?.[0] || categoryOf(p)
export const ideas=['Ver lingeries','Ver conjuntos','Algo confortável para dormir','Opções até R$ 40']
export const shopQuestions = ['Como funciona a entrega?', 'Como posso pagar?']
const colorKey = c=>norm(c).replace(/^(pret|branc|vermelh|rox)a$/, '$1o')

export function recommend(input,products,previous={},inPiece=false,limit=2){
  const q=norm(input)
  const mood=moods.find(([,pattern])=>pattern.test(q))?.[0]
  const type=types.find(([,pattern])=>pattern.test(q))?.[0]
  const amount=q.match(/(?:ate|menos de|no maximo|limite de|orcamento de|tenho|gastar|r\$)\s*(?:r\$\s*)?(\d+(?:[.,]\d{1,2})?)/)
  const size=q.match(/\b(pp|p|m|g|gg|xg|xgg)\b/)?.[1]?.toUpperCase()
  const color=q.match(/\b(preto|preta|branco|branca|vermelho|vermelha|rosa|azul|lilas|verde|vinho|bege|roxo|roxa|rose|nude)\b/)?.[1]?.replace(/^(pret|branc|vermelh|rox)a$/, '$1o')
  const request=/sugest|suger|recomend|indic|o que comprar|o que usar|qual .*usar|me ajud|escolh|outra opcao|mais barata|mais em conta|ver outras|\b(?:ver|mostr\w*|mand\w*|envi\w*|quer[oa]|procuro|opcoes|quais|tem)\b/.test(q)
  const reset=/nova busca|recomecar|limpar filtros/.test(q)
  if(reset)return {filters:{},text:'Vamos começar de novo. O que você quer encontrar?',next:ideas}
  if(/diferenca|o que e\b|como (?:lavar|cuidar)|tecido|algodao|elastic|entrega|pagamento|frete|lavar/.test(q)&&!mood&&!amount)return null
  if(inPiece&&!mood&&!/sugest|suger|recomend|indic|outra opcao|ver outras|\b(?:ver|mostr\w*|mand\w*|envi\w*|quer[oa]|procuro)\b/.test(q))return null
  if(!request&&!mood&&!amount&&!type&&!size&&!color)return null
  // Explicit category selection always wins. A fresh category clears stale preferences.
  const newCategory=type&&previous.type!==type
  const newMood=mood&&previous.mood!==mood
  const filters=newCategory||newMood?{}:{...previous}
  if(mood)filters.mood=mood
  if(type)filters.type=type
  if(size)filters.size=size
  if(color)filters.color=color
  if(amount)filters.limit=Number(amount[1].replace(',','.'))
  const {mood:occasion,type:kind}=filters
  const browse=!!type&&!mood&&!amount&&!size&&!color&&!filters.size&&!filters.color&&filters.limit==null&&!/qual .*usar|melhor|indic|recomend|sugest|suger/.test(q)
  const eligible=products.filter(p=>{
    const cat=categoryType(p)
    if(p.demo||p.status==='hidden'||isSoldOut(p)||cat==='sex-shop'||/infantil/.test(norm(p.category))||/infantil|familia/.test(norm(p.audience+' '+p.name)))return false
    if(filters.limit!=null && p.price>filters.limit)return false
    if(kind && cat!==kind)return false
    if(!kind&&occasion==='romance'&&!romantic.includes(cat))return false
    if(!kind&&occasion==='sleep'&&!sleep.includes(cat))return false
    const matches=c=>colorKey(c)===filters.color
    if(p.variants?.length)return p.variants.some(v=>v.active!==false && (v.stock_quantity==null||Number(v.stock_quantity)>0)&&(!filters.size||norm(v.size)===norm(filters.size))&&(!filters.color||matches(v.color)))
    return (!filters.size||p.sizes?.includes(filters.size))&&(!filters.color||p.colors?.some(matches))
  })
  const score=p=>{
    const cat=categoryType(p),d=norm(p.description)
    if(occasion==='romance')return Number(cat==='lingeries')*5+Number(/renda/.test(d))*2+Number(/vermelho/.test(d))
    if(occasion==='sleep')return Number(cat==='pijamas')*4+Number(/leve|elastic/.test(d))
    return 0
  }
  eligible.sort((a,b)=>score(b)-score(a)||a.price-b.price)
  const criteria=[filters.color,filters.size&&'tamanho '+filters.size,filters.limit!=null&&'até '+money(filters.limit)].filter(Boolean).join(' · ')
  const category=kind?labels[kind]:undefined
  if(!eligible.length)return {filters,category,contact:true,text:'Não encontrei '+(category?'uma opção em '+category:'uma peça')+' com essas preferências'+(criteria?' ('+criteria+')':'')+'. Quer ajustar os filtros? A equipe pode confirmar tamanhos e disponibilidade que ainda não constam no cadastro.',next:['Nova busca']}
  const cards=eligible.slice(0,browse?Math.max(limit,6):limit).map(p=>{
    const chosen=p.colors?.find(c=>colorKey(c)===filters.color)
    const media=p.media||p.images?.map(src=>({type:'image',src}))||[]
    const photo=media[photoIndex(p,media,chosen)]?.src || p.image
    const detail=p.description?.match(/[^.!?]+[.!?]?/g)?.find(s=>/renda|alca|elastic|saia|tule|cetim|laco|coracao/.test(norm(s)))?.trim()
    return {p,photo,chosen,detail}
  })
  const intro=browse?'Aqui estão as opções de '+category.toLocaleLowerCase('pt-BR')+' da nossa loja. Confira as fotos e os detalhes de cada peça.':occasion==='romance'?'Para um encontro, eu começaria por estas opções. Confira os detalhes de cada peça.':occasion==='sleep'?'Para dormir, eu começaria por uma peça que dê liberdade de movimento.':occasion==='gift'?'Para presentear, vale confirmar o tamanho antes de escolher.':'Separei algumas opções para você.'
  return {filters,category,browse,cards,text:intro+(criteria?'\n'+criteria:'')+(!browse&&!filters.size?'\nQual tamanho você usa?':''),next:['Nova busca']}
}
export function money(price){return Number(price).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}
