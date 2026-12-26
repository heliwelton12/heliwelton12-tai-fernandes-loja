import { useState } from 'react'
import { displaySizes, getFilterOptions, hasCatalogFilters } from './lib/catalogFilters'

export default function CatalogControls({ products, filters, search, setFilters, setSearch, clear, count, category }) {
  const [expanded, setExpanded] = useState(false)
  const [allColors,setAllColors]=useState(false)
  const { sizes, colors } = getFilterOptions(products)
  const change = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }))
  const active = hasCatalogFilters(filters, search)
  const resetVisible = active || filters.sort !== 'recent'
  return (
    <aside className="catalog-v2-controls" aria-label="Filtros do catálogo">
      <button type="button" className="tf-mobile-filter-toggle" aria-expanded={expanded} aria-controls="tf-filter-panel" onClick={() => setExpanded(!expanded)}>
        <span>{expanded ? 'Ocultar filtros' : 'Filtrar e ordenar'}</span><span>{expanded ? '−' : '+'}</span>
      </button>
      <div id="tf-filter-panel" className={`tf-filter-panel ${expanded ? 'is-expanded' : ''}`}>
        <div className="tf-filter-title"><h2>Filtrar por</h2>{resetVisible && <button type="button" onClick={clear}>Limpar</button>}</div>
        <label className="catalog-v2-search">
          <span>Buscar</span>
          <input type="search" aria-label={`Buscar em ${category}`} value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome do produto" />
        </label>
        <label className="catalog-v2-sort">
          <span>Ordenar por</span>
          <select value={filters.sort} onChange={change('sort')}>
            <option value="recent">Mais recentes</option>
            <option value="price-asc">Menor preço</option>
            <option value="price-desc">Maior preço</option>
            <option value="name">Nome (A–Z)</option>
          </select>
        </label>
        {category !== "Sex Shop" && (
          <fieldset className="tf-filter-choice-group">
            <legend>Tamanho</legend>
            <div className="tf-filter-choices">
              <button type="button" className={!filters.size ? 'selected' : ''} aria-pressed={!filters.size} onClick={() => setFilters((current) => ({ ...current, size: '' }))}>Todos</button>
              {displaySizes(sizes).map((size) => <button disabled={!sizes.includes(size)} title={sizes.includes(size)?undefined:"Indisponível"} type="button" key={size} className={filters.size === size ? 'selected' : ''} aria-pressed={filters.size === size} onClick={() => setFilters((current) => ({ ...current, size: current.size === size ? '' : size }))}>{size}</button>)}
            </div>
          </fieldset>
        )}
        <fieldset className="tf-filter-choice-group">
          <legend>Faixa de preço (R$)</legend>
          <div className="tf-price-range">
            <label><span>De</span><input aria-label="Preço mínimo" type="number" min="0" step="0.01" placeholder="0,00" value={filters.minPrice??''} onChange={change('minPrice')}/></label>
            <label><span>Até</span><input aria-label="Preço máximo" type="number" min="0" step="0.01" placeholder="Sem limite" value={filters.maxPrice??''} onChange={change('maxPrice')}/></label>
          </div>
        </fieldset>
        {colors.length > 0 && (
          <fieldset className="tf-filter-choice-group">
            <legend>Cor</legend>
            <div className="tf-filter-choices">
              <button type="button" className={!filters.color ? 'selected' : ''} aria-pressed={!filters.color} onClick={() => setFilters((current) => ({ ...current, color: '' }))}>Todas</button>
              {(allColors?colors:colors.slice(0,8).includes(filters.color)||!filters.color?colors.slice(0,8):[...colors.slice(0,8),filters.color]).map((color) => <button type="button" key={color} className={filters.color === color ? 'selected' : ''} aria-pressed={filters.color === color} onClick={() => setFilters((current) => ({ ...current, color: current.color === color ? '' : color }))}>{color}</button>)}
            </div>
            {colors.length>8&&<button type="button" className="tf-more-colors" aria-expanded={allColors} onClick={()=>setAllColors(!allColors)}>{allColors?'Ver menos cores':'Ver todas as '+colors.length+' cores'}</button>}
          </fieldset>
        )}
        <label>
          <span>Disponibilidade</span>
          <select value={filters.availability} onChange={change('availability')}>
            <option value="">Todos os produtos</option>
            <option value="available">Não esgotados</option>
            <option value="confirmed">Estoque confirmado</option>
            <option value="unknown">Disponibilidade a confirmar</option>
            <option value="sold_out">Esgotados</option>
          </select>
        </label>
        <div className="tf-filter-mobile-bottom">
          <button type="button" onClick={() => setExpanded(false)}>Mostrar {count} {count === 1 ? 'produto' : 'produtos'}</button>
        </div>
      </div>
    </aside>
  )
}
