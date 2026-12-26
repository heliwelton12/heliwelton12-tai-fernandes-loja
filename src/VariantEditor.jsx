import {reconcileVariants,variantKey} from './lib/inventory.js'

export default function VariantEditor({existing=[],sizes=[],colors=[],drafts={},setDrafts}){
 const displayDrafts=Object.fromEntries(Object.entries(drafts).map(([k,v])=>[k,{...v,stock:undefined}]))
 const {rows}=reconcileVariants(existing,sizes,colors,displayDrafts)
 const set=(key,change)=>setDrafts(current=>({...current,[key]:{...current[key],...change}}))
 return <section className="variant-editor">
  <div className="variant-editor-heading"><h3>Estoque por tamanho e cor</h3><small>Deixe a quantidade em branco quando ainda não contou o estoque. Zero significa esgotado. Ative apenas as combinações que vende.</small></div>
  {!rows.length?<p>Cadastre tamanho ou cor para controlar cada combinação.</p>:<div className="variant-table-wrap"><table><thead><tr><th>Tamanho</th><th>Cor</th><th>Em estoque</th><th>Ativa</th></tr></thead><tbody>{rows.map(v=>{
    const key=variantKey(v.size,v.color)
    const raw=drafts[key]?.stock??(v.stock_quantity??'')
    return <tr key={key}><td>{v.size||'—'}</td><td>{v.color||'—'}</td><td><input aria-label={`Estoque ${v.size||'sem tamanho'} ${v.color||'sem cor'}`} type="number" min="0" max="1000000" step="1" value={raw} placeholder="Não contado" onChange={e=>set(key,{stock:e.target.value})}/></td><td><label className="variant-switch"><input aria-label={`Ativa ${v.size||'sem tamanho'} ${v.color||'sem cor'}`} type="checkbox" checked={v.active} onChange={e=>set(key,{active:e.target.checked})}/></label></td></tr>
  })}</tbody></table></div>}
 </section>
}
