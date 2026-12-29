import { detailRows } from './lib/intimateCatalog'
import './intimate-details.css'

export default function IntimateDetails({ product }) {
  const rows = detailRows(product.description || '')
  if (!rows.length) return null
  return <section className="ti-details">
    <h3>Funções e características</h3>
    {rows.map(([label,value], index) => label
      ? <div key={index}><strong>{label}</strong><span>{value}</span></div>
      : <p key={index}>{value}</p>)}
  </section>
}
