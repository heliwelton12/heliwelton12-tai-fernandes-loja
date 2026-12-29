import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import { getFilterOptions } from './lib/catalogFilters'
import { fields } from './SizeGuide'

function ChartForm({ product }) {
  const [values,setValues] = useState(null)
  const [busy,setBusy] = useState(false)
  const [message,setMessage] = useState('')
  const sizes = getFilterOptions([product]).sizes
  useEffect(()=>{
    let current = true
    supabase.from('product_size_guides').select('measurements').eq('product_id', product.id).maybeSingle()
      .then(({data,error})=>{
        if (!current) return
        if (error) setMessage('Não foi possível ler a tabela. Selecione a peça novamente.')
        else setValues(data?.measurements || {})
      })
    return ()=>{ current=false }
  },[product.id])
  async function save(event) {
    event.preventDefault()
    if (!values || busy) return
    setBusy(true)
    setMessage('')
    try {
      const measurements = Object.fromEntries(sizes.map(size=>[size,Object.fromEntries(
        fields.map(f=>[f,values[size]?.[f]?.trim() || '']).filter(([,value])=>value)
      )]))
      const {error} = await supabase.from('product_size_guides').upsert({product_id:product.id, measurements}).select('product_id').single()
      setMessage(error ? 'Falha ao salvar. Tente novamente.' : 'Tabela salva. Reabra o guia da loja para conferir.')
    } catch { setMessage('Falha de conexão. Tente novamente.') }
    finally { setBusy(false) }
  }
  if (!sizes.length) return <p>Cadastre os tamanhos no produto antes de preencher a tabela.</p>
  if (!values) return <p role="status">{message || 'Carregando…'}</p>
  return <form onSubmit={save}>
    <p>Use as medidas do corpo indicadas pelo fornecedor em cm, como 88–94. Sutiã e manequim são equivalências opcionais. Deixe em branco o que não estiver confirmado.</p>
    {sizes.map(size=><fieldset className="tg-fields" key={size} disabled={busy}>
      <legend>Tamanho {size}</legend>
      {fields.map(field=><label key={field}>{field}
        <input maxLength={18} value={values[size]?.[field] || ''} onChange={event=>{
          setMessage('')
          setValues({...values,[size]:{...values[size],[field]:event.target.value}})
        }}/>
      </label>)}
    </fieldset>)}
    <button disabled={busy} className="tf-save">{busy?'Salvando…':'Salvar tabela'}</button>
    <p role="status">{message}</p>
  </form>
}

export default function GuideEditor({products}) {
  const [id,setId] = useState('')
  const product=products.find(p=>p.id===id)
  return <details className="tf-page-editor tg-editor">
    <summary>Guia de medidas por peça</summary>
    <label>Peça<select value={id} onChange={event=>setId(event.target.value)}>
      <option value="">Selecione uma peça</option>
      {products.filter(p=>p.category?.name!=='Sex Shop').map(p=><option key={p.id} value={p.id}>{p.name} · {p.category?.name}</option>)}
    </select></label>
    {product && <ChartForm key={id} product={product}/>}
  </details>
}
