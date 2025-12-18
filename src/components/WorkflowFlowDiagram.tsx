import { useMemo, useEffect, useCallback, useRef } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Background,
  Controls,
  MiniMap,
  NodeTypes,
  Handle,
  Position,
  useNodesState,
  useEdgesState,
  Connection,
  addEdge,
  NodeChange,
  EdgeChange,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useStore } from '../store';
import { WorkflowStep, ServiceRequirement, Workflow, DiagramNodePosition, DiagramEdge } from '../types';
import './WorkflowFlowDiagram.css';

// Helper function to format requirement display
function formatRequirementDisplay(req: ServiceRequirement): string {
  const parts: string[] = [];
  
  if (req.duration) {
    parts.push(`${req.duration} min`);
  }
  
  if (req.exactCount !== undefined) {
    parts.push(`${req.exactCount}x`);
  } else if (req.minCount !== undefined && req.maxCount !== undefined) {
    parts.push(`${req.minCount}-${req.maxCount}x`);
  } else if (req.minCount !== undefined) {
    parts.push(`${req.minCount}+x`);
  }
  
  return parts.join(' • ');
}

interface CustomNodeData {
  step: WorkflowStep;
  label: string;
  workflowType?: 'recurring' | 'starting';
  workflowName?: string;
  isWorkflowStart?: boolean; // True if this is the first step of a workflow
}

