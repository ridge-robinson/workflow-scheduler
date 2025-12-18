import { useStore } from '../store';
import './ProductSelector.css';

export default function ProductSelector() {
  const { selectedBusinessModel, selectedProduct, selectProduct } = useStore();

  if (!selectedBusinessModel) return null;

  return (
    <div className="product-selector">
      <div className="product-grid">
        {selectedBusinessModel.products.map((product) => (
          <div
            key={product.id}
            className={`product-card ${selectedProduct?.id === product.id ? 'selected' : ''}`}
            onClick={() => selectProduct(product)}
          >
            <h3>{product.name}</h3>
            {product.description && <p>{product.description}</p>}
            <div className="product-meta">
              <span className="frequency-badge">{product.frequency.replace('_', '-')}</span>
              {product.defaultDuration && (
                <span className="duration-badge">{product.defaultDuration} min</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

