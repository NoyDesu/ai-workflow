import { useUIStore } from '../../stores/uiStore';
import { useWorkflowStore } from '../../stores/workflowStore';
import { useExecutionStore } from '../../stores/executionStore';
import { NodeConfigForm } from './NodeConfigForm';
import { X } from 'lucide-react';

export function ConfigPanel() {
  const selectedNodeId = useUIStore((s) => s.selectedNodeId);
  const configPanelOpen = useUIStore((s) => s.configPanelOpen);
  const closeConfigPanel = useUIStore((s) => s.closeConfigPanel);
  const node = useWorkflowStore((s) =>
    selectedNodeId ? s.getNodeById(selectedNodeId) : undefined,
  );
  const nodeState = useExecutionStore((s) =>
    selectedNodeId ? s.nodeStates[selectedNodeId] : undefined,
  );

  if (!configPanelOpen || !selectedNodeId) return null;

  return (
    <div className="w-80 bg-gray-800 border-l border-gray-700 overflow-y-auto flex-shrink-0"
         style={{ backgroundColor: '#1a1d24' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
        <h3 className="text-sm font-semibold text-gray-200">
          {node?.data?.label || '节点配置'}
        </h3>
        <button
          onClick={closeConfigPanel}
          className="p-1 rounded hover:bg-gray-700 text-gray-400 hover:text-gray-200"
        >
          <X size={16} />
        </button>
      </div>

      {/* Config form */}
      {selectedNodeId && <NodeConfigForm nodeId={selectedNodeId} />}

      {/* Output preview */}
      {nodeState?.output != null && (
        <div className="border-t border-gray-700 p-4">
          <h4 className="text-xs text-gray-500 uppercase tracking-wide mb-2">
            输出预览
          </h4>
          <pre className="text-xs text-gray-300 bg-gray-900 rounded p-2 overflow-x-auto max-h-64 overflow-y-auto">
            {JSON.stringify(nodeState.output, null, 2)}
          </pre>
        </div>
      )}

      {nodeState?.error && (
        <div className="border-t border-gray-700 p-4">
          <h4 className="text-xs text-red-400 uppercase tracking-wide mb-2">
            错误信息
          </h4>
          <pre className="text-xs text-red-300 bg-red-900/30 rounded p-2 overflow-x-auto">
            {nodeState.error}
          </pre>
        </div>
      )}
    </div>
  );
}