function WorkflowNode({ data }: { data: CustomNodeData }) {
  const { step, workflowType, workflowName, isWorkflowStart } = data;
  const requirementCount = step.requirements.length;

  return (
    <div className={`workflow-node ${workflowType === 'starting' ? 'starting-workflow' : ''} ${isWorkflowStart ? 'workflow-start' : ''}`}>
      <Handle type="target" position={Position.Top} />
      {isWorkflowStart && workflowName && (
        <div className="workflow-header-badge">
          {workflowType === 'starting' ? '🚀 Starting' : '🔄 Recurring'}
          <span className="workflow-name-badge">{workflowName}</span>
        </div>
      )}
      <div className="node-header">
        <span className="node-week">Week {step.weekNumber}</span>
        {step.reminderDaysBefore && step.reminderDaysBefore > 0 && (
          <span className="reminder-badge">
            Reminder: {step.reminderDaysBefore} day{step.reminderDaysBefore !== 1 ? 's' : ''} before week end
          </span>
        )}
      </div>
      <div className="node-title">{step.name}</div>
      <div className="node-template-label">Template Pattern</div>
      <div className="node-requirements">
        <div className="requirements-count">
          {requirementCount} requirement{requirementCount !== 1 ? 's' : ''}
        </div>
        <div className="requirements-list">
          {step.requirements.slice(0, 3).map((req) => {
            const displayText = formatRequirementDisplay(req);
            return (
              <div key={req.id} className="requirement-item">
                <span className="req-type">{req.type.replace(/_/g, ' ')}</span>
                {displayText && (
                  <span className="req-details">{displayText}</span>
                )}
              </div>
            );
          })}
          {step.requirements.length > 3 && (
            <div className="requirement-more">
              +{step.requirements.length - 3} more
            </div>
          )}
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

const nodeTypes: NodeTypes = {
  workflow: WorkflowNode,
};

export default function WorkflowFlowDiagram() {
  const { currentWorkflow, selectedBusinessModel, selectedProduct, workflows, updateWorkflow } = useStore();
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const initialNodesAndEdges = useMemo(() => {
    if (!selectedBusinessModel || !selectedProduct) {
      return { nodes: [], edges: [] };
    }

    // Get all workflows for this business model + product combination
    const allWorkflows = workflows.filter(
      (w: Workflow) => 
        w.businessModelId === selectedBusinessModel.id && 
        w.productId === selectedProduct.id &&
        w.steps.length > 0
    );

    if (allWorkflows.length === 0) {
      return { nodes: [], edges: [] };
    }

    const recurringWorkflows = allWorkflows.filter((w: Workflow) => w.workflowType === 'recurring');
    const startingWorkflows = allWorkflows.filter((w: Workflow) => w.workflowType === 'starting');

    const flowNodes: Node<CustomNodeData>[] = [];
    const flowEdges: Edge[] = [];
    const ySpacing = 250;
    const nodeSpacing = 300;

    // Layout: Starting workflows on top, recurring on bottom
    // Starting workflows - place them side by side with proper spacing
    let startingWorkflowXOffset = 0;
    const startingWorkflowYPositions: { [workflowId: string]: number } = {};
    
    startingWorkflows.forEach((workflow: Workflow, workflowIndex: number) => {
      const sortedSteps = [...workflow.steps].sort((a, b) => a.weekNumber - b.weekNumber);
      // Stagger starting workflows slightly vertically to make connections clearer
      const startY = workflowIndex * 50; // Slight vertical offset for each starting workflow
      const startX = startingWorkflowXOffset;
      startingWorkflowYPositions[workflow.id] = startY;
      
      // Update offset for next workflow
      startingWorkflowXOffset += sortedSteps.length * nodeSpacing + 250; // Extra spacing between workflows
      
      sortedSteps.forEach((step, stepIndex) => {
        const nodeId = `${workflow.id}-${step.id}`;
        
        // Check for saved position
        const savedPosition = workflow.diagramLayout?.nodePositions.find(np => np.nodeId === nodeId);
        const defaultPosition = {
          x: startX + stepIndex * nodeSpacing,
          y: startY,
        };
        
        flowNodes.push({
          id: nodeId,
          type: 'workflow',
          position: savedPosition ? { x: savedPosition.x, y: savedPosition.y } : defaultPosition,
          data: {
            step,
            label: step.name,
            workflowType: 'starting',
            workflowName: workflow.name,
            isWorkflowStart: stepIndex === 0,
          },
          draggable: true,
          style: savedPosition && savedPosition.width && savedPosition.height 
            ? { width: savedPosition.width, height: savedPosition.height }
            : undefined,
        });

        // Connect steps within the same workflow
        if (stepIndex > 0) {
          const prevNodeId = `${workflow.id}-${sortedSteps[stepIndex - 1].id}`;
          flowEdges.push({
            id: `edge-${prevNodeId}-${nodeId}`,
            source: prevNodeId,
            target: nodeId,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#00a8e8', strokeWidth: 2 },
            label: stepIndex === 1 && workflow.thresholdCondition 
              ? `${workflow.thresholdCondition.operator} ${workflow.thresholdCondition.value} ${workflow.thresholdCondition.subDivision}`
              : stepIndex === 1 && workflow.daysThreshold 
                ? `≥${workflow.daysThreshold} days` 
                : undefined,
          });
        }
      });

      // Connect starting workflow to recurring workflow if specified
      // This connection is created AFTER all nodes are added, so we'll do it separately
    });

    // Now create connections from starting workflows to recurring workflows
    // Do this AFTER all nodes are created
    startingWorkflows.forEach((workflow: Workflow) => {
      if (workflow.connectsToWorkflowId) {
        const sortedSteps = [...workflow.steps].sort((a, b) => a.weekNumber - b.weekNumber);
        const targetWorkflow = recurringWorkflows.find((w: Workflow) => w.id === workflow.connectsToWorkflowId);
        
        if (targetWorkflow && targetWorkflow.steps.length > 0 && sortedSteps.length > 0) {
          const sortedTargetSteps = [...targetWorkflow.steps].sort((a, b) => a.weekNumber - b.weekNumber);
          const lastStartingStepId = `${workflow.id}-${sortedSteps[sortedSteps.length - 1].id}`;
          const firstRecurringStepId = `${targetWorkflow.id}-${sortedTargetSteps[0].id}`;
          
          // Check if both nodes exist in flowNodes
          const sourceNode = flowNodes.find(n => n.id === lastStartingStepId);
          const targetNode = flowNodes.find(n => n.id === firstRecurringStepId);
          
          if (sourceNode && targetNode) {
            const edgeId = `edge-start-${workflow.id}-recur-${targetWorkflow.id}`;
            // Check if this edge already exists (from saved layout)
            const edgeExists = flowEdges.some(e => e.id === edgeId);
            if (!edgeExists) {
              flowEdges.push({
                id: edgeId,
                source: lastStartingStepId,
                target: firstRecurringStepId,
                type: 'smoothstep',
                animated: true,
                style: { stroke: '#28a745', strokeWidth: 3, strokeDasharray: '5,5' },
                label: workflow.thresholdCondition 
                  ? `${workflow.thresholdCondition.operator} ${workflow.thresholdCondition.value} ${workflow.thresholdCondition.subDivision} →`
                  : workflow.daysThreshold 
                    ? `≥${workflow.daysThreshold} days →` 
                    : '→ Recurring',
              });
            }
          }
        }
      }
    });
    
    // Add any custom edges from saved layout
    allWorkflows.forEach((workflow: Workflow) => {
      if (workflow.diagramLayout?.customEdges) {
        workflow.diagramLayout.customEdges.forEach((customEdge: DiagramEdge) => {
          // Only add if both source and target nodes exist
          const sourceExists = flowNodes.some(n => n.id === customEdge.source);
          const targetExists = flowNodes.some(n => n.id === customEdge.target);
          if (sourceExists && targetExists && !flowEdges.some(e => e.id === customEdge.id)) {
            flowEdges.push({
              id: customEdge.id,
              source: customEdge.source,
              target: customEdge.target,
              type: customEdge.type || 'smoothstep',
              animated: customEdge.animated !== undefined ? customEdge.animated : true,
              style: customEdge.style || {},
              label: customEdge.label,
            });
          }
        });
      }
    });

    // Recurring workflows (below starting workflows) - center them below all starting workflows
    const maxStartingWidth = startingWorkflowXOffset > 0 ? startingWorkflowXOffset - 250 : 0;
    const recurringStartX = Math.max(0, (maxStartingWidth - (recurringWorkflows[0]?.steps.length || 0) * nodeSpacing) / 2);

    recurringWorkflows.forEach((workflow: Workflow, workflowIndex: number) => {
      const sortedSteps = [...workflow.steps].sort((a, b) => a.weekNumber - b.weekNumber);
      const startY = ySpacing;
      const startX = recurringStartX + workflowIndex * (sortedSteps.length * nodeSpacing + 200);

      sortedSteps.forEach((step, stepIndex) => {
        const nodeId = `${workflow.id}-${step.id}`;
        
        // Check for saved position
        const savedPosition = workflow.diagramLayout?.nodePositions.find(np => np.nodeId === nodeId);
        const defaultPosition = {
          x: startX + stepIndex * nodeSpacing,
          y: startY,
        };
        
        flowNodes.push({
          id: nodeId,
          type: 'workflow',
          position: savedPosition ? { x: savedPosition.x, y: savedPosition.y } : defaultPosition,
          data: {
            step,
            label: step.name,
            workflowType: 'recurring',
            workflowName: workflow.name,
            isWorkflowStart: stepIndex === 0,
          },
          draggable: true,
          style: savedPosition && savedPosition.width && savedPosition.height 
            ? { width: savedPosition.width, height: savedPosition.height }
            : undefined,
        });

        // Connect steps within the same workflow
        if (stepIndex > 0) {
          const prevNodeId = `${workflow.id}-${sortedSteps[stepIndex - 1].id}`;
          flowEdges.push({
            id: `edge-${prevNodeId}-${nodeId}`,
            source: prevNodeId,
            target: nodeId,
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#0066cc', strokeWidth: 2 },
          });
        }
      });
    });

    return { nodes: flowNodes, edges: flowEdges };
  }, [selectedBusinessModel?.id, selectedProduct?.id, workflows]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodesAndEdges.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialNodesAndEdges.edges);

  // Update nodes and edges when workflows change
  useEffect(() => {
    // Always update nodes and edges when selection changes, even if empty
    setNodes(initialNodesAndEdges.nodes);
    setEdges(initialNodesAndEdges.edges);
  }, [initialNodesAndEdges, setNodes, setEdges]);

  // Save node positions when they change
  const handleNodesChange = useCallback((changes: NodeChange[]) => {
    onNodesChange(changes);
  }, [onNodesChange]);

  // Save node positions to workflow when nodes change
  useEffect(() => {
    if (nodes.length === 0 || !selectedBusinessModel || !selectedProduct) return;
    
    // Debounce saving positions
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(() => {
      const allWorkflows = workflows.filter(
        (w: Workflow) => 
          w.businessModelId === selectedBusinessModel.id && 
          w.productId === selectedProduct.id
      );
      
      // Update diagram layout for each workflow
      allWorkflows.forEach((workflow: Workflow) => {
        const workflowNodes = nodes.filter(n => n.id.startsWith(`${workflow.id}-`));
        const nodePositions: DiagramNodePosition[] = workflowNodes.map(node => ({
          nodeId: node.id,
          x: node.position.x,
          y: node.position.y,
          width: node.width,
          height: node.height,
        }));
        
        updateWorkflow(workflow.id, {
          diagramLayout: {
            ...workflow.diagramLayout,
            nodePositions,
          },
        });
      });
    }, 500);
  }, [nodes, workflows, selectedBusinessModel, selectedProduct, updateWorkflow]);

  // Save edges when they change (for custom connections)
  const handleEdgesChange = useCallback((changes: EdgeChange[]) => {
    onEdgesChange(changes);
  }, [onEdgesChange]);

  // Save edges to workflow when edges change
  useEffect(() => {
    if (edges.length === 0 || !selectedBusinessModel || !selectedProduct) return;
    
    // Debounce saving edges
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    
    saveTimeoutRef.current = setTimeout(() => {
      const allWorkflows = workflows.filter(
        (w: Workflow) => 
          w.businessModelId === selectedBusinessModel.id && 
          w.productId === selectedProduct.id
      );
      
      // Find custom edges (not automatic workflow connections)
      const automaticEdgeIds = new Set<string>();
      allWorkflows.forEach((workflow: Workflow) => {
        // Mark automatic workflow step edges
        workflow.steps.forEach((step, index) => {
          if (index > 0) {
            const prevStep = workflow.steps[index - 1];
            automaticEdgeIds.add(`edge-${workflow.id}-${prevStep.id}-${workflow.id}-${step.id}`);
          }
        });
        // Mark starting to recurring connections
        if (workflow.workflowType === 'starting' && workflow.connectsToWorkflowId) {
          automaticEdgeIds.add(`edge-start-${workflow.id}-recur-${workflow.connectsToWorkflowId}`);
        }
      });
      
      // Save custom edges (those not in automaticEdgeIds)
      const customEdges = edges
        .filter(e => !automaticEdgeIds.has(e.id))
        .map(e => ({
          id: e.id,
          source: e.source,
          target: e.target,
          type: e.type,
          animated: e.animated,
          style: e.style,
          label: e.label,
        }));
      
      // Update all workflows with custom edges
      allWorkflows.forEach((workflow: Workflow) => {
        updateWorkflow(workflow.id, {
          diagramLayout: {
            ...workflow.diagramLayout,
            customEdges: customEdges.filter(e => 
              e.source.startsWith(`${workflow.id}-`) || e.target.startsWith(`${workflow.id}-`)
            ),
          },
        });
      });
    }, 500);
  }, [edges, workflows, selectedBusinessModel, selectedProduct, updateWorkflow]);

  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        const newEdge: Edge = {
          id: `edge-${params.source}-${params.target}`,
          source: params.source,
          target: params.target,
          type: 'smoothstep',
          animated: true,
          style: { stroke: '#0066cc', strokeWidth: 2 },
        };
        setEdges((eds) => [...eds, newEdge]);
      }
    },
    [setEdges]
  );
  
  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  if (nodes.length === 0) {
    return (
      <div className="empty-diagram">
        <p>Add workflow steps to see the template pattern</p>
      </div>
    );
  }

  return (
    <div className="workflow-diagram-container">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={handleEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        minZoom={0.2}
        maxZoom={1.5}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
        nodesDraggable={true}
        nodesConnectable={false}
        elementsSelectable={true}
      >
        <Background color="#dee2e6" gap={16} />
        <Controls />
        <MiniMap
          nodeColor={(node) => {
            if (node.type === 'workflow') {
              const data = node.data as CustomNodeData;
              return data.workflowType === 'starting' ? '#00a8e8' : '#0066cc';
            }
            return '#adb5bd';
          }}
          maskColor="rgba(0, 0, 0, 0.1)"
        />
      </ReactFlow>
    </div>
  );
}

