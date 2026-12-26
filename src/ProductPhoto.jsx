import { useState } from 'react'
import { getSecondaryPhoto } from './lib/catalogFilters'

export default function ProductPhoto({ product, onOpen }) {
  const [failedSecondary, setFailedSecondary] = useState('')
  const second = getSecondaryPhoto(product)
  return (
    <button
      type="button"
      className="catalog-v2-photo-link"
      onClick={onOpen}
      aria-label={`Ver detalhes de ${product.name}`}
    >
      <img className="product-photo catalog-v2-primary-photo" src={product.image} alt={product.name} loading="lazy" decoding="async" />
      {second && failedSecondary !== second && (
        <img className="product-photo catalog-v2-secondary-photo" src={second} alt="" aria-hidden="true" loading="lazy" decoding="async" onError={() => setFailedSecondary(second)} />
      )}
    </button>
  )
}
