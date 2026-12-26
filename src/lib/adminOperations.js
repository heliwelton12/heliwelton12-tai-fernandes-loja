import {parseStock, variantKey, stockKnown, selectionStock, validateLine} from './inventory.js'
export const LOW_STOCK=2
export function productIssues(p){
 const variants=(p.variants||[]).filter(v=>v.active!==false)
 const clothing=p.category?.name!=='Sex Shop'&&p.category!=='Sex Shop'
 return [
  ...(!p.description?.trim()?['Descrição']:[]),
  ...(!(p.media||[]).length?['Fotos']:[]),
  ...(clothing&&!variants.some(v=>v.size)?['Tamanho']:[]),
  ...(clothing&&!variants.some(v=>v.color)?['Cor']:[]),
  ...(!variants.length||variants.some(v=>!stockKnown(v))?['Estoque']:[]),
  ...(clothing&&!p.size_guide&&!p.sizeGuide?['Medidas']:[])
 ]
}
export function summarizeInventory(products){
 const variants=products.flatMap(p=>(p.variants||[]).filter(v=>v.active!==false))
 return {
  unknown:products.filter(p=>!(p.variants||[]).some(v=>v.active!==false)||(p.variants||[]).some(v=>v.active!==false&&!stockKnown(v))).length,
  low:variants.filter(v=>stockKnown(v)&&v.stock_quantity>0&&v.stock_quantity<=LOW_STOCK).length,
  zero:variants.filter(v=>stockKnown(v)&&v.stock_quantity===0).length,
  knownUnits:variants.reduce((a,v)=>a+(stockKnown(v)?Number(v.stock_quantity):0),0),
  incomplete:products.filter(p=>productIssues(p).length).length,
 }
}
export function salesSummary(orders,days=30,now=Date.now()){
 const selected=orders.filter(o=>o.status!=='cancelled'&&(!days||Date.parse(o.created_at)>=now-days*86400000))
 const products=new Map()
 for(const order of selected)for(const line of order.items||[]){
  const key=line.product_id||line.name
  const current=products.get(key)||{name:line.name,quantity:0,total:0}
  current.quantity+=Number(line.quantity)
  current.total+=Number(line.price)*Number(line.quantity)
  products.set(key,current)
 }
 return {orders:selected,total:selected.reduce((s,o)=>s+Number(o.total),0),units:[...products.values()].reduce((s,p)=>s+p.quantity,0),top:[...products.values()].sort((a,b)=>b.quantity-a.quantity)}
}
export function prepareSale(products,items){
 if(!items.length)throw new Error('Adicione pelo menos uma peça.')
 const combined=new Map()
 for(const item of items){
  const p=products.find(p=>p.id===item.product_id)
  if(!p||p.is_demo||p.demo||p.status==='hidden')throw new Error('Produto inválido.')
  const rows=(p.variants||[]).filter(v=>v.active!==false)
  const v=rows.find(v=>v.id===item.variant_id)
  if(rows.length&&!v)throw new Error('Selecione a combinação de '+p.name+'.')
  if(!rows.length&&(p.variants||[]).length)throw new Error(p.name+': sem combinações ativas.')
  const key=p.id+'|'+variantKey(v?.size,v?.color)
  const qty=(combined.get(key)?.quantity||0)+Number(item.quantity)
  const err=validateLine(p,v?.size,v?.color,qty)
  if(err)throw new Error(p.name+': '+err)
  combined.set(key,{product_id:p.id,variant_id:v?.id||null,name:p.name,size:v?.size||null,color:v?.color||null,quantity:qty,price:Number(p.price),stock_known:stockKnown(v)})
 }
 return [...combined.values()]
}
export function validatePrice(value){
 const text=String(value).trim().replace(',','.')
 const n=Number(text)
 if(!/^\d+(?:\.\d{1,2})?$/.test(text)||!Number.isFinite(n)||n<0||n>1000000)throw new Error('Informe um preço válido, com até duas casas decimais.')
 return n
}
export {parseStock}
