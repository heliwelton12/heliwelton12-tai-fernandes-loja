export default function PhotoFields({colors, value, onChange}) {
  const {color='',view='general'} = value || {}
  return <div className="tf-links">
    <label>Cor da foto
      <select value={color} onChange={e=>onChange({color:e.target.value,view:!e.target.value?'general':view==='general'?'front':view})}>
        <option value="">Geral</option>
        {color && !colors.includes(color) && <option disabled value={color}>{color} (removida)</option>}
        {colors.map(c=><option key={c}>{c}</option>)}
      </select>
    </label>
    <label>Posição
      <select disabled={!color} value={view} onChange={e=>onChange({color,view:e.target.value})}>
        {!color && <option value="general">Sem vínculo</option>}
        <option value="front">Frente</option><option value="back">Costas</option><option value="detail">Detalhe</option>
      </select>
    </label>
  </div>
}
