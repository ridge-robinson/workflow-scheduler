import { useStore } from '../store';
import './BusinessModelSelector.css';

export default function BusinessModelSelector() {
  const { businessModels, selectedBusinessModel, selectBusinessModel } = useStore();

  return (
    <div className="business-model-selector">
      <div className="model-grid">
        {businessModels.map((model) => (
          <div
            key={model.id}
            className={`model-card ${selectedBusinessModel?.id === model.id ? 'selected' : ''}`}
            onClick={() => selectBusinessModel(model)}
          >
            <h3>{model.name}</h3>
            {model.description && <p>{model.description}</p>}
            <div className="product-count">
              {model.products.length} product{model.products.length !== 1 ? 's' : ''}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

