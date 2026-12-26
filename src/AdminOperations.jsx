import {useState,useMemo} from 'react'
import {money} from './lib/luna.js'
import {normalizeSearch} from './lib/catalogFilters.js'
import {productIssues,summarizeInventory,salesSummary,prepareSale,validatePrice,parseStock,LOW_STOCK} from './lib/adminOperations.js'
import {stockKnown} from './lib/inventory.js'
const date=value=>value?new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(new Date(value)):'—'
const cat=p=>p.category?.name||p.category
const state=v=>!stockKnown(v)?'Não contado':Number(v.stock_quantity)===0?'Esgotado':Number(v.stock_quantity)<=LOW_STOCK?'Estoque baixo':'Em estoque'
const fields={price:'Preço',stock_quantity:'Quantidade',active:'Variante ativa',status:'Status',name:'Nome',description:'Descrição',composition:'Composição',care_instructions:'Cuidados',size_guide:'Guia de medidas',is_new:'Novidade'}
export default function AdminOperations({products,orders=[],tests=[],history=[],saveStock,savePrice,registerSale,onEdit,refresh,ready=true,preview=false,initialTab='inventory'}){
 const [tab,choose]=useState(initialTab)
 const [search,setSearch]=useState('')
 const [filter,setFilter]=useState('all')
 const [stockDraft,setStockDraft]=useState({})
 const [priceDraft,setPriceDraft]=useState({})
 const [busy,setBusy]=useState('')
 const [message,setMessage]=useState('')
 const [productId,setProductId]=useState('')
 const [variantId,setVariantId]=useState('')
 const [quantity,setQuantity]=useState('1')
 const [lines,setLines]=useState([])
 const [reference,setReference]=useState('')
 const [days,setDays]=useState(30)
 const [confirmUnknown,setConfirmUnknown]=useState(false)
 const totals=summarizeInventory(products)
 const report=salesSummary(orders,days)
 const eligible=products.filter(p=>!p.is_demo&&!p.demo&&p.status!=='hidden')
 const selected=eligible.find(p=>p.id===productId)
 const matching=products.filter(p=>normalizeSearch([p.name,cat(p),...(p.variants||[]).flatMap(v=>[v.size,v.color])].join(' ')).includes(normalizeSearch(search)))
 const candidates=matching.filter(p=>filter==='all'||filter==='incomplete'&&productIssues(p).length||filter==='unknown'&&productIssues(p).includes('Estoque')||filter==='low'&&(p.variants||[]).some(v=>v.active!==false&&stockKnown(v)&&v.stock_quantity>0&&v.stock_quantity<=LOW_STOCK)||filter==='zero'&&(p.variants||[]).some(v=>v.active!==false&&stockKnown(v)&&v.stock_quantity===0))
 const summary=useMemo(()=>{try{return {items:prepareSale(eligible,lines)}}catch(error){return {error:error.message}}},[eligible,lines])
 async function run(key,fn){
  if(busy)return
  setBusy(key);setMessage('')
  try{await fn();setMessage('Alteração salva.');await refresh?.()}catch(error){setMessage(error.message||'Não foi possível salvar.')}finally{setBusy('')}
 }
 function addLine(){
  if(!selected){setMessage('Escolha a peça.');return}
  const next=[...lines,{product_id:productId,variant_id:variantId||null,quantity:Number(quantity)}]
  try{prepareSale(eligible,next);setLines(next);setMessage('');setQuantity('1');setConfirmUnknown(false)}catch(error){setMessage(error.message)}
 }
 function submitSale(){
  if(summary.error){setMessage(summary.error);return}
  if(summary.items.some(i=>!i.stock_known)&&!confirmUnknown){setMessage('Confirme que as peças com estoque não contado estão disponíveis.');return}
  run('sale',async()=>{await registerSale(lines,reference,confirmUnknown);setLines([]);setReference('');setConfirmUnknown(false)})
 }
 function exportCSV(){
  const esc=v=>'"'+String(v??'').replace(/"/g,'""').replace(/^[=+@-]/,"'"+String(v??'').slice(0,1))+'"'
  const csv=['Data;Referência;Total;Itens',...report.orders.map(o=>[date(o.created_at),o.reference||o.id,Number(o.total).toFixed(2).replace('.',','),(o.items||[]).map(i=>i.quantity+'x '+i.name).join(', ')].map(esc).join(';'))].join('\n')
  const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download='vendas-tai-fernandes.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section className="ops">
  <header className="ops-heading"><div><small>GESTÃO DA LOJA</small><h1>Estoque e vendas</h1></div>{refresh&&<button disabled={!!busy} onClick={()=>run('refresh',async()=>{})}>Atualizar dados</button>}</header>
  {preview&&<p className="ops-notice">AMBIENTE DE TESTE — alterações e vendas ficam apenas neste navegador.</p>}
  {!ready&&<p className="ops-notice">A gestão de vendas e o histórico definitivo serão habilitados após a migração do banco. Estoque e preços podem ser editados nos cadastros atuais.</p>}
  <nav className="ops-tabs" aria-label="Gestão">{[['inventory','Estoque'],['orders','Pedidos e vendas'],['reports','Relatórios'],['history','Histórico']].map(([key,label])=><button key={key} className={tab===key?'active':''} aria-pressed={tab===key} onClick={()=>{choose(key);setMessage('')}}>{label}</button>)}</nav>
  {message&&<p role="status" className="ops-message">{message}</p>}
  {tab==='inventory'&&<>
   <div className="ops-stats">
    {[['unknown','Estoque a contar',totals.unknown],['low','Variantes em alerta',totals.low],['zero','Variantes zeradas',totals.zero],['incomplete','Cadastros incompletos',totals.incomplete]].map(([key,label,num])=><button key={key} aria-pressed={filter===key} onClick={()=>setFilter(filter===key?'all':key)}><strong>{num}</strong><span>{label}</span></button>)}
   </div>
   <div className="ops-toolbar"><input type="search" aria-label="Buscar no estoque" placeholder="Buscar peça, cor ou tamanho" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filtrar estoque" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todos</option><option value="unknown">Estoque não contado</option><option value="low">Estoque baixo (até {LOW_STOCK})</option><option value="zero">Esgotados</option><option value="incomplete">Cadastro incompleto</option></select></div>
   {candidates.map(p=><article className="ops-stock-card" key={p.id}><div className="ops-card-head"><div><small>{cat(p)}</small><h3>{p.name}</h3><p>{productIssues(p).length?'Pendências: '+productIssues(p).join(', '):'Cadastro completo'}</p></div><button onClick={()=>onEdit(p)}>Editar cadastro</button></div>
    <div className="ops-price"><label>Preço (R$)<input aria-label={'Preço de '+p.name} inputMode="decimal" value={priceDraft[p.id]??Number(p.price).toFixed(2).replace('.',',')} onChange={e=>setPriceDraft(d=>({...d,[p.id]:e.target.value}))}/></label><button disabled={!!busy||priceDraft[p.id]===undefined} onClick={()=>run(p.id,async()=>{await savePrice(p,validatePrice(priceDraft[p.id]));setPriceDraft(d=>{const next={...d};delete next[p.id];return next})})}>Salvar preço</button></div>
    {!(p.variants||[]).length?<p className="ops-empty">Nenhuma combinação cadastrada. Edite a peça para cadastrar.</p>:<div className="variant-table-wrap"><table><thead><tr><th>Tamanho</th><th>Cor</th><th>Quantidade</th><th>Situação</th><th></th></tr></thead><tbody>
     {p.variants.filter(v=>v.active!==false).map(v=><tr key={v.id}><td>{v.size||'—'}</td><td>{v.color||'—'}</td><td><input type="number" min="0" max="1000000" step="1" placeholder="Não contado" aria-label={'Quantidade '+p.name+' '+(v.size||'')+' '+(v.color||'')} value={stockDraft[v.id]??v.stock_quantity??''} onChange={e=>setStockDraft(d=>({...d,[v.id]:e.target.value}))}/></td><td><span className={'ops-state '+(!stockKnown(v)?'unknown':v.stock_quantity<=LOW_STOCK?'low':'ok')}>{state(v)}</span></td><td><button disabled={!!busy||stockDraft[v.id]===undefined} onClick={()=>run(v.id,async()=>{await saveStock(p,v,parseStock(stockDraft[v.id]));setStockDraft(d=>{const next={...d};delete next[v.id];return next})})}>Salvar</button></td></tr>)}
    </tbody></table></div>}
   </article>)}
   {!candidates.length&&<p>Nenhuma peça neste filtro.</p>}
  </>}
  {tab==='orders'&&<>
   <div className="ops-panel"><h2>Registrar venda recebida</h2><p>Registre somente pedidos confirmados pela equipe. As quantidades conhecidas serão abatidas do estoque. Nenhum dado pessoal da cliente precisa ser cadastrado.</p>
    <div className="ops-sale-form"><label>Produto<select value={productId} onChange={e=>{setProductId(e.target.value);setVariantId('')}}><option value="">Selecione uma peça</option>{eligible.filter(p=>cat(p)!=='Sex Shop').map(p=><option value={p.id} key={p.id}>{p.name} — {money(p.price)}</option>)}</select></label>
    <label>Combinação<select value={variantId} onChange={e=>setVariantId(e.target.value)}><option value="">Selecione</option>{(selected?.variants||[]).filter(v=>v.active!==false).map(v=><option key={v.id} value={v.id}>{[v.size,v.color].filter(Boolean).join(' · ')} — {state(v)}</option>)}</select></label>
    <label>Quantidade<input type="number" min="1" max="99" value={quantity} onChange={e=>setQuantity(e.target.value)}/></label><button onClick={addLine} disabled={!ready}>Adicionar peça</button></div>
    {!!lines.length&&<><ul className="ops-sale-lines">{lines.map((line,i)=><li key={i}>{line.quantity}x {products.find(p=>p.id===line.product_id)?.name}<button onClick={()=>setLines(l=>l.filter((_,j)=>i!==j))}>Remover</button></li>)}</ul><p><b>Total:</b> {summary.items?money(summary.items.reduce((a,v)=>a+v.price*v.quantity,0)):'Confira as peças'}</p>
      {summary.items?.some(i=>!i.stock_known)&&<label className="ops-check"><input type="checkbox" checked={confirmUnknown} onChange={e=>setConfirmUnknown(e.target.checked)}/> Confirmei a disponibilidade das peças sem contagem de estoque. Elas não terão baixa automática.</label>}
      <label>Referência (opcional)<input value={reference} maxLength={80} placeholder="Ex.: Pedido WhatsApp 001" onChange={e=>setReference(e.target.value)}/></label><button className="ops-primary" disabled={!!busy||!ready} onClick={submitSale}>Confirmar venda</button></>}
   </div>
   {preview&&tests.length>0&&<div className="ops-panel"><h2>Pedidos simulados no site</h2>{tests.map(t=><article key={t.id} className="ops-order"><div><b>Teste · {date(t.created_at)}</b><p>{t.items.map(i=>i.quantity+'x '+i.name).join(', ')}</p></div><strong>{money(t.total)}</strong><button onClick={()=>{setLines(t.items.map(i=>({product_id:i.product_id,variant_id:i.variant_id,quantity:i.quantity})));setReference('Teste '+t.id.slice(0,8));setMessage('Pedido carregado. Confira e confirme a venda de teste.');window.scrollTo({top:0,behavior:'smooth'})}}>Carregar pedido</button></article>)}</div>}
   <div className="ops-panel"><h2>Vendas registradas</h2>{orders.length?orders.map(o=><article className="ops-order" key={o.id}><div><b>{o.reference||'Venda '+o.id.slice(0,8)}</b><p>{date(o.created_at)} · {o.items?.map(i=>i.quantity+'x '+i.name).join(', ')}</p></div><strong>{money(o.total)}</strong></article>):<p>Nenhuma venda registrada.</p>}</div>
  </>}
  {tab==='reports'&&<div className="ops-panel"><div className="ops-card-head"><h2>Desempenho de vendas</h2><select aria-label="Período" value={days} onChange={e=>setDays(Number(e.target.value))}><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="0">Todo o período</option></select></div>
   <div className="ops-stats"><div><strong>{money(report.total)}</strong><span>Vendas confirmadas</span></div><div><strong>{report.orders.length}</strong><span>Pedidos</span></div><div><strong>{report.units}</strong><span>Peças vendidas</span></div><div><strong>{report.orders.length?money(report.total/report.orders.length):money(0)}</strong><span>Ticket médio</span></div></div>
   <h3>Peças mais vendidas</h3>{report.top.length?report.top.map(p=><div className="ops-bar" key={p.name}><span>{p.name}</span><div><i style={{width:(p.quantity/report.top[0].quantity*100)+'%'}}/></div><b>{p.quantity}</b></div>):<p>Os dados aparecem após registrar vendas.</p>}
   <button disabled={!report.orders.length} onClick={exportCSV}>Exportar relatório CSV</button><small className="ops-muted">Valores brutos das vendas registradas, sem dedução de custos ou frete.</small>
  </div>}
  {tab==='history'&&<div className="ops-panel"><h2>Histórico de alterações</h2>{history.length?history.map(h=><article className="ops-history" key={h.id}><b>{h.product_name||h.entity}</b><small>{date(h.created_at)}</small><p>{h.action||'Alteração'}</p>{h.changes&&Object.entries(h.changes).map(([key,v])=><p key={key}><b>{fields[key]||key}:</b> {String(v.old??'Não informado').slice(0,100)} → {String(v.new??'Não informado').slice(0,100)}</p>)}</article>):<p>Nenhuma alteração registrada neste ambiente.</p>}</div>}
 </section>
}
