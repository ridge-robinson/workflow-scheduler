import { Workflow, BusinessModel } from '../types';

const STORAGE_KEYS = {
  WORKFLOWS: 'abel_workflows',
  BUSINESS_MODELS: 'abel_business_models',
};

// Track if we've already warned about cleanup to avoid spam
let hasWarnedAboutCleanup = false;

export function saveWorkflows(workflows: Workflow[]): void {
  try {
    const data = JSON.stringify(workflows);
    const dataSize = new Blob([data]).size;
    // Use 4MB as a safe limit (localStorage is typically 5-10MB, but we want a buffer)
    const maxSize = 4 * 1024 * 1024;
    
    if (dataSize > maxSize) {
      // Only warn once per session
      if (!hasWarnedAboutCleanup) {
        console.warn('Workflow data is large, keeping only the most recent workflows');
        hasWarnedAboutCleanup = true;
      }
      
      // Keep only the most recent 20 workflows (increased from 10)
      const recentWorkflows = workflows
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .slice(0, 20);
      
      const cleanedData = JSON.stringify(recentWorkflows);
      const cleanedSize = new Blob([cleanedData]).size;
      
      // If still too large, reduce further
      if (cleanedSize > maxSize) {
        const furtherReduced = recentWorkflows.slice(0, 10);
        localStorage.setItem(STORAGE_KEYS.WORKFLOWS, JSON.stringify(furtherReduced));
      } else {
        localStorage.setItem(STORAGE_KEYS.WORKFLOWS, cleanedData);
      }
      return;
    }
    
    localStorage.setItem(STORAGE_KEYS.WORKFLOWS, data);
    // Reset warning flag if save succeeds without cleanup
    hasWarnedAboutCleanup = false;
  } catch (error: any) {
    if (error.name === 'QuotaExceededError') {
      // Only log error once
      if (!hasWarnedAboutCleanup) {
        console.warn('Storage quota exceeded. Cleaning up old workflows...');
        hasWarnedAboutCleanup = true;
      }
      
      // Try to keep only the most recent workflows
      try {
        const recentWorkflows = workflows
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
          .slice(0, 10);
        localStorage.setItem(STORAGE_KEYS.WORKFLOWS, JSON.stringify(recentWorkflows));
      } catch (cleanupError) {
        // Last resort: keep only the 5 most recent
        try {
          const minimalWorkflows = workflows
            .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
            .slice(0, 5);
          localStorage.setItem(STORAGE_KEYS.WORKFLOWS, JSON.stringify(minimalWorkflows));
        } catch (finalError) {
          // Absolute last resort: keep only current workflow if it exists
          try {
            localStorage.removeItem(STORAGE_KEYS.WORKFLOWS);
            if (workflows.length > 0) {
              const currentWorkflow = workflows[workflows.length - 1];
              localStorage.setItem(STORAGE_KEYS.WORKFLOWS, JSON.stringify([currentWorkflow]));
            }
          } catch (lastError) {
            console.error('Failed to save workflows:', lastError);
          }
        }
      }
    } else {
      console.error('Failed to save workflows:', error);
    }
  }
}

export function loadWorkflows(): Workflow[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.WORKFLOWS);
    if (!data) return [];
    
    const workflows = JSON.parse(data);
    // Convert date strings back to Date objects and ensure workflowType exists
    return workflows.map((w: any) => ({
      ...w,
      workflowType: w.workflowType || 'recurring', // Default to recurring for old workflows
      // Migrate old daysThreshold to thresholdCondition if needed
      thresholdCondition: w.thresholdCondition || (w.daysThreshold ? {
        operator: '>=' as const,
        value: w.daysThreshold,
        subDivision: 'days' as const,
      } : undefined),
      createdAt: new Date(w.createdAt),
      updatedAt: new Date(w.updatedAt),
    }));
  } catch (error) {
    console.error('Failed to load workflows:', error);
    return [];
  }
}

export function saveBusinessModels(models: BusinessModel[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.BUSINESS_MODELS, JSON.stringify(models));
  } catch (error) {
    console.error('Failed to save business models:', error);
  }
}

export function loadBusinessModels(): BusinessModel[] | null {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.BUSINESS_MODELS);
    if (!data) return null;
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to load business models:', error);
    return null;
  }
}

