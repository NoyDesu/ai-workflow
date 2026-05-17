import { memo } from 'react';
import { Handle, Position, type Node } from '@xyflow/react';
import type { WorkflowNodeData } from '../../stores/workflowStore';
import { getNodeDefinition, nodeCategoryColors } from '../../nodes/definitions';
import { useExecutionStore } from '../../stores/executionStore';
import {
  Globe,
  Brain,
  Wrench,
  FileText,
  Webhook,
  type LucideIcon,
} from 'lucide-react';

const iconMap: Record<string, LucideIcon> = {
  Globe,
  Brain,
  Wrench,
  FileText,
  Webhook,
};

export const CustomNode = memo(function CustomNode({
  data,
  id,
  selected,
  type,
}: Node<WorkflowNodeData>) {
  const def = getNodeDefinition(type || '');
  const nodeState = useExecutionStore((s) => s.nodeStates[id]);
  const categoryColor = nodeCategoryColors[def?.category || ''] ?? 'bg-gray-600';
  const Icon = iconMap[def?.icon || ''] ?? Globe;

  const statusColor =
    nodeState?.status === 'running'
      ? 'bg-yellow-400'
      : nodeState?.status === 'success'
        ? 'bg-green-400'
        : nodeState?.status === 'failed'
          ? 'bg-red-400'
          : 'bg-gray-500';

  return (
    <div
      className={`rounded-lg border-2 min-w-[180px] shadow-lg transition-shadow ${
        selected
          ? 'border-blue-400 shadow-blue-400/30'
          : 'border-gray-600 shadow-gray-900/50'
      } ${nodeState?.status === 'running' ? 'animate-pulse' : ''}`}
      style={{ backgroundColor: '#1f2937' }}
    >
      {/* Header */}
      <div className={`flex items-center gap-2 px-3 py-2 rounded-t-md ${categoryColor}`}>
        <Icon size={16} className="text-white" />
        <span className="text-white text-sm font-medium truncate">
          {data.label || def?.displayName || type}
        </span>
        <div className={`w-2 h-2 rounded-full ml-auto ${statusColor}`} />
      </div>

      {/* Body */}
      <div className="px-3 py-2 text-xs text-gray-400">
        {def?.description || type}
      </div>

      {/* Input handles (left) */}
      {def?.inputs.map((port, i) => (
        <Handle
          key={port.id}
          type="target"
          position={Position.Left}
          id={port.id}
          style={{ top: 40 + i * 20, background: '#6b7280' }}
        />
      ))}

      {/* Output handles (right) */}
      {def?.outputs.map((port, i) => (
        <Handle
          key={port.id}
          type="source"
          position={Position.Right}
          id={port.id}
          style={{ top: 40 + i * 20, background: '#6b7280' }}
        />
      ))}

      {/* No inputs? Place a hidden handle for connection compatibility */}
      {(!def?.inputs || def.inputs.length === 0) && (
        <Handle
          type="target"
          position={Position.Left}
          id="input"
          style={{ top: '50%', background: 'transparent', border: 'none' }}
        />
      )}
    </div>
  );
});
