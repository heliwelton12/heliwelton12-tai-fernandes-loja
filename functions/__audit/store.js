// Exclusivo da auditoria temporária em desenvolvimento. A loja oficial mantém
// sua política original de impedir qualquer incorporação em frames.
export async function onRequestGet({request,env}) {
 const {hostname,origin}=new URL(request.url)
 if(!/\.taifernandes-modaintima\.pages\.dev$/i.test(hostname))return new Response('Not found',{status:404})
 const upstream=await env.ASSETS.fetch(new Request(origin+'/'))
 const headers=new Headers(upstream.headers)
 const policy=headers.get('Content-Security-Policy')
 if(policy)headers.set('Content-Security-Policy',policy.replace("frame-ancestors 'none'","frame-ancestors 'self'"))
 else headers.set('Content-Security-Policy',"frame-ancestors 'self'")
 headers.set('X-Frame-Options','SAMEORIGIN')
 headers.set('X-Robots-Tag','noindex, nofollow')
 headers.set('Cache-Control','no-store')
 return new Response(upstream.body,{status:upstream.status,headers})
}
