import { getFilterOptions, hasCatalogFilters } from './lib/catalogFilters'

export default function CatalogControls({ products, filters, search, setFilters, setSearch, clear, count, category }) {
  const { sizes, colors } = getFilterOptions(products)
  const change = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }))
  const active = hasCatalogFilters(filters, search)
  return (
    <div className="catalog-v2-controls" aria-label="Filtros do catálogo">
      <div className="catalog-v2-controls-top">
        <label className="catalog-v2-search">
          <span>Buscar em {category}</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Nome ou descrição do produto" />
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
      </div>
      <div className="catalog-v2-filter-row">
        {sizes.length > 0 && (
          <label>
            <span>Tamanho</span>
            <select value={filters.size} onChange={change('size')}>
              <option value="">Todos</option>
              {sizes.map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
        )}
        {colors.length > 0 && (
          <label>
            <span>Cor</span>
            <select value={filters.color} onChange={change('color')}>
              <option value="">Todas</option>
              {colors.map((color) => <option key={color} value={color}>{color}</option>)}
            </select>
          </label>
        )}
        <label>
          <span>Disponibilidade</span>
          <select value={filters.availability} onChange={change('availability')}>
            <option value="">Todos os produtos</option>
            <option value="available">Disponíveis</option>
            <option value="sold_out">Esgotados</option>
          </select>
        </label>
      </div>
      <div className="catalog-v2-result-row">
        <span role="status" aria-live="polite">{count} {count === 1 ? 'produto' : 'produtos'}{active ? (count === 1 ? ' encontrado' : ' encontrados') : ''}</span>
        {(active || filters.sort !== 'recent') && <button type="button" onClick={clear}>Limpar filtros</button>}
      </div>
    </div>
  )
}
