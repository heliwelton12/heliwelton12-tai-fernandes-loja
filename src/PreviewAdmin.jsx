import {useEffect,useState} from 'react'
import AdminOperations from './AdminOperations'
import VariantEditor from './VariantEditor'
import {fetchCatalogProducts} from './lib/catalogBackend'
import {readPreview,savePreview,clearPreview} from './lib/previewMode'
import {prepareSale,validatePrice} from './lib/adminOperations'
import {reconcileVariants} from './lib/inventory'
import './admin.css'
const empty={name:'',description:'',price:'',category:'Lingeries',composition:'',care:'',sizeGuide:'',sizes:'',colors:'',isNew:false,status:'available'}
const list=s=>[...new Set(String(s).split(',').map(v=>v.trim()).filter(Boolean))]
const audit=(p,action,changes)=>({id:crypto.randomUUID(),created_at:new Date().toISOString(),product_name:p.name,action,changes})
const delta=(p,change)=>Object.fromEntries(Object.entries(change).filter(([k,v])=>p[k]!==v).map(([k,v])=>[k,{old:p[k]??null,new:v}]))
export default function PreviewAdmin(){
 const [products,setProducts]=useState([])
 const [loaded,setLoaded]=useState(false)
 const [error,setError]=useState('')
 const [editing,setEditing]=useState(null)
 const [draft,setDraft]=useState(empty)
 const [variantDrafts,setVariantDrafts]=useState({})
 const [data,setData]=useState(readPreview)
 const [saving,setSaving]=useState(false)
 async function refresh(){
  const rows=await fetchCatalogProducts()
  setProducts((rows||[]).filter(p=>!p.demo&&p.categorySlug!=='sex-shop'))
  setData(readPreview());setLoaded(true)
 }
 useEffect(()=>{refresh().catch(e=>{setError(e.message);setLoaded(true)})},[])
 function record(p,patch,action,changes){
  const old=readPreview()
  const next=savePreview({products:{...old.products,[p.id]:{...old.products?.[p.id],...patch}},history:[audit(p,action,changes),...(old.history||[])].slice(0,300)})
  setData(next)
 }
 async function saveStock(p,v,quantity){
  record(p,{variants:p.variants.map(row=>row.id===v.id?{...row,stock_quantity:quantity}:row)},'Atualização de estoque '+[v.size,v.color].filter(Boolean).join(' · '),{stock_quantity:{old:v.stock_quantity,new:quantity}})
 }
 async function savePrice(p,price){record(p,{price},'Atualização de preço',{price:{old:p.price,new:price}})}
 function edit(p){setEditing(p);setDraft({...p,price:String(p.price).replace('.',','),sizes:(p.sizes||[]).join(', '),colors:(p.colors||[]).join(', ')});setVariantDrafts({});setError('');window.scrollTo(0,0)}
 function create(){setEditing({id:'new',variants:[]});setDraft(empty);setVariantDrafts({});setError('');window.scrollTo(0,0)}
 async function save(e){
  e.preventDefault();setSaving(true);setError('')
  try{
   const {rows,retired}=reconcileVariants(editing.variants||[],list(draft.sizes),list(draft.colors),variantDrafts)
   const variants=[...rows.filter(v=>v.id||v.active).map(v=>({...v,id:v.id||crypto.randomUUID()})),...retired.map(v=>({...v,active:false}))]
   const patch={name:draft.name.trim(),description:draft.description.trim(),price:validatePrice(draft.price),composition:draft.composition||'',care:draft.care||'',sizeGuide:draft.sizeGuide||'',category:draft.category,categorySlug:products.find(p=>p.category===draft.category)?.categorySlug||'lingeries',isNew:!!draft.isNew,status:draft.status,variants}
   if(!patch.name)throw new Error('Informe o nome.')
   if(editing.id==='new'){
    const id=crypto.randomUUID(),old=readPreview(),p={...patch,id,createdAt:new Date().toISOString(),sizes:list(draft.sizes),colors:list(draft.colors),images:[],media:[],image:'',demo:false}
    savePreview({newProducts:[...(old.newProducts||[]),p],history:[audit(p,'Cadastro de teste',{}),...(old.history||[])]})
   }else record(editing,patch,'Edição do cadastro',delta(editing,Object.fromEntries(Object.entries(patch).filter(([k])=>k!=='variants'))))
   setEditing(null);await refresh()
  }catch(e){setError(e.message)}finally{setSaving(false)}
 }
 async function registerSale(lines,reference,confirmed){
  const fresh=(await fetchCatalogProducts()).filter(p=>p.categorySlug!=='sex-shop')
  const items=prepareSale(fresh,lines)
  if(items.some(i=>!i.stock_known)&&!confirmed)throw new Error('Confirme a disponibilidade.')
  const old=readPreview(),products={...old.products}
  for(const i of items.filter(i=>i.stock_known)){
   const p=fresh.find(p=>p.id===i.product_id)
   const variants=(products[p.id]?.variants||p.variants).map(v=>v.id===i.variant_id?{...v,stock_quantity:Number(v.stock_quantity)-i.quantity}:v)
   products[p.id]={...products[p.id],variants}
  }
  const order={id:crypto.randomUUID(),created_at:new Date().toISOString(),reference:reference.trim(),status:'confirmed',items,total:items.reduce((a,i)=>a+i.price*i.quantity,0)}
  if(order.reference&&(old.orders||[]).some(o=>o.reference===order.reference))throw new Error('Referência já registrada.')
  savePreview({products,orders:[order,...(old.orders||[])],history:[audit({name:'Venda de teste'},'Pedido confirmado',{total:{old:null,new:order.total}}),...(old.history||[])]})
 }
 const set=(key,value)=>setDraft(p=>({...p,[key]:value}))
 return <div className="admin-shell dashboard">
  <header className="admin-topbar"><a className="admin-brand" href="/">Tai Fernandes <span>Moda Íntima</span></a><div className="admin-topbar-actions"><a href="/">Ver loja de teste</a><button onClick={()=>{if(confirm('Apagar somente as alterações locais de teste?')){clearPreview();location.reload()}}}>Limpar testes</button></div></header>
  <main className="admin-layout">
   <div className="ops-notice">Painel de testes · catálogo público real, alterações locais e vendas simuladas. Nenhum login, pedido ou estoque real é alterado.</div>
   {error&&<p className="ops-message" role="alert">{error}</p>}
   {!loaded?<p>Carregando catálogo…</p>:editing?<section className="ops ops-panel">
    <div className="ops-card-head"><h1>{editing.id==='new'?'Novo produto de teste':editing.name}</h1><button onClick={()=>setEditing(null)}>Voltar</button></div>
    <form onSubmit={save} className="preview-editor">
     <div className="admin-form-grid">
      <label className="admin-field admin-field-wide">Nome<input required value={draft.name} onChange={e=>set('name',e.target.value)}/></label>
      <label className="admin-field">Categoria<select value={draft.category} onChange={e=>set('category',e.target.value)}>{[...new Set(products.map(p=>p.category))].map(c=><option key={c}>{c}</option>)}</select></label>
      <label className="admin-field">Preço<input required inputMode="decimal" value={draft.price} onChange={e=>set('price',e.target.value)}/></label>
      <label className="admin-field">Tamanhos<input value={draft.sizes} placeholder="PP, P, M, G, GG" onChange={e=>set('sizes',e.target.value)}/></label>
      <label className="admin-field">Cores<input value={draft.colors} onChange={e=>set('colors',e.target.value)}/></label>
      <label className="admin-field admin-field-wide">Descrição<textarea rows="4" value={draft.description} onChange={e=>set('description',e.target.value)}/></label>
      <label className="admin-field admin-field-wide">Composição (conforme etiqueta)<input value={draft.composition} onChange={e=>set('composition',e.target.value)}/></label>
      <label className="admin-field admin-field-wide">Cuidados de lavagem<textarea value={draft.care} onChange={e=>set('care',e.target.value)}/></label>
      <label className="admin-field admin-field-wide">Medidas da peça (cm)<textarea rows="4" placeholder="Ex.: M — busto …, cintura … (somente medidas confirmadas)" value={draft.sizeGuide} onChange={e=>set('sizeGuide',e.target.value)}/></label>
      <label className="admin-field">Visibilidade<select value={draft.status} onChange={e=>set('status',e.target.value)}><option value="available">Disponível</option><option value="sold_out">Esgotado</option><option value="hidden">Oculto</option></select></label>
      <label className="ops-check"><input type="checkbox" checked={draft.isNew} onChange={e=>set('isNew',e.target.checked)}/> Marcar como novidade</label>
     </div>
     <VariantEditor existing={editing.variants} sizes={list(draft.sizes)} colors={list(draft.colors)} drafts={variantDrafts} setDrafts={setVariantDrafts}/>
     <button type="submit" className="ops-primary" disabled={saving}>{saving?'Salvando…':'Salvar no ambiente de teste'}</button>
    </form>
   </section>:<><div className="ops ops-create"><button className="ops-primary" onClick={create}>＋ Novo produto de teste</button></div><AdminOperations products={products} orders={data.orders} tests={data.checkoutTests} history={data.history} saveStock={saveStock} savePrice={savePrice} registerSale={registerSale} onEdit={edit} refresh={refresh} preview/></>}
  </main>
 </div>
}
