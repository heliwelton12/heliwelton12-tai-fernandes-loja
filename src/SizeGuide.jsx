import { useEffect, useState } from 'react'
import { getFilterOptions } from './lib/catalogFilters'
import { supabaseRest } from './lib/supabaseRest'
import './size-guide.css'

export const fields = ['Busto', 'Cintura', 'Quadril', 'Sutiã', 'Manequim']
const steps = [
  ['Busto', 'Contorne o peito na altura de maior volume. Respire normalmente e confira se a fita está reta nas costas.'],
  ['Cintura', 'Procure a região mais estreita entre as costelas e o quadril. Relaxe a barriga antes de medir.'],
  ['Quadril', 'Junte os pés e passe a fita pela parte mais larga do bumbum, sem deixar que ela suba na frente.'],
]

function Diagram() {
  return <svg className="tg-form" viewBox="0 0 154 232" role="img" aria-label="Manequim com marcações no busto, na cintura e no quadril">
    <path d="M77 10V224M53 225H101" stroke="#bfa394" strokeWidth="4" strokeLinecap="round"/>
    <circle cx="77" cy="9" r="6" fill="#bd9983"/>
    <path d="M63 17H91L93 31L125 43Q119 62 126 77Q117 93 111 116C109 136 136 154 130 195Q77 205 24 195C18 154 45 136 43 116Q37 93 28 77Q35 62 29 43L61 31Z" fill="#f4dcd8" stroke="#ba817f" strokeWidth="1.4"/>
    <path d="M77 18V199M51 38Q73 75 58 121L45 198M103 38Q81 75 96 121L109 198" stroke="#ce9b96" fill="none" strokeDasharray="3 3"/>
    {[76,116,172].map((y,i)=><g key={y}>
      <path d={'M'+[28,43,24][i]+' '+y+'Q77 '+(y+7)+' '+[126,111,130][i]+' '+y} fill="none" stroke="#a43a59" strokeWidth="5"/>
      <circle cx="77" cy={y+3} r="11" fill="#8f304e"/>
      <text x="77" y={y+7} textAnchor="middle" fill="white" fontSize="12" fontWeight="700">{i+1}</text>
    </g>)}
  </svg>
}

function ModelChart({ product }) {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    supabaseRest('product_size_guides?select=measurements&product_id=eq.' + encodeURIComponent(product.id),
      { signal: controller.signal, cache: 'no-store' })
      .then(rows => setData(rows?.[0]?.measurements || {}))
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [product.id])
  const sizes = getFilterOptions([product]).sizes
  const columns = fields.filter(field => sizes.some(size => data?.[size]?.[field]))
  return <div aria-live="polite">
    {sizes.length > 0 && <p>Tamanhos cadastrados: <b>{sizes.join(' · ')}</b></p>}
    {failed ? <p>A tabela não carregou. Consulte a Tai pelo WhatsApp.</p> : !data ? <p>Buscando medidas…</p> :
      !columns.length ? <p>A tabela deste modelo ainda não foi informada. Peça as medidas à Tai antes de escolher.</p> :
      [fields.slice(0,3), fields.slice(3)].map((group,i) => {
        const visible = group.filter(field => columns.includes(field))
        if (!visible.length) return null
        return <table key={i}>
          <caption>{i ? 'Equivalências do modelo' : 'Medidas do corpo em centímetros'}</caption>
          <thead><tr><th scope="col">Tam.</th>{visible.map(f => <th scope="col" key={f}>{f}</th>)}</tr></thead>
          <tbody>{sizes.map(size => <tr key={size}><th scope="row">{size}</th>
            {visible.map(f => <td key={f}>{data[size]?.[f] || '—'}</td>)}</tr>)}</tbody>
        </table>
      })}
    {columns.length > 0 && <p>O traço indica uma medida ainda não informada.</p>}
  </div>
}

export default function SizeGuide({ products, phone }) {
  const [id, setId] = useState('')
  const models = products.filter(p => p.categorySlug !== 'sex-shop' && p.category !== 'Sex Shop')
    .sort((a,b)=>a.name.localeCompare(b.name, 'pt-BR'))
  const product = models.find(p => String(p.id) === id)
  const message = product ? 'Olá, Tai! Pode me ajudar a confirmar as medidas e o tamanho da peça ' + product.name + '?' :
    'Olá, Tai! Vim pelo guia de medidas e preciso de ajuda para escolher o tamanho.'
  return <div className="tg">
    <p>Use uma fita flexível sobre a pele ou uma roupa fina. Mantenha a fita paralela ao chão e anote os valores em centímetros, sem apertar.</p>
    <div className="tg-steps"><Diagram/><ol>{steps.map(([name, text]) =>
      <li key={name}><strong>{name}</strong>{text}</li>)}</ol></div>
    <h3>Tabela de medidas</h3>
    <p>O mesmo tamanho pode vestir de formas diferentes. Escolha a peça para consultar a modelagem.</p>
    {models.length > 0 && <select aria-label="Escolha a peça" value={id} onChange={e=>setId(e.target.value)}>
      <option value="">Selecione uma peça</option>
      {models.map(p=><option key={p.id} value={p.id}>{p.name} · {p.category}</option>)}
    </select>}
    {product && <ModelChart key={id} product={product}/>}
    <h3>Dúvidas frequentes</h3>
    {[
      ['Como medir abaixo do busto?', 'Passe a fita logo abaixo dos seios, na altura da faixa do sutiã. Anote essa medida separadamente para comparar com a indicação da marca.'],
      ['E se o busto e o quadril indicarem tamanhos diferentes?', 'Para conjuntos, confirme se as peças podem ser escolhidas separadamente. Para camisolas, veja qual região precisa de mais espaço e confira a elasticidade do tecido.'],
      ['Posso usar o tamanho do meu jeans?', 'Use o manequim como ponto de partida. Compare as medidas do corpo com a tabela do modelo antes de decidir.'],
    ].map(([question,answer])=><details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
    <a href={'https://wa.me/'+phone+'?text='+encodeURIComponent(message)} target="_blank" rel="noreferrer">Confirmar tamanho com a Tai ↗</a>
  </div>
}
