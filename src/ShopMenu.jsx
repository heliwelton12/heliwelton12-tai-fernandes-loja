import {useState,useEffect} from 'react'
import {displaySizes,getFilterOptions,isSoldOut} from './lib/catalogFilters'

export default function ShopMenu({categories,products,mobile=false,active,onSelect,onDetails,onNews}){
 const [open,setOpen]=useState('')
 const all='Todos os produtos'
 const regular=categories.filter(c=>!c.adult && c.slug!=='sex-shop')
 const safe=products.filter(p=>p.categorySlug!=='sex-shop' && p.category!=='Sex Shop')
 const close=()=>setOpen('')
 useEffect(()=>{
   function escape(e){if(e.key==='Escape')close()}
   document.addEventListener('keydown',escape)
   return ()=>document.removeEventListener('keydown',escape)
 },[])
 function select(name,filter){close();onSelect(name,filter)}
 function panel(name){
   const items=name===all?safe:safe.filter(p=>p.category===name)
   const {colors,sizes}=getFilterOptions(items.filter(p=>!isSoldOut(p)))
   return <div className="tf-fly" id={(mobile?'m-':'d-')+name.replaceAll(' ','-')}>
    {mobile&&<button className="tf-viewall" onClick={()=>select(name)}>{name===all?'Ver catálogo completo':'Ver tudo em '+name} →</button>}
    {items.length ? <>
      <div><strong>Peças em destaque</strong>{items.slice(-4).reverse().map(p=><button key={p.id} onClick={()=>{close();onDetails(p)}}>{p.name}</button>)}</div>

      {!!colors.length && <div><strong>Cores</strong>{(mobile?colors.slice(0,6):colors.slice(0,12)).map(color=><button key={color} onClick={()=>select(name,{color})}>{color}</button>)}</div>}
    </> : <div><strong>Outras categorias</strong>{regular.filter(c=>safe.some(p=>p.category===c.name)).map(c=><button key={c.name} onClick={()=>select(c.name)}>{c.name}</button>)}</div>}
    <div className="tf-menu-sizes"><strong>Tamanhos</strong>{displaySizes(sizes).map(size=><button disabled={!sizes.includes(size)} title={sizes.includes(size)?undefined:"Indisponível"} key={size} onClick={()=>select(name,{size})}>{size}</button>)}</div>
    {!mobile&&<button className="tf-viewall" onClick={()=>select(name)}>{name===all?'Ver catálogo completo':'Ver tudo em '+name} →</button>}
   </div>
 }
 return <div className={mobile?'tf-mobile-links':'nav-row desktop-only tf-navigation'} onMouseLeave={mobile?undefined:close} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))close()}}>
  <div className={mobile?'tf-groups':'nav-links'}>
  {[{name:all},...categories].map(c=>{
    const name=c.name, expanded=open===name, adult=c.adult||c.slug==='sex-shop'
    return <div className="tf-nav-group" key={name}>
      <button type="button" className={expanded||active===name?'active':''} aria-expanded={adult?undefined:expanded}
        onMouseEnter={()=>{if(!mobile && matchMedia('(hover:hover)').matches)setOpen(adult?'':name)}}
        onKeyDown={e=>{if(e.key==='ArrowDown'&&!adult){e.preventDefault();setOpen(name)}}}
        onClick={()=>{if(adult||(!mobile&&matchMedia('(hover:hover)').matches))select(name);else setOpen(expanded?'':name)}}>
        {name}{mobile&&!adult&&<span aria-hidden="true">{expanded?'−':'+'}</span>}
      </button>
      {expanded&&panel(name)}
    </div>
  })}
  </div>
  <button className={mobile?'':'offers-button'} onMouseEnter={close} onClick={()=>{close();onNews()}}>Novidades</button>
 </div>
}
