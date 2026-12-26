import {useEffect,useState} from 'react'
import {initialLink} from './lib/photoColors'
import {normalizeSearch} from './lib/catalogFilters'
import {lunaStatus} from './lib/lunaCloud'
import {money} from './lib/luna'
import {productIssues} from './lib/adminOperations'

function row(p) {
  const variants=(p.variants||[]).filter(v=>v.active!==false)
  const colors=[...new Set(variants.map(v=>v.color).filter(Boolean))]
  const sizes=[...new Set(variants.map(v=>v.size).filter(Boolean))]
  const images=(p.media||[]).filter(m=>m.media_type==='image')
  const links=images.map(item=>initialLink({id:p.id,colors},item))
  const missing=colors.flatMap(color=>['front','back'].filter(view=>!links.some(l=>l.color===color&&l.view===view)).map(view=>color+' · '+(view==='front'?'frente':'costas')))
  const photo=(images.find(m=>m.is_cover)||images[0])?.url
  return {p,photo,missing,colors,sizes}
}

const states={available:'Disponível',sold_out:'Esgotado',hidden:'Oculto'}
export default function AdminOverview({products,edit,create,duplicate,remove,busy,message,preview}){
 const [filter,choose]=useState('all')
 const [term,search]=useState('')
 const [category,select]=useState('')
 const [mode,setMode]=useState(null)
 const check=()=>{setMode(null);lunaStatus().then(setMode)}
 useEffect(()=>{check()},[])
 const rows=products.map(row)
 const groups=[
  ['all','Produtos',()=>true],
  ['available','Disponíveis',r=>r.p.status==='available'],
  ['sold_out','Esgotados',r=>r.p.status==='sold_out'],
  ['hidden','Ocultos',r=>r.p.status==='hidden'],
  ['photos','Fotos pendentes',r=>!r.photo||r.missing.length>0],
  ['incomplete','Cadastros incompletos',r=>productIssues(r.p).length>0],
  ['demo','Demonstração',r=>r.p.is_demo]
 ]
 const words=normalizeSearch(term).split(/\s+/)
 const found=rows.filter(groups.find(g=>g[0]===filter)[2]).filter(({p,colors,sizes})=>
   (!category||category===p.category?.name)&&words.every(w=>/^(pp|p|m|g|gg|xg|xgg)$/.test(w)?sizes.some(size=>normalizeSearch(size)===w):normalizeSearch([p.name,p.category?.name,p.description,p.price,...colors,...sizes].join(' ')).includes(w)))
 return <section className="ao">
   <div className="ao-title"><div><small>GESTÃO DA LOJA</small><h1>Visão geral</h1></div><button onClick={create}>＋ Novo produto</button></div>
   {message&&<p role="status">{message}</p>}
   <div className="ao-stats">{groups.slice(0,5).map(([key,label,fn])=><button key={key} aria-pressed={key===filter} onClick={()=>{choose(key);search('');select('')}}><span>{label}</span><b>{rows.filter(fn).length}</b></button>)}</div>
   <div className="ao-luna"><span aria-hidden="true">☾</span><div><b>Luna · {mode===null?'Verificando':mode?'IA configurada':'Modo catálogo'}</b><p>{mode?'Workers AI conectado ao projeto. A disponibilidade depende da cota.':preview?'Prévia local com respostas do catálogo.':'As respostas usam os dados das peças enquanto a IA estiver indisponível.'}</p></div><button onClick={check}>Verificar</button></div>
   <div className="ao-list">
    <div className="ao-tools"><h2>Catálogo <sup>{found.length}</sup></h2>
    <input type="search" placeholder="Buscar peça, cor ou tamanho" aria-label="Buscar peça, cor ou tamanho" value={term} onChange={e=>search(e.target.value)}/>
    <select aria-label="Categoria" value={category} onChange={e=>select(e.target.value)}><option value="">Todas as categorias</option>{[...new Set(products.map(p=>p.category?.name).filter(Boolean))].sort().map(c=><option key={c}>{c}</option>)}</select>
    <select aria-label="Filtrar produtos" value={filter} onChange={e=>choose(e.target.value)}>{groups.map(([key,label])=><option key={key} value={key}>{key==='all'?'Todos':label}</option>)}</select></div>
    {!found.length&&<p>Nenhuma peça encontrada. <button onClick={()=>{search('');choose('all');select('')}}>Limpar filtros</button></p>}
    {found.map(({p,photo,missing,colors,sizes})=><article key={p.id}>
      {photo?<img src={photo} alt="" loading="lazy"/>:<span>Sem foto</span>}
      <div className="ao-item"><small>{p.category?.name} {p.is_new?' · Novidade':''} {p.is_demo?' · Demo':''}</small><h3>{p.name}</h3><p>{[sizes.join(', '),colors.join(', ')].filter(Boolean).join(' · ')}</p></div>
      <strong>{money(p.price)}</strong>
      <span className={'ao-state '+p.status}>{states[p.status]||p.status}</span>
      <div className="ao-photos">{!photo?'Sem imagem':missing.length?<details><summary>{missing.length} {missing.length===1?'foto pendente':'fotos pendentes'}</summary>{missing.map(m=><p key={m}>{m}</p>)}</details>:colors.length?'✓ Fotos completas':'Foto geral'}</div>
      <div className="ao-actions"><button aria-label={'Editar '+p.name} onClick={()=>edit(p)}>Editar</button>
      {duplicate&&<details><summary aria-label={'Mais ações de '+p.name}>•••</summary><div><button disabled={!!busy} onClick={()=>duplicate(p)}>Duplicar</button><button onClick={()=>remove(p)}>Excluir</button></div></details>}</div>
    </article>)}
   </div>
 </section>
}
