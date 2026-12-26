// Cloudflare branch/commit URLs and localhost: test changes stay in this browser.
export function isPreviewHost(host = typeof location==='undefined'?'':location.hostname){
 return /\.taifernandes-modaintima\.pages\.dev$/i.test(host)||['localhost','127.0.0.1'].includes(host)
}
const KEY='tf-v22-preview-data'
export function readPreview(){
 if(!isPreviewHost())return {}
 try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{return {}}
}
export function savePreview(patch){
 if(!isPreviewHost())throw new Error('Ambiente de teste indisponível')
 const data={...readPreview(),...patch}
 localStorage.setItem(KEY,JSON.stringify(data))
 return data
}
export function clearPreview(){if(isPreviewHost())localStorage.removeItem(KEY)}
export function overlayPreviewProducts(products){
 const data=readPreview(),edits=data.products||{}
 return [...products,...(data.newProducts||[])].map(p=>edits[p.id]?{...p,...edits[p.id]}:p).map(p=>{
  if(!p.variants)return p
  const variants=p.variants.filter(v=>v.active!==false)
  return {...p,soldOut:p.status==='sold_out',sizes:[...new Set(variants.map(v=>v.size).filter(Boolean))],colors:[...new Set(variants.map(v=>v.color).filter(Boolean))]}
 })
}
