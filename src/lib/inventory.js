const clean = value => String(value??'').trim().normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()
export const variantKey=(size,color)=>JSON.stringify([clean(size),clean(color)])
export const activeVariants = product => (product?.variants||[]).filter(v=>v.active!==false)
export const stockKnown = v => v?.stock_quantity!==null && v?.stock_quantity!==undefined && Number.isInteger(Number(v.stock_quantity))
export const variantAvailable = v => v.active!==false && (!stockKnown(v)||Number(v.stock_quantity)>0)
export function availableVariants(product) { return activeVariants(product).filter(variantAvailable) }
export function selectionVariant(product,size,color) {
 return activeVariants(product).find(v=>variantKey(v.size,v.color)===variantKey(size,color))
}
export function selectionStock(product,size,color) {
 if (!product || product.status==='sold_out'||product.status==='hidden'||product.soldOut) return {state:'sold_out',max:0}
 const rows=activeVariants(product)
 if (!rows.length) return (product.variants||[]).length?{state:'unavailable',max:0}:{state:'unknown',max:null}
 const v=selectionVariant(product,size,color)
 if(!v) return {state:'unavailable',max:0}
 if(!stockKnown(v)) return {state:'unknown',max:null,variant:v}
 const max=Math.max(0,Number(v.stock_quantity))
 return {state:max?'available':'sold_out',max,variant:v}
}
export function resolveSelection(product, size, color, preferred='size') {
 const rows=availableVariants(product)
 if(!activeVariants(product).length) return {size:size||'',color:color||''}
 const exact=rows.find(v=>variantKey(v.size,v.color)===variantKey(size,color))
 const chosen=exact||rows.find(v=>preferred==='color'?clean(v.color)===clean(color):clean(v.size)===clean(size))||rows[0]
 return chosen?{size:chosen.size||'',color:chosen.color||''}:{size:size||'',color:color||''}
}
export function isInventorySoldOut(product){
 const rows=activeVariants(product)
 return (product.variants||[]).length>0 && (!rows.length||rows.every(v=>!variantAvailable(v)))
}
export function stockLabel(stock){
 if(stock.state==='unknown')return 'Disponibilidade a confirmar'
 if(stock.state==='available')return stock.max<=2?`Restam ${stock.max} ${stock.max===1?'unidade':'unidades'}`:'Disponível em estoque'
 return stock.state==='sold_out'?'Esgotado':'Combinação indisponível'
}
export function validateLine(product,size,color,qty){
 const stock=selectionStock(product,size,color)
 if(!Number.isInteger(qty)||qty<1||qty>99)return 'Informe uma quantidade entre 1 e 99.'
 if(stock.max===0)return 'Esta combinação não está disponível.'
 if(stock.max!==null&&qty>stock.max)return `Disponível: ${stock.max} unidade(s) desta combinação.`
 return ''
}
// Diff explicit variants, preserving IDs and known inventory. Null means not counted.
export function parseStock(value){
 if(value===''||value===null||value===undefined)return null
 const n=Number(value)
 if(!Number.isSafeInteger(n)||n<0||n>1000000)throw new Error('Use uma quantidade inteira de 0 a 1.000.000 ou deixe em branco.')
 return n
}
export function reconcileVariants(existing, sizes, colors, drafts={}){
 const canonical=(list)=>[...new Map(list.filter(Boolean).map(v=>[clean(v),String(v).trim()])).values()]
 const s=canonical(sizes),c=canonical(colors)
 const pairs=s.length||c.length?(s.length?s:[null]).flatMap(size=>(c.length?c:[null]).map(color=>({size,color}))):[]
 const byKey=new Map(existing.map(v=>[variantKey(v.size,v.color),v]))
 const result=pairs.map(({size,color})=>{
   const key=variantKey(size,color),old=byKey.get(key),draft=drafts[key]
   const stock=draft?.stock!==undefined?parseStock(draft.stock):old?.stock_quantity??null
   return {id:old?.id,size,color,stock_quantity:stock,active:draft?.active??old?.active??!existing.length}
 })
 const keep=new Set(result.map(v=>v.id).filter(Boolean))
 return {rows:result,retired:existing.filter(v=>!keep.has(v.id)&&v.active!==false)}
}
export function validateCart(cart,products){
 const totals=new Map(),next=[]
 for(const line of cart){
  const p=products.find(p=>p.id===line.id)
  if(!p||p.demo)return {error:`${line.name}: peça indisponível no catálogo.`}
  const key=p.id+'|'+variantKey(line.selectedSize,line.selectedColor)
  const qty=(totals.get(key)||0)+Number(line.quantity)
  totals.set(key,qty)
  const error=validateLine(p,line.selectedSize,line.selectedColor,qty)
  if(error)return {error:`${p.name}: ${error}`}
  next.push({...line,name:p.name,price:p.price,variants:p.variants,availability:selectionStock(p,line.selectedSize,line.selectedColor).state})
 }
 return {cart:next,changed:next.some((line,i)=>line.price!==cart[i].price||line.name!==cart[i].name)}
}
