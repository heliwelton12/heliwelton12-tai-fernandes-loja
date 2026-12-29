import PriceFilter from './PriceFilter'
import { useState } from 'react'
import { displaySizes, getFilterOptions, hasCatalogFilters } from './lib/catalogFilters'

export default function CatalogControls({ products, filters, search, setFilters, setSearch, clear, count, category }) {
  const [expanded, setExpanded] = useState(false)
  const [reset, setReset] = useState(0)
  const maximum = products.reduce((max,p) => Math.max(max,Number(p.price) || 0), 0)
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
        <div className="tf-filter-title"><h2>Filtrar por</h2>{resetVisible && <button type="button" onClick={() => { clear(); setReset(n=>n+1) }}>Limpar</button>}</div>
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
        {maximum > 0 && <PriceFilter key={[maximum,reset,filters.minPrice,filters.maxPrice].join('-')}
          maximum={maximum} filters={filters} setFilters={setFilters} onShowResults={() => setExpanded(false)} />}
        {category !== "Sex Shop" && (
          <fieldset className="tf-filter-choice-group">
            <legend>Tamanho</legend>
            <div className="tf-filter-choices">
              <button type="button" className={!filters.size ? 'selected' : ''} aria-pressed={!filters.size} onClick={() => setFilters((current) => ({ ...current, size: '' }))}>Todos</button>
              {displaySizes(sizes).map((size) => <button disabled={!sizes.includes(size)} title={sizes.includes(size)?undefined:"Indisponível"} type="button" key={size} className={filters.size === size ? 'selected' : ''} aria-pressed={filters.size === size} onClick={() => setFilters((current) => ({ ...current, size: current.size === size ? '' : size }))}>{size}</button>)}
            </div>
          </fieldset>
        )}
        {colors.length > 0 && (
          <fieldset className="tf-filter-choice-group">
            <legend>Cor</legend>
            <div className="tf-filter-choices">
              <button type="button" className={!filters.color ? 'selected' : ''} aria-pressed={!filters.color} onClick={() => setFilters((current) => ({ ...current, color: '' }))}>Todas</button>
              {colors.map((color) => <button type="button" key={color} className={filters.color === color ? 'selected' : ''} aria-pressed={filters.color === color} onClick={() => setFilters((current) => ({ ...current, color: current.color === color ? '' : color }))}>{color}</button>)}
            </div>
          </fieldset>
        )}
        <label>
          <span>Disponibilidade</span>
          <select value={filters.availability} onChange={change('availability')}>
            <option value="">Todos os produtos</option>
            <option value="available">Disponíveis</option>
            <option value="sold_out">Esgotados</option>
          </select>
        </label>
        <div className="tf-filter-mobile-bottom">
          {maximum > 0 ? (
            <button type="submit" form="tf-price-form" name="show-results">Aplicar filtros e ver produtos</button>
          ) : (
            <button type="button" onClick={() => setExpanded(false)}>Mostrar {count} {count === 1 ? 'produto' : 'produtos'}</button>
          )}
        </div>
      </div>
    </aside>
  )
}
