import { useState, useEffect } from 'react';
import { useStore } from '../store';
import { WorkflowStep, ServiceRequirement, ServiceType, ComparisonOperator, SubDivision } from '../types';
import { getSubDivisionForFrequency } from '../utils/frequencyConfig';
import { Plus, Trash2, Edit2, Save, X } from 'lucide-react';
import './WorkflowBuilder.css';

interface ServiceTypeConfig {
  value: ServiceType;
  label: string;
  hasDuration: boolean;
  hasCount: boolean;
  hasRange: boolean;
  defaultDuration?: number;
  helpText?: string;
}

const SERVICE_TYPES: ServiceTypeConfig[] = [
  { 
    value: 'video_call', 
    label: 'Video Call', 
    hasDuration: true, 
    hasCount: true, 
    hasRange: false,
    defaultDuration: 15,
    helpText: 'Video call with health counselor'
  },
  { 
    value: 'in_person_meeting', 
    label: 'In-Person Meeting', 
    hasDuration: true, 
    hasCount: true, 
    hasRange: false,
    defaultDuration: 30,
    helpText: 'Face-to-face meeting'
  },
  { 
    value: 'physical_therapy', 
    label: 'Physical Therapy', 
    hasDuration: true, 
    hasCount: true, 
    hasRange: false,
    defaultDuration: 45,
    helpText: 'Physical therapy session'
  },
  { 
    value: 'journal_note', 
    label: 'Journal Note', 
    hasDuration: false, 
    hasCount: true, 
    hasRange: false,
    helpText: 'Journal entry or note'
  },
  { 
    value: 'app_workout', 
    label: 'App Workout', 
    hasDuration: false, 
    hasCount: true, 
    hasRange: true,
    helpText: 'Workout completed in app (e.g., 1-3 workouts)'
  },
  { 
    value: 'message', 
    label: 'Message', 
    hasDuration: false, 
    hasCount: true, 
    hasRange: true,
    helpText: 'Messages sent or received'
  },
  { 
    value: 'notification_reaction', 
    label: 'Notification Reaction', 
    hasDuration: false, 
    hasCount: true, 
    hasRange: true,
    helpText: 'Notifications reacted to or acknowledged'
  },
  { 
    value: 'app_check_in', 
    label: 'App Check-In', 
    hasDuration: false, 
    hasCount: true, 
    hasRange: false,
    helpText: 'Daily or weekly check-in in app'
  },
  { 
    value: 'lecture', 
    label: 'Lecture', 
    hasDuration: true, 
    hasCount: true, 
    hasRange: false,
    defaultDuration: 60,
    helpText: 'Health lecture or presentation'
  },
  { 
    value: 'workshop', 
    label: 'Workshop', 
    hasDuration: true, 
    hasCount: true, 
    hasRange: false,
    defaultDuration: 90,
    helpText: 'Interactive workshop session'
  },
  { 
    value: 'group_training', 
    label: 'Group Training', 
    hasDuration: true, 
    hasCount: true, 
    hasRange: false,
    defaultDuration: 60,
    helpText: 'Group training session'
  },
  { 
    value: 'assessment', 
    label: 'Assessment', 
    hasDuration: true, 
    hasCount: true, 
    hasRange: false,
    defaultDuration: 20,
    helpText: 'Health assessment or evaluation'
  },
  { 
    value: 'custom', 
    label: 'Custom Requirement', 
    hasDuration: true, 
    hasCount: true, 
    hasRange: true,
    helpText: 'Custom requirement type'
  },
];

