export type ServiceType = 
  | 'video_call'
  | 'in_person_meeting'
  | 'physical_therapy'
  | 'journal_note'
  | 'app_workout'
  | 'lecture'
  | 'workshop'
  | 'group_training'
  | 'message'
  | 'notification_reaction'
  | 'app_check_in'
  | 'assessment'
  | 'custom';

export type Frequency = 'daily' | 'weekly' | 'bi_weekly' | 'monthly' | 'quarterly' | 'semi_year' | 'annual' | 'custom';

export type SubDivision = 'days' | 'weeks' | 'months';

export type ComparisonOperator = '<' | '>' | '<=' | '>=' | '=';

export interface FrequencyConfig {
  id: number;
  frequency: Frequency;
  subDivision: SubDivision;
}

export interface ThresholdCondition {
  operator: ComparisonOperator;
  value: number;
  subDivision: SubDivision;
}

export interface ServiceRequirement {
  id: string;
  type: ServiceType;
  name: string;
  description?: string;
  
  // For requirements with duration (video calls, meetings, etc.)
  duration?: number; // in minutes
  
  // For requirements with counts (workouts, messages, etc.)
  exactCount?: number; // Exact number required
  minCount?: number; // Minimum count (for ranges)
  maxCount?: number; // Maximum count (for ranges)
  
  // For custom requirements
  customFields?: Record<string, any>;
}

export interface WorkflowStep {
  id: string;
  weekNumber: number; // Week number (1 = first week, 2 = second week, etc.)
  requirements: ServiceRequirement[];
  name: string;
  description?: string;
  reminderDaysBefore?: number; // Days before week end (Sunday) to send reminder
  assigneeRole?: string; // e.g., 'health_counselor', 'admin'
}

export interface Product {
  id: string;
  name: string;
  frequency: Frequency;
  frequencyValue?: number; // For custom frequency
  description?: string;
  defaultDuration?: number; // Default duration in minutes
}

export interface BusinessModel {
  id: string;
  name: string;
  description?: string;
  products: Product[];
}

export type WorkflowType = 'recurring' | 'starting';

export interface DiagramNodePosition {
  nodeId: string; // Format: `${workflowId}-${stepId}`
  x: number;
  y: number;
  width?: number;
  height?: number;
}

export interface DiagramEdge {
  id: string;
  source: string;
  target: string;
  type?: string;
  animated?: boolean;
  style?: Record<string, any>;
  label?: string;
}

export interface DiagramLayout {
  nodePositions: DiagramNodePosition[];
  customEdges?: DiagramEdge[]; // User-created edges (beyond automatic workflow connections)
}

export interface Workflow {
  id: string;
  businessModelId: string;
  productId: string;
  name: string;
  description?: string;
  steps: WorkflowStep[];
  createdAt: Date;
  updatedAt: Date;
  
  // Starting workflow configuration
  workflowType: WorkflowType; // 'recurring' or 'starting'
  
  // Legacy: daysThreshold for backward compatibility
  daysThreshold?: number;
  
  // New dynamic threshold system
  thresholdCondition?: ThresholdCondition; // Dynamic threshold condition (e.g., >= 2 weeks, < 3 days)
  connectsToWorkflowId?: string; // ID of the recurring workflow this starting workflow connects to
  
  // Diagram layout persistence
  diagramLayout?: DiagramLayout;
}

export interface WorkflowTemplate {
  businessModel: BusinessModel;
  product: Product;
  workflow: Workflow;
}

