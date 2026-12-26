import { normalizeSearch as clean, isSoldOut } from './catalogFilters.js'

import {availableVariants,stockKnown} from './inventory.js'
const list = values => new Intl.ListFormat('pt-BR').format(values)
export function questions(p) {
  const d=clean(p.description)
  const choices=[]
  if (/short/.test(d)) choices.push('O short tem elástico?')
  if (/pijama/.test(clean(p.category))) choices.push('O pijama é de algodão?')
  if (/alcas ajustaveis/.test(d)) choices.push('As alças são ajustáveis?')
  if (/com aro/.test(d)) choices.push('O sutiã tem aro?')
  if (/saia/.test(d)) choices.push('Como é o caimento?')
  if (/renda/.test(d)) choices.push('Tem renda?')
  if (p.sizes?.length) choices.push('Quais são os tamanhos?')
  if (p.colors?.length) choices.push('Quais são as cores?')
  return [...choices,'Quanto custa?', 'Como posso pagar?', 'Como funciona a entrega?'].slice(0,3)
}

const topics = [
  [/algodao/, /algodao/,'se o tecido é de algodão'],
  [/embalagem|pacote/,/embalagem|pacote/,'como é a embalagem'],
  [/embutido/,/embutido/,'se o elástico é embutido'],
  [/elastic/,/elastic/,'se há elástico'],
  [/bojo/,/bojo/,'se a peça tem bojo'],
  [/\baro\b/,/\baro\b/,'se o sutiã tem aro'],
  [/regul|ajust/,/regul|ajust/,'se as alças são ajustáveis'],
  [/alca/,/alca/,'como são as alças'],
  [/caimento|soltinha/,/caimento|soltinha/,'como é o caimento'],
  [/renda/,/renda/,'se há renda na peça'],
  [/tecido|material|composicao/,/algodao|poliester|elastano|poliamida|viscose|tule|cetim|seda|microfibra/,'a composição do tecido'],
  [/lavagem|lavar/,/lavagem|lavar/,'os cuidados de lavagem']
]

export function answer(question,p,store={},payments=[]) {
  const q=clean(question)
  const direct=text=>({text,authoritative:true})
  const help=text=>({text,contact:true,authoritative:true})
  const desc=p.description || ''
  if(/^(oi+|ola|bom dia|boa (tarde|noite))[!. ]*$/.test(q))return direct('Oi! Pode me perguntar sobre a peça, os tamanhos ou o pedido.')
  if(/medida|manequim|veste|vai servir|qual tamanho (uso|devo|escolher)/.test(q))
    return p.sizeGuide?direct('Medidas cadastradas:\n'+p.sizeGuide):help('Não tenho uma tabela de medidas confirmada para esta peça. A equipe pode ajudar a escolher o tamanho.')
  if(/entrega|frete|envio|retirada|retirar|prazo/.test(q)){
    const pickup=/retir/.test(q)
    const note=pickup?store.pickup_enabled&&store.pickup_note:store.delivery_enabled&&(/frete|taxa|valor|quanto custa/.test(q)?store.delivery_fee_note:store.delivery_note)
    const receipt=note||'Consulte a equipe para confirmar como receber seu pedido.'
    const methods=/pagar|pagamento|pix|cartao|dinheiro|credito|debito/.test(q)&&payments.length
      ? ' As opções na sacola são '+list(payments)+'.' : ''
    return help(receipt+methods)
  }
  if(/parcel|desconto|promocao|juros/.test(q)) return help('A equipe pode confirmar as condições de pagamento para esta peça.')
  if(/pagar|pagamento|pix|cartao|dinheiro|credito|debito/.test(q)&&payments.length)
    return direct('As opções na sacola são '+list(payments)+'.')
  if(/preco|valor|custa|quanto (e|fica|ta)\b/.test(q)&&p.price!=null)
    return direct('O preço por unidade é '+Number(p.price).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})+'.')
  if(/composicao|tecido|algodao|material|poliester|viscose|poliamida|elastano/.test(q)&&p.composition)return direct('Composição informada na etiqueta: '+p.composition+'.')
  if(/lavagem|lavar|cuidado/.test(q)&&p.care)return direct(p.care)
  for(const [intent,match,subject] of topics){
    if(!intent.test(q))continue
    const sentence=desc.match(/[^.!?]+[.!?]?/g)?.find(s=>match.test(clean(s)))
    return sentence?direct(sentence.trim()):help('A descrição não informa '+subject+'. Posso te encaminhar para a equipe confirmar.')
  }
  const size=/tamanho|\b(pp|p|m|g|gg|xg|xgg)\b/.test(q)
  const color=/\b(cor|cores|rosa|branc[oa]|pret[oa]|vermelh[oa]|azul|verde|lilas|bege|roxo|amarel[oa])\b/.test(q) || p.colors?.some(c=>q.includes(clean(c)))
  if(size||color||/estoque|disponivel|disponiveis|^tem essa peca/.test(q)){
    if(isSoldOut(p))return help('Esta peça está esgotada no momento. A equipe pode informar sobre a reposição.')
    const wantedSize=q.match(/\b(pp|p|m|g|gg|xg|xgg)\b/)?.[1]
    const wantedColor=p.colors?.find(c=>q.includes(clean(c)))
    const all=p.variants||[]
    if(all.length&&(wantedSize||wantedColor)){
      const candidates=availableVariants(p).filter(v=>(!wantedSize||clean(v.size)===wantedSize)&&(!wantedColor||clean(v.color)===clean(wantedColor)))
      if(!candidates.length)return help('Não encontrei essa combinação disponível no cadastro. A equipe pode confirmar outras opções.')
      if(candidates.some(stockKnown))return direct('Temos essa combinação com estoque registrado. Escolha o tamanho e a cor na peça; a disponibilidade é reconfirmada no pedido.')
      return help('Essa combinação está cadastrada, mas a quantidade em estoque ainda precisa ser confirmada.')
    }
    const lines=[]
    if((size||!color)&&p.sizes?.length) lines.push('Tamanhos cadastrados — '+list(p.sizes)+'.')
    if((color||!size)&&p.colors?.length) lines.push('Cores cadastradas — '+list(p.colors)+'.')
    if(lines.length) return help(lines.join('\n')+'\nA equipe confirma o estoque pelo WhatsApp.')
  }
  if(/detalhes|descricao|acompanha|inclui/.test(q)&&desc)return direct(desc)
  return help('Não encontrei essa informação no cadastro da peça. Você pode confirmar com a equipe pelo WhatsApp.')
}
