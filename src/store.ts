import { create } from 'zustand';
import { BusinessModel, Product, Workflow, WorkflowStep, ServiceRequirement } from './types';
import { loadWorkflows, saveWorkflows } from './utils/storage';

interface AppState {
  businessModels: BusinessModel[];
  selectedBusinessModel: BusinessModel | null;
  selectedProduct: Product | null;
  workflows: Workflow[];
  currentWorkflow: Workflow | null;
  
  // Actions
  setBusinessModels: (models: BusinessModel[]) => void;
  selectBusinessModel: (model: BusinessModel | null) => void;
  selectProduct: (product: Product | null) => void;
  createWorkflow: (workflow: Omit<Workflow, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateWorkflow: (workflowId: string, updates: Partial<Workflow>) => void;
  setCurrentWorkflow: (workflow: Workflow | null) => void;
  addWorkflowStep: (step: WorkflowStep) => void;
  updateWorkflowStep: (stepId: string, updates: Partial<WorkflowStep>) => void;
  deleteWorkflowStep: (stepId: string) => void;
  addServiceRequirement: (stepId: string, requirement: ServiceRequirement) => void;
  removeServiceRequirement: (stepId: string, requirementId: string) => void;
}

// Initialize with example data
const initialBusinessModels: BusinessModel[] = [
  {
    id: 'bedrift',
    name: 'Bedrift',
    description: 'Digital health counseling for businesses',
    products: [
      {
        id: 'weekly',
        name: 'Weekly',
        frequency: 'weekly',
        description: 'Weekly video calls with health counselor',
        defaultDuration: 15
      },
      {
        id: 'bi_weekly',
        name: 'Bi-Weekly',
        frequency: 'bi_weekly',
        description: 'Bi-weekly video calls',
        defaultDuration: 15
      },
      {
        id: 'monthly',
        name: 'Monthly',
        frequency: 'monthly',
        description: 'Monthly video calls',
        defaultDuration: 30
      }
    ]
  },
  {
    id: 'onsite',
    name: 'ABEL Onsite',
    description: 'In-person health services at workplace',
    products: [
      {
        id: 'group_training',
        name: 'Group Training',
        frequency: 'weekly',
        description: 'Weekly group training sessions',
        defaultDuration: 60
      },
      {
        id: 'physical_therapy',
        name: 'Physical Therapy',
        frequency: 'bi_weekly',
        description: 'Bi-weekly physical therapy sessions',
        defaultDuration: 45
      }
    ]
  },
  {
    id: 'executive',
    name: 'Executive Health',
    description: 'Health counseling for executives',
    products: [
      {
        id: 'executive_lecture',
        name: 'Executive Lecture',
        frequency: 'monthly',
        description: 'Monthly health lectures for executives',
        defaultDuration: 60
      }
    ]
  }
];

// Load and deduplicate workflows, ensuring all have unique IDs
const loadedWorkflows = loadWorkflows();
const workflowMap = new Map<string, Workflow>();

loadedWorkflows.forEach((w: Workflow) => {
  // If ID already exists, generate a new unique one
  if (workflowMap.has(w.id)) {
    w.id = `${w.id}-${Math.random().toString(36).substr(2, 9)}`;
  }
  workflowMap.set(w.id, w);
});

const deduplicatedWorkflows = Array.from(workflowMap.values());

export const useStore = create<AppState>((set: any, get: any) => ({
  businessModels: initialBusinessModels,
  selectedBusinessModel: null,
  selectedProduct: null,
  workflows: deduplicatedWorkflows,
  currentWorkflow: null,

  setBusinessModels: (models: BusinessModel[]) => set({ businessModels: models }),

  selectBusinessModel: (model: BusinessModel | null) => {
    set({ 
      selectedBusinessModel: model,
      selectedProduct: null, // Reset product when model changes
      currentWorkflow: null // Clear current workflow when model changes
    });
  },

  selectProduct: (product: Product | null) => {
    const state = get();
    set({ selectedProduct: product });
    
    // When product is selected, find the first recurring workflow for this combination
    // (or any workflow if no recurring exists)
    if (state.selectedBusinessModel && product) {
      // Prefer recurring workflow, but fall back to any workflow
      const recurringWorkflow = state.workflows.find(
        (w: Workflow) => 
          w.businessModelId === state.selectedBusinessModel!.id && 
          w.productId === product.id &&
          w.workflowType === 'recurring'
      );
      
      const anyWorkflow = state.workflows.find(
        (w: Workflow) => 
          w.businessModelId === state.selectedBusinessModel!.id && 
          w.productId === product.id
      );
      
      if (recurringWorkflow) {
        set({ currentWorkflow: recurringWorkflow });
      } else if (anyWorkflow) {
        set({ currentWorkflow: anyWorkflow });
      } else {
        set({ currentWorkflow: null });
      }
    } else {
      set({ currentWorkflow: null });
    }
  },

  createWorkflow: (workflowData: Omit<Workflow, 'id' | 'createdAt' | 'updatedAt'>) => {
    const state = get();
    
    // Generate a truly unique ID using timestamp and random number
    // Keep generating until we have a unique ID
    let uniqueId: string;
    let attempts = 0;
    do {
      uniqueId = `workflow-${workflowData.businessModelId}-${workflowData.productId}-${workflowData.workflowType || 'recurring'}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      attempts++;
    } while (state.workflows.some((w: Workflow) => w.id === uniqueId) && attempts < 10);
    
    const newWorkflow: Workflow = {
      ...workflowData,
      workflowType: workflowData.workflowType || 'recurring', // Default to recurring
      id: uniqueId,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    set((state: AppState) => {
      // Deduplicate before adding
      const existingIds = new Set(state.workflows.map((w: Workflow) => w.id));
      if (existingIds.has(uniqueId)) {
        // ID collision - regenerate
        const finalId = `${uniqueId}-${Math.random().toString(36).substr(2, 9)}`;
        newWorkflow.id = finalId;
      }
      
      const updatedWorkflows = [...state.workflows, newWorkflow];
      // Deduplicate the entire array before saving
      const deduplicated = Array.from(
        new Map(updatedWorkflows.map((w: Workflow) => [w.id, w])).values()
      );
      saveWorkflows(deduplicated);
      return {
        workflows: deduplicated,
        currentWorkflow: newWorkflow
      };
    });
  },

  updateWorkflow: (workflowId: string, updates: Partial<Workflow>) => {
    set((state: AppState) => {
      const updatedWorkflows = state.workflows.map((w: Workflow) => 
        w.id === workflowId 
          ? { ...w, ...updates, updatedAt: new Date() }
          : w
      );
      saveWorkflows(updatedWorkflows);
      return {
        workflows: updatedWorkflows,
        currentWorkflow: state.currentWorkflow?.id === workflowId
          ? { ...state.currentWorkflow, ...updates, updatedAt: new Date() }
          : state.currentWorkflow
      };
    });
  },

  setCurrentWorkflow: (workflow: Workflow | null) => set({ currentWorkflow: workflow }),

  addWorkflowStep: (step: WorkflowStep) => {
    const { currentWorkflow } = get();
    if (!currentWorkflow) return;

    const updatedSteps = [...currentWorkflow.steps, step].sort((a, b) => a.weekNumber - b.weekNumber);
    
    get().updateWorkflow(currentWorkflow.id, { steps: updatedSteps });
  },

  updateWorkflowStep: (stepId: string, updates: Partial<WorkflowStep>) => {
    const { currentWorkflow } = get();
    if (!currentWorkflow) return;

    const updatedSteps = currentWorkflow.steps.map((step: WorkflowStep) =>
      step.id === stepId ? { ...step, ...updates } : step
    ).sort((a: WorkflowStep, b: WorkflowStep) => a.weekNumber - b.weekNumber);

    get().updateWorkflow(currentWorkflow.id, { steps: updatedSteps });
  },

  deleteWorkflowStep: (stepId: string) => {
    const { currentWorkflow } = get();
    if (!currentWorkflow) return;

    const updatedSteps = currentWorkflow.steps.filter((step: WorkflowStep) => step.id !== stepId);
    get().updateWorkflow(currentWorkflow.id, { steps: updatedSteps });
  },

  addServiceRequirement: (stepId: string, requirement: ServiceRequirement) => {
    const { currentWorkflow } = get();
    if (!currentWorkflow) return;

    const updatedSteps = currentWorkflow.steps.map((step: WorkflowStep) =>
      step.id === stepId
        ? { ...step, requirements: [...step.requirements, requirement] }
        : step
    );

    get().updateWorkflow(currentWorkflow.id, { steps: updatedSteps });
  },

  removeServiceRequirement: (stepId: string, requirementId: string) => {
    const { currentWorkflow } = get();
    if (!currentWorkflow) return;

    const updatedSteps = currentWorkflow.steps.map((step: WorkflowStep) =>
      step.id === stepId
        ? { ...step, requirements: step.requirements.filter((r: ServiceRequirement) => r.id !== requirementId) }
        : step
    );

    get().updateWorkflow(currentWorkflow.id, { steps: updatedSteps });
  }
}));

