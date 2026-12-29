import { useState } from 'react'
import { formatBRL } from './lib/orderMessage'
import { priceCents } from './lib/catalogFilters'
import './price-filter.css'

export default function PriceFilter({ maximum, filters, setFilters, onShowResults }) {
  const [low, setLow] = useState(filters.minPrice ?? 0)
  const [high, setHigh] = useState(filters.maxPrice ?? maximum)
  const [top, setTop] = useState('high')
  const min = Math.round(Number(low) * 100)
  const max = Math.round(Number(high) * 100)
  const limit = priceCents(maximum)
  const invalid = low === '' || high === '' || min < 0 || max > limit || min > max
  function apply(event) {
    event.preventDefault()
    if (invalid) {
      event.currentTarget.querySelector('input[type="number"]').focus()
      return
    }
    setFilters(old => ({ ...old, minPrice: min ? min/100 : null, maxPrice: max === limit ? null : max/100 }))
    if (event.nativeEvent.submitter?.name === 'show-results') onShowResults()
  }
  return <form id="tf-price-form" className="tf-price" onSubmit={apply} aria-label="Filtrar por preço">
    <strong>Filtrar por preço</strong>
    <div className="tf-price-track" style={{'--from': (invalid ? 0 : min/limit*100)+'%', '--to': (invalid ? 100 : max/limit*100)+'%'}}>
      <input type="range" min="0" max={limit} step="1" value={invalid ? 0 : min}
        aria-label="Preço mínimo" aria-valuetext={formatBRL(min/100)}
        style={{zIndex: top === 'low' || max === limit && min === max ? 3 : 1}}
        onFocus={()=>setTop('low')} onChange={e=>setLow(Math.min(+e.target.value, max)/100)} />
      <input type="range" min="0" max={limit} step="1" value={invalid ? limit : max}
        aria-label="Preço máximo" aria-valuetext={formatBRL(max/100)}
        style={{zIndex: min === 0 && max === 0 ? 4 : 2}}
        onFocus={()=>setTop('high')} onChange={e=>setHigh(Math.max(+e.target.value, min)/100)} />
    </div>
    <div className="tf-price-values">
      <label>De (R$)<input aria-label="De, em reais" type="number" inputMode="decimal" min="0" max={maximum} step="0.01" value={low} onChange={e=>setLow(e.target.value)} required /></label>
      <label>Até (R$)<input aria-label="Até, em reais" type="number" inputMode="decimal" min="0" max={maximum} step="0.01" value={high} onChange={e=>setHigh(e.target.value)} required /></label>
    </div>
    {invalid && <small role="alert">Use valores de R$ 0 a {formatBRL(maximum)}, do menor para o maior.</small>}
    <button type="submit" disabled={invalid}>Filtrar</button>
  </form>
}
