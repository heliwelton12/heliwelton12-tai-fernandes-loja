import {normalizeSearch as norm,isSoldOut} from './catalogFilters.js'
import {photoIndex} from './photoColors.js'

const moods = [
  ['romance', /namorad|marido|encontro|romantic|surpreend|lua de mel|noite especial|sensual|sexy/],
  ['sleep', /dormir|sono|descans|confortavel|aconcheg/],
  ['gift', /presentear|presente/]
]
const types = [['camisola',/camisola/],['pijama',/pijama/],['baby doll',/baby ?doll/],['conjunto',/conjunto/],['lingerie',/lingerie/]]
const romantic = /conjunto|lingerie|camisola|baby ?doll|bod(y|ies)/
const sleep = /camisola|pijama|baby ?doll/
export const ideas=['Quero uma lingerie para um encontro','Algo confortável para dormir','Opções até R$ 40']
export const shopQuestions = ['Como funciona a entrega?', 'Como posso pagar?']

export function recommend(input,products,previous={},inPiece=false,limit=2){
  const q=norm(input)
  const mood=moods.find(([,pattern])=>pattern.test(q))?.[0]
  const type=types.find(([,pattern])=>pattern.test(q))?.[0]
  const amount=q.match(/(?:ate|menos de|no maximo|limite de|orcamento de|tenho|gastar|r\$)\s*(?:r\$\s*)?(\d+(?:[.,]\d{1,2})?)/)
  const size=q.match(/\b(pp|p|m|g|gg|xg|xgg)\b/)?.[1]?.toUpperCase()
  const color=q.match(/\b(preto|preta|branco|branca|vermelho|vermelha|rosa|azul|lilas|verde|vinho|bege|roxo|roxa|rose|nude)\b/)?.[1]?.replace(/^(pret|branc|vermelh|rox)a$/, '$1o')
  const request=/sugest|suger|recomend|indic|o que comprar|o que usar|qual .*usar|me ajud|escolh|outra opcao|mais barata|mais em conta|ver outras/.test(q)
  const reset=/nova busca|recomecar|limpar filtros/.test(q)
  if(reset)return {filters:{},text:'Vamos começar de novo. Para qual ocasião você quer uma sugestão?',next:ideas}
  if(!request&&!reset&&!mood&&!amount&&(inPiece||(!type&&!size&&!color))) return null
  if(!request&&!mood&&/tecido|algodao|elastic|entrega|pagamento|frete|lavar/.test(q))return null
  const filters=mood||type&&previous.type!==type?{}:{...previous}
  if(mood)filters.mood=mood
  if(type)filters.type=type
  if(size)filters.size=size
  if(color)filters.color=color
  if(amount)filters.limit=Number(amount[1].replace(',','.'))
  const {mood:occasion,type:kind}=filters
  const eligible=products.filter(p=>{
    const cat=norm(p.category)
    if(p.demo||p.status==='hidden'||isSoldOut(p)||p.categorySlug==='sex-shop'||/sex shop|infantil/.test(cat)||/infantil|familia/.test(norm(p.audience+' '+p.name)))return false
    if(filters.limit!=null && p.price>filters.limit)return false
    if(occasion==='romance'&&!romantic.test(cat))return false
    if(occasion==='sleep'&&!sleep.test(cat))return false
    if(kind==='lingerie'?!romantic.test(cat):kind&&!cat.includes(kind))return false
    const matches=c=>norm(c).replace(/^(pret|branc|vermelh|rox)a$/, '$1o')===filters.color
    if(p.variants?.length)return p.variants.some(v=>v.active!==false && (v.stock_quantity==null||Number(v.stock_quantity)>0)&&(!filters.size||norm(v.size)===norm(filters.size))&&(!filters.color||matches(v.color)))
    return (!filters.size||p.sizes?.includes(filters.size))&&(!filters.color||p.colors?.some(matches))
  })
  const score=p=>{
    const cat=norm(p.category),d=norm(p.description)
    if(occasion==='romance')return Number(/conjunto/.test(cat))*5+Number(/renda/.test(d))*2+Number(/vermelho/.test(d))
    if(occasion==='sleep')return Number(/pijama/.test(cat))*4+Number(/leve|elastic/.test(d))
    return 0
  }
  eligible.sort((a,b)=>score(b)-score(a)||a.price-b.price)
  const criteria=[filters.color,filters.size&&'tamanho '+filters.size,filters.limit!=null&&'até '+money(filters.limit)].filter(Boolean).join(' · ')
  if(!eligible.length)return {filters,contact:true,text:'Não encontrei uma peça com essas preferências'+(criteria?' ('+criteria+')':'')+'. Quer tentar outra cor, tamanho ou faixa de preço?',next:['Nova busca']}
  const cards=eligible.slice(0,limit).map(p=>{
    const chosen=p.colors?.find(c=>norm(c).replace(/^(pret|branc|vermelh|rox)a$/, '$1o')===filters.color)
    const media=p.media||p.images?.map(src=>({type:'image',src}))||[]
    const photo=media[photoIndex(p,media,chosen)]?.src || p.image
    const detail=p.description?.match(/[^.!?]+[.!?]?/g)?.find(s=>/renda|alca|elastic|saia|tule|cetim/.test(norm(s)))?.trim()
    return {p,photo,chosen,detail}
  })
  const intro=occasion==='romance'?'Para um encontro, eu iria de '+cards[0].p.name+'. Se você gosta de um toque romântico, vale olhar os detalhes da peça.':occasion==='sleep'?'Para dormir, eu começaria por uma peça que dê liberdade de movimento.':occasion==='gift'?'Para presentear, vale confirmar o tamanho antes de escolher.':'Separei '+(cards.length===1?'uma opção':'duas opções')+' para você.'
  return {filters,cards,text:intro+(criteria?'\n'+criteria:'')+'\n'+(!filters.size?'Qual tamanho você usa?':!filters.limit?'Quanto pretende gastar?':''),next:['Nova busca']}
}
export function money(price){return Number(price).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})}