export default function WorkflowBuilder() {
  const {
    selectedBusinessModel,
    selectedProduct,
    currentWorkflow,
    workflows,
    createWorkflow,
    updateWorkflow,
    addWorkflowStep,
    updateWorkflowStep,
    deleteWorkflowStep,
    addServiceRequirement,
    removeServiceRequirement,
    setCurrentWorkflow,
  } = useStore();
  
  // Get sub-division for current product's frequency
  const productSubDivision = selectedProduct 
    ? getSubDivisionForFrequency(selectedProduct.frequency)
    : 'days';
  
  // Get all workflows for this business model + product, deduplicated by ID
  const availableWorkflows = Array.from(
    new Map(
      workflows
        .filter(
          (w) => 
            w.businessModelId === selectedBusinessModel?.id &&
            w.productId === selectedProduct?.id
        )
        .map((w) => [w.id, w])
    ).values()
  );

  const [workflowName, setWorkflowName] = useState('');
  const [editingStep, setEditingStep] = useState<string | null>(null);

  useEffect(() => {
    if (selectedBusinessModel && selectedProduct) {
      // Check if current workflow matches the selected business model and product
      if (currentWorkflow) {
        const matchesSelection = 
          currentWorkflow.businessModelId === selectedBusinessModel.id &&
          currentWorkflow.productId === selectedProduct.id;
        
        if (matchesSelection) {
          setWorkflowName(currentWorkflow.name);
        } else {
          // Workflow doesn't match - it will be cleared by the store
          setWorkflowName(`${selectedBusinessModel.name} - ${selectedProduct.name}`);
        }
      } else {
        // No workflow exists for this combination - user can create one
        setWorkflowName(`${selectedBusinessModel.name} - ${selectedProduct.name}`);
      }
    } else {
      setWorkflowName('');
    }
  }, [selectedBusinessModel, selectedProduct, currentWorkflow]);

  const handleSaveWorkflowName = () => {
    if (selectedBusinessModel && selectedProduct) {
      if (currentWorkflow) {
        // Update existing workflow
        updateWorkflow(currentWorkflow.id, { name: workflowName });
      } else {
        // Create new workflow for this combination
        const initialWorkflow = {
          businessModelId: selectedBusinessModel.id,
          productId: selectedProduct.id,
          name: workflowName || `${selectedBusinessModel.name} - ${selectedProduct.name}`,
          description: '',
          steps: [],
          workflowType: 'recurring' as const,
        };
        createWorkflow(initialWorkflow);
      }
    }
  };

  const handleAddStep = () => {
    if (!currentWorkflow) return;

    const nextWeekNumber = currentWorkflow.steps.length > 0
      ? Math.max(...currentWorkflow.steps.map(s => s.weekNumber)) + 1
      : 1;

    const newStep: WorkflowStep = {
      id: `step-${Date.now()}`,
      weekNumber: nextWeekNumber,
      name: `Week ${nextWeekNumber}`,
      requirements: [],
      reminderDaysBefore: 1, // Reminder 1 day before week ends (Saturday)
    };

    addWorkflowStep(newStep);
    setEditingStep(newStep.id);
  };

  const handleUpdateStep = (stepId: string, updates: Partial<WorkflowStep>) => {
    updateWorkflowStep(stepId, updates);
  };

  const handleAddRequirement = (stepId: string, setEditingReqId: (id: string) => void) => {
    const defaultType = SERVICE_TYPES[0];
    const newRequirement: ServiceRequirement = {
      id: `req-${Date.now()}`,
      type: defaultType.value,
      name: defaultType.label,
      duration: defaultType.hasDuration ? defaultType.defaultDuration : undefined,
      exactCount: defaultType.hasCount ? 1 : undefined,
      minCount: undefined,
      maxCount: undefined,
    };

    addServiceRequirement(stepId, newRequirement);
    // Auto-open the new requirement in edit mode
    setEditingReqId(newRequirement.id);
  };

  // Show workflow builder even if no workflow exists - user can create one
  if (!selectedBusinessModel || !selectedProduct) return null;
  
  // If no workflow exists, show a message to create one
  if (!currentWorkflow) {
    return (
      <div className="workflow-builder">
        <div className="workflow-header">
          <div className="workflow-name-section">
            <input
              type="text"
              value={workflowName}
              onChange={(e) => setWorkflowName(e.target.value)}
              onBlur={handleSaveWorkflowName}
              className="workflow-name-input"
              placeholder="Workflow name"
            />
            <p className="workflow-hint">Enter a name and press Enter or click outside to create this workflow template</p>
          </div>
        </div>
        <div className="empty-workflow-state">
          <p>No workflow template exists for <strong>{selectedBusinessModel.name} - {selectedProduct.name}</strong> yet.</p>
          <p>Enter a workflow name above to create one, or it will be created automatically when you add your first step.</p>
        </div>
      </div>
    );
  }

  const availableRecurringWorkflows = availableWorkflows.filter(
    (w) => 
      w.workflowType === 'recurring' &&
      w.id !== currentWorkflow?.id
  );

  return (
    <div className="workflow-builder">
      {selectedBusinessModel && selectedProduct && (
        <div className="workflow-selector">
          {availableWorkflows.length > 1 && (
            <label>
              <span>Switch Workflow:</span>
              <select
                value={currentWorkflow?.id || ''}
                onChange={(e) => {
                  const selected = availableWorkflows.find((w) => w.id === e.target.value);
                  if (selected) {
                    setCurrentWorkflow(selected);
                  }
                }}
                className="workflow-switch-select"
              >
                {availableWorkflows.map((w) => {
                  // Use a combination that ensures uniqueness even if IDs somehow duplicate
                  const uniqueKey = `${w.id}-${w.workflowType}-${w.daysThreshold || 'recurring'}`;
                  return (
                  <option key={uniqueKey} value={w.id}>
                    {w.name} ({w.workflowType === 'starting' ? 'Starting' : 'Recurring'})
                    {w.workflowType === 'starting' && w.thresholdCondition && 
                      ` - ${w.thresholdCondition.operator} ${w.thresholdCondition.value} ${w.thresholdCondition.subDivision}`
                    }
                    {w.workflowType === 'starting' && !w.thresholdCondition && w.daysThreshold && 
                      ` - ≥${w.daysThreshold} days (legacy)`
                    }
                  </option>
                  );
                })}
              </select>
            </label>
          )}
          <div className="workflow-create-buttons">
            {availableRecurringWorkflows.length === 0 && (
              <button
                onClick={() => {
                  const newWorkflow = {
                    businessModelId: selectedBusinessModel.id,
                    productId: selectedProduct.id,
                    name: `${selectedBusinessModel.name} - ${selectedProduct.name} (Recurring)`,
                    description: '',
                    steps: [],
                    workflowType: 'recurring' as const,
                  };
                  createWorkflow(newWorkflow);
                }}
                className="create-recurring-workflow-button"
              >
                <Plus size={16} />
                Create Recurring Workflow
              </button>
            )}
            <button
              onClick={() => {
                const newWorkflow = {
                  businessModelId: selectedBusinessModel.id,
                  productId: selectedProduct.id,
                  name: `${selectedBusinessModel.name} - ${selectedProduct.name} (Starting)`,
                  description: '',
                  steps: [],
                  workflowType: 'starting' as const,
                  thresholdCondition: {
                    operator: '>=',
                    value: 2,
                    subDivision: selectedProduct ? getSubDivisionForFrequency(selectedProduct.frequency) : 'days',
                  },
                  connectsToWorkflowId: availableRecurringWorkflows.length > 0 ? availableRecurringWorkflows[0].id : undefined,
                };
                createWorkflow(newWorkflow);
              }}
              className="create-starting-workflow-button"
            >
              <Plus size={16} />
              Create Starting Workflow
            </button>
          </div>
        </div>
      )}
      
      <div className="workflow-header">
        <div className="workflow-name-section">
          <input
            type="text"
            value={workflowName}
            onChange={(e) => setWorkflowName(e.target.value)}
            onBlur={handleSaveWorkflowName}
            className="workflow-name-input"
            placeholder="Workflow name"
          />
          {currentWorkflow && (
            <div className="workflow-type-section">
              <label className="workflow-type-label">
                <span>Workflow Type:</span>
                <select
                  value={currentWorkflow.workflowType || 'recurring'}
                  onChange={(e) => {
                    const newType = e.target.value as 'recurring' | 'starting';
                    updateWorkflow(currentWorkflow.id, { 
                      workflowType: newType,
                      // Clear connecting workflow if switching to recurring
                      connectsToWorkflowId: newType === 'recurring' ? undefined : currentWorkflow.connectsToWorkflowId
                    });
                  }}
                  className="workflow-type-select"
                >
                  <option value="recurring">Recurring (Standard Weekly Pattern)</option>
                  <option value="starting">Starting (First Week Based on Days Left)</option>
                </select>
              </label>
              
              {currentWorkflow.workflowType === 'starting' && (
                <>
                  <div className="workflow-threshold-section">
                    <label className="workflow-threshold-label">
                      <span>Threshold Condition:</span>
                      <div className="threshold-inputs">
                        <select
                          value={currentWorkflow.thresholdCondition?.operator || '>='}
                          onChange={(e) => {
                            const operator = e.target.value as ComparisonOperator;
                            const existingCondition = currentWorkflow.thresholdCondition;
                            updateWorkflow(currentWorkflow.id, { 
                              thresholdCondition: {
                                operator,
                                value: existingCondition?.value || 0,
                                subDivision: existingCondition?.subDivision || productSubDivision,
                              }
                            });
                          }}
                          className="threshold-operator-select"
                        >
                          <option value=">=">≥ (Greater than or equal)</option>
                          <option value="<=">≤ (Less than or equal)</option>
                          <option value=">">&gt; (Greater than)</option>
                          <option value="<">&lt; (Less than)</option>
                          <option value="=">= (Equal to)</option>
                        </select>
                        <input
                          type="number"
                          value={currentWorkflow.thresholdCondition?.value || ''}
                          onChange={(e) => {
                            const value = e.target.value ? parseFloat(e.target.value) : undefined;
                            const existingCondition = currentWorkflow.thresholdCondition;
                            updateWorkflow(currentWorkflow.id, { 
                              thresholdCondition: {
                                operator: existingCondition?.operator || '>=',
                                value: value || 0,
                                subDivision: existingCondition?.subDivision || productSubDivision,
                              }
                            });
                          }}
                          placeholder="e.g., 2"
                          min="0"
                          step="0.5"
                          className="threshold-value-input"
                        />
                        <select
                          value={currentWorkflow.thresholdCondition?.subDivision || productSubDivision}
                          onChange={(e) => {
                            const subDivision = e.target.value as SubDivision;
                            const existingCondition = currentWorkflow.thresholdCondition;
                            updateWorkflow(currentWorkflow.id, { 
                              thresholdCondition: {
                                operator: existingCondition?.operator || '>=',
                                value: existingCondition?.value || 0,
                                subDivision,
                              }
                            });
                          }}
                          className="threshold-subdivision-select"
                        >
                          <option value="days">Days</option>
                          <option value="weeks">Weeks</option>
                          <option value="months">Months</option>
                        </select>
                      </div>
                      <span className="threshold-hint">
                        Use this workflow when {currentWorkflow.thresholdCondition?.operator || '>='} {currentWorkflow.thresholdCondition?.value || 0} {currentWorkflow.thresholdCondition?.subDivision || productSubDivision} remain in the period
                        {selectedProduct && ` (Product frequency: ${selectedProduct.frequency}, sub-division: ${productSubDivision})`}
                      </span>
                    </label>
                  </div>
                  
                  {availableRecurringWorkflows.length > 0 && (
                    <label className="workflow-connect-label">
                      <span>Connects To (Recurring Workflow):</span>
                      <select
                        value={currentWorkflow.connectsToWorkflowId || ''}
                        onChange={(e) => {
                          updateWorkflow(currentWorkflow.id, { connectsToWorkflowId: e.target.value || undefined });
                        }}
                        className="workflow-connect-select"
                      >
                        <option value="">Select recurring workflow...</option>
                        {availableRecurringWorkflows.map((w) => (
                          <option key={`recurring-${w.id}`} value={w.id}>
                            {w.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </>
              )}
            </div>
          )}
        </div>
        {currentWorkflow && (
          <button onClick={handleAddStep} className="add-step-button">
            <Plus size={18} />
            Add Step
          </button>
        )}
      </div>

      <div className="steps-list">
        {currentWorkflow.steps.length === 0 ? (
          <div className="empty-state">
            <p>No steps yet. Click "Add Step" to start building your workflow.</p>
          </div>
        ) : (
          currentWorkflow.steps.map((step) => (
            <WorkflowStepEditor
              key={step.id}
              step={step}
              isEditing={editingStep === step.id}
              onEdit={() => setEditingStep(step.id)}
              onCancel={() => setEditingStep(null)}
              onUpdate={(updates) => handleUpdateStep(step.id, updates)}
              onDelete={() => deleteWorkflowStep(step.id)}
              onAddRequirement={(setEditingReqId) => handleAddRequirement(step.id, setEditingReqId)}
              onRemoveRequirement={(reqId) => removeServiceRequirement(step.id, reqId)}
            />
          ))
        )}
      </div>
    </div>
  );
}

interface WorkflowStepEditorProps {
  step: WorkflowStep;
  isEditing: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onUpdate: (updates: Partial<WorkflowStep>) => void;
  onDelete: () => void;
  onAddRequirement: (setEditingReqId: (id: string) => void) => void;
  onRemoveRequirement: (reqId: string) => void;
}

function WorkflowStepEditor({
  step,
  isEditing,
  onEdit,
  onCancel,
  onUpdate,
  onDelete,
  onAddRequirement,
  onRemoveRequirement,
}: WorkflowStepEditorProps) {
  const [name, setName] = useState(step.name);
  const [weekNumber, setWeekNumber] = useState(step.weekNumber.toString());
  const [reminderDaysBefore, setReminderDaysBefore] = useState(
    step.reminderDaysBefore?.toString() || '1'
  );
  const [editingRequirementId, setEditingRequirementId] = useState<string | null>(null);

  const handleSave = () => {
    onUpdate({
      name,
      weekNumber: parseInt(weekNumber) || 1,
      reminderDaysBefore: parseInt(reminderDaysBefore) || 1,
    });
    onCancel();
  };

  return (
    <div className="workflow-step">
      <div className="step-header">
        <div className="step-info">
          <span className="step-week">Week {step.weekNumber}</span>
          {!isEditing ? (
            <>
              <h4>{step.name}</h4>
              <button onClick={onEdit} className="edit-button">
                <Edit2 size={16} />
              </button>
            </>
          ) : (
            <div className="step-edit-form">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Step name"
                className="step-name-input"
              />
              <div className="step-fields">
                <label>
                  Week Number:
                  <input
                    type="number"
                    value={weekNumber}
                    onChange={(e) => setWeekNumber(e.target.value)}
                    min="1"
                    className="week-number-input"
                  />
                </label>
                <label>
                  Reminder (days before week end):
                  <input
                    type="number"
                    value={reminderDaysBefore}
                    onChange={(e) => setReminderDaysBefore(e.target.value)}
                    min="0"
                    max="7"
                    className="reminder-input"
                  />
                </label>
              </div>
              <div className="step-actions">
                <button onClick={handleSave} className="save-button">
                  <Save size={16} />
                  Save
                </button>
                <button onClick={onCancel} className="cancel-button">
                  <X size={16} />
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
        {!isEditing && (
          <button onClick={onDelete} className="delete-button">
            <Trash2 size={16} />
          </button>
        )}
      </div>

      <div className="requirements-section">
        <div className="requirements-header">
          <h5>Requirements to Complete by End of Week {step.weekNumber}</h5>
          {!isEditing && (
            <button onClick={() => onAddRequirement(setEditingRequirementId)} className="add-requirement-button">
              <Plus size={14} />
              Add Requirement
            </button>
          )}
        </div>
        {step.requirements.length === 0 ? (
          <p className="no-requirements">No requirements yet. Add requirements that must be completed by the end of this week.</p>
        ) : (
          <div className="requirements-list">
            {step.requirements.map((req) => (
              <ServiceRequirementEditor
                key={req.id}
                requirement={req}
                isEditingRequirement={editingRequirementId === req.id}
                onStartEdit={() => setEditingRequirementId(req.id)}
                onStopEdit={() => setEditingRequirementId(null)}
                onUpdate={(updates) => {
                  const updatedRequirements = step.requirements.map((r) =>
                    r.id === req.id ? { ...r, ...updates } : r
                  );
                  onUpdate({ requirements: updatedRequirements });
                  setEditingRequirementId(null);
                }}
                onDelete={() => onRemoveRequirement(req.id)}
                isStepEditing={isEditing}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface ServiceRequirementEditorProps {
  requirement: ServiceRequirement;
  isEditingRequirement: boolean;
  onStartEdit: () => void;
  onStopEdit: () => void;
  onUpdate: (updates: Partial<ServiceRequirement>) => void;
  onDelete: () => void;
  isStepEditing: boolean;
}

function ServiceRequirementEditor({
  requirement,
  isEditingRequirement,
  onStartEdit,
  onStopEdit,
  onUpdate,
  onDelete,
  isStepEditing,
}: ServiceRequirementEditorProps) {
  const [isEditingReq, setIsEditingReq] = useState(isEditingRequirement);
  
  // Sync with parent state
  useEffect(() => {
    setIsEditingReq(isEditingRequirement);
  }, [isEditingRequirement]);
  
  const [name, setName] = useState(requirement.name);
  const [type, setType] = useState(requirement.type);
  const [duration, setDuration] = useState(requirement.duration?.toString() || '');
  const [exactCount, setExactCount] = useState(requirement.exactCount?.toString() || '');
  const [minCount, setMinCount] = useState(requirement.minCount?.toString() || '');
  const [maxCount, setMaxCount] = useState(requirement.maxCount?.toString() || '');
  const [useRange, setUseRange] = useState(
    requirement.minCount !== undefined && requirement.maxCount !== undefined
  );
  
  // Sync form fields with requirement data when it changes (but not when editing)
  useEffect(() => {
    if (!isEditingReq) {
      setName(requirement.name);
      setType(requirement.type);
      setDuration(requirement.duration?.toString() || '');
      setExactCount(requirement.exactCount?.toString() || '');
      setMinCount(requirement.minCount?.toString() || '');
      setMaxCount(requirement.maxCount?.toString() || '');
      setUseRange(
        requirement.minCount !== undefined && requirement.maxCount !== undefined
      );
    }
  }, [requirement, isEditingReq]);

  const typeConfig = SERVICE_TYPES.find(t => t.value === type) || SERVICE_TYPES[0];

  const handleTypeChange = (newType: ServiceType) => {
    setType(newType);
    const config = SERVICE_TYPES.find(t => t.value === newType);
    if (config) {
      // Update name to match type label if it was the default
      if (name === SERVICE_TYPES.find(t => t.value === type)?.label) {
        setName(config.label);
      }
      // Set defaults based on type
      if (config.defaultDuration && !duration) {
        setDuration(config.defaultDuration.toString());
      }
      if (config.hasCount && !exactCount && !minCount) {
        setExactCount('1');
      }
    }
  };

  const handleSave = () => {
    const updates: Partial<ServiceRequirement> = {
      name,
      type,
    };

    // Clear duration if type doesn't support it, otherwise set it
    if (typeConfig.hasDuration) {
      updates.duration = duration ? parseInt(duration) : undefined;
    } else {
      updates.duration = undefined; // Clear duration for types that don't support it
    }

    // Clear count fields if type doesn't support it, otherwise set them
    if (typeConfig.hasCount) {
      if (useRange) {
        updates.minCount = minCount ? parseInt(minCount) : undefined;
        updates.maxCount = maxCount ? parseInt(maxCount) : undefined;
        updates.exactCount = undefined;
      } else {
        updates.exactCount = exactCount ? parseInt(exactCount) : undefined;
        updates.minCount = undefined;
        updates.maxCount = undefined;
      }
    } else {
      // Clear all count fields if type doesn't support counts
      updates.exactCount = undefined;
      updates.minCount = undefined;
      updates.maxCount = undefined;
    }

    onUpdate(updates);
    setIsEditingReq(false);
    onStopEdit();
  };

  const displayCount = requirement.exactCount 
    ? `${requirement.exactCount}`
    : requirement.minCount && requirement.maxCount
    ? `${requirement.minCount}-${requirement.maxCount}`
    : requirement.minCount
    ? `${requirement.minCount}+`
    : null;

  return (
    <div className="service-requirement">
      {!isEditingReq ? (
        <>
          <div className="requirement-info">
            <div className="requirement-header-row">
              <span className="requirement-type-badge">{typeConfig.label}</span>
              {typeConfig.helpText && (
                <span className="requirement-help" title={typeConfig.helpText}>ℹ️</span>
              )}
            </div>
            <div className="requirement-details-row">
              <span className="requirement-name">{requirement.name}</span>
              {requirement.duration && typeConfig.hasDuration && (
                <span className="requirement-duration">{requirement.duration} min</span>
              )}
              {displayCount && typeConfig.hasCount && (
                <span className="requirement-count">
                  {displayCount}x required
                </span>
              )}
              {!requirement.duration && !displayCount && (
                <span className="requirement-placeholder">Configure details</span>
              )}
            </div>
          </div>
          {isStepEditing && (
            <div className="requirement-actions">
              <button onClick={() => { setIsEditingReq(true); onStartEdit(); }} className="edit-req-button">
                <Edit2 size={14} />
              </button>
              <button onClick={onDelete} className="delete-req-button">
                <Trash2 size={14} />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="requirement-edit-form">
          <div className="form-section">
            <label>
              Requirement Type
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value as ServiceType)}
                className="requirement-type-select"
              >
                {SERVICE_TYPES.map((st) => (
                  <option key={st.value} value={st.value}>
                    {st.label}
                  </option>
                ))}
              </select>
              {typeConfig.helpText && (
                <span className="field-help-text">{typeConfig.helpText}</span>
              )}
            </label>
          </div>

          <div className="form-section">
            <label>
              Requirement Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Weekly check-in call"
                className="requirement-name-input"
              />
            </label>
          </div>

          {typeConfig.hasDuration && (
            <div className="form-section">
              <label>
                Duration (minutes)
                <input
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g., 15"
                  min="1"
                  className="requirement-duration-input"
                />
              </label>
            </div>
          )}

          {typeConfig.hasCount && (
            <div className="form-section">
              <label className="count-type-toggle">
                <input
                  type="checkbox"
                  checked={useRange}
                  onChange={(e) => setUseRange(e.target.checked)}
                />
                <span>Use range (min-max) instead of exact count</span>
              </label>

              {useRange ? (
                <div className="count-inputs">
                  <label>
                    Minimum Count
                    <input
                      type="number"
                      value={minCount}
                      onChange={(e) => setMinCount(e.target.value)}
                      placeholder="e.g., 1"
                      min="0"
                      className="count-input"
                    />
                  </label>
                  <label>
                    Maximum Count
                    <input
                      type="number"
                      value={maxCount}
                      onChange={(e) => setMaxCount(e.target.value)}
                      placeholder="e.g., 3"
                      min="0"
                      className="count-input"
                    />
                  </label>
                </div>
              ) : (
                <div className="form-section">
                  <label>
                    Exact Count
                    <input
                      type="number"
                      value={exactCount}
                      onChange={(e) => setExactCount(e.target.value)}
                      placeholder="e.g., 2"
                      min="1"
                      className="count-input"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          <div className="requirement-edit-actions">
            <button onClick={handleSave} className="save-req-button">
              <Save size={14} />
              Save
            </button>
            <button onClick={() => { setIsEditingReq(false); onStopEdit(); }} className="cancel-req-button">
              <X size={14} />
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

