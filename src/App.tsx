import { useState, useEffect } from 'react';
import { useStore } from './store';
import BusinessModelSelector from './components/BusinessModelSelector';
import ProductSelector from './components/ProductSelector';
import WorkflowBuilder from './components/WorkflowBuilder';
import WorkflowFlowDiagram from './components/WorkflowFlowDiagram';
import { saveWorkflows } from './utils/storage';
import './App.css';

function App() {
  const { selectedBusinessModel, selectedProduct, workflows } = useStore();
  const [showDiagram, setShowDiagram] = useState(true);

  // Load workflows from localStorage on mount (already handled in store initialization)
  // This effect is no longer needed as workflows are loaded in store initialization

  // Save workflows to localStorage whenever they change (with debouncing)
  useEffect(() => {
    if (workflows.length === 0) return;
    
    const timeoutId = setTimeout(() => {
      saveWorkflows(workflows);
    }, 500); // Debounce saves by 500ms
    
    return () => clearTimeout(timeoutId);
  }, [workflows]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <h1>ABEL Workflow Automator</h1>
          <p className="subtitle">Build workflow templates for health counseling services</p>
        </div>
      </header>

      <main className="app-main">
        <div className="workflow-setup">
          <div className="setup-section">
            <h2>1. Select Business Model</h2>
            <BusinessModelSelector />
          </div>

          {selectedBusinessModel && (
            <div className="setup-section">
              <h2>2. Select Product</h2>
              <ProductSelector />
            </div>
          )}

          {selectedBusinessModel && selectedProduct && (
            <div className="setup-section">
              <h2>3. Build Workflow</h2>
              <WorkflowBuilder />
            </div>
          )}
        </div>

        {selectedBusinessModel && selectedProduct && (
          <div className="workflow-visualization">
            <div className="visualization-header">
              <div>
                <h2>Workflow Template Patterns</h2>
                <p className="template-subtitle">All workflows for {selectedBusinessModel.name} - {selectedProduct.name}. Starting workflows connect to recurring patterns.</p>
              </div>
              <button
                className="toggle-button"
                onClick={() => setShowDiagram(!showDiagram)}
              >
                {showDiagram ? 'Hide' : 'Show'} Diagram
              </button>
            </div>
            {showDiagram && <WorkflowFlowDiagram />}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;

