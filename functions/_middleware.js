import {editorialDescription} from '../src/lib/editorialDescriptions.js'
// Share metadata: public catalog only, no new secrets, no private/admin queries.
export async function onRequest(context){
 const {request,env}=context
 const url=new URL(request.url)
 const preview=/\.taifernandes-modaintima\.pages\.dev$/i.test(url.hostname)
 const response=await context.next()
 if(request.method!=='GET'||!response.headers.get('Content-Type')?.includes('text/html'))return response
 const headers=new Headers(response.headers)
 if(preview)headers.set('X-Robots-Tag','noindex, nofollow, noarchive')
 let result=new Response(response.body,{status:response.status,statusText:response.statusText,headers})
 const id=url.pathname==='/'?url.searchParams.get('peca'):null
 if(!id||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id))return result
 try{
  const base=new URL(env.VITE_SUPABASE_URL||env.SUPABASE_URL)
  const key=env.VITE_SUPABASE_PUBLISHABLE_KEY||env.VITE_SUPABASE_ANON_KEY||env.SUPABASE_PUBLISHABLE_KEY
  if(!key||base.protocol!=='https:'||!/^[-a-z0-9]+\.supabase\.co$/.test(base.hostname))return result
  const query=new URLSearchParams({id:'eq.'+id,status:'in.(available,sold_out)',is_demo:'eq.false',select:'id,name,description,category:categories!products_category_id_fkey(slug),media:product_media(url,media_type,is_cover,sort_order)'})
  const res=await fetch(base.origin+'/rest/v1/products?'+query,{headers:{apikey:key,Authorization:'Bearer '+key},signal:AbortSignal.timeout(2500)})
  if(!res.ok)return result
  const [p]=await res.json()
  if(!p?.category?.slug||p.category.slug==='sex-shop'||!p.name)return result
  const title=p.name+' | Tai Fernandes Moda Íntima',description=editorialDescription(p.id,p.description).slice(0,230)
  const link=url.origin+'/?peca='+id
  const photo=(p.media||[]).filter(m=>m.media_type==='image').sort((a,b)=>Number(b.is_cover)-Number(a.is_cover)||a.sort_order-b.sort_order)[0]?.url
  const safePhoto=photo&&/^https:\/\/[a-z0-9-]+\.supabase\.co\//i.test(photo)?photo:null
  const set=(attr,value)=>({element(e){if(value)e.setAttribute(attr,value)}})
  const rewriter=new HTMLRewriter().on('title',{element(e){e.setInnerContent(title)}})
    .on('link[rel="canonical"]',preview?{element(e){e.remove()}}:set('href',link))
    .on('meta[name="description"]',set('content',description))
    .on('meta[property="og:title"]',set('content',title)).on('meta[name="twitter:title"]',set('content',title))
    .on('meta[property="og:description"]',set('content',description)).on('meta[name="twitter:description"]',set('content',description))
    .on('meta[property="og:url"]',set('content',link))
  if(safePhoto)rewriter.on('meta[property="og:image"]',set('content',safePhoto)).on('meta[name="twitter:image"]',set('content',safePhoto))
    .on('meta[property="og:image:width"],meta[property="og:image:height"],meta[property="og:image:type"]',{element(e){e.remove()}})
    .on('meta[property="og:image:alt"]',set('content',p.name))
  return rewriter.transform(result)
 }catch{return result}
}
