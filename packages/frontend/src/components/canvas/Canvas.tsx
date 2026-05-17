import { useCallback, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Connection,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useWorkflowStore, type WorkflowNodeData } from '../../stores/workflowStore';
import { useUIStore } from '../../stores/uiStore';
import { getNodeDefinition } from '../../nodes/definitions';
import { CustomNode } from './CustomNode';

const nodeTypes = {
  http_request: CustomNode,
  ai_chat: CustomNode,
  json_transform: CustomNode,
  text_template: CustomNode,
  webhook: CustomNode,
};

export function Canvas() {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    addNode,
  } = useWorkflowStore();
  const selectNode = useUIStore((s) => s.selectNode);
  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const isValidConnection = useCallback(
    (connection: Connection) => {
      if (connection.source === connection.target) return false;
      return true;
    },
    [],
  );

  const onNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      selectNode(node.id);
    },
    [selectNode],
  );

  const onPaneClick = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow');
      if (!type) return;

      const wrapper = reactFlowWrapper.current;
      if (!wrapper) return;
      const bounds = wrapper.getBoundingClientRect();
      const position = {
        x: event.clientX - bounds.left - 100,
        y: event.clientY - bounds.top - 40,
      };
      addNode(type, position);
    },
    [addNode],
  );

  return (
    <div ref={reactFlowWrapper} className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onDragOver={onDragOver}
        onDrop={onDrop}
        nodeTypes={nodeTypes}
        fitView
        deleteKeyCode={['Backspace', 'Delete']}
        multiSelectionKeyCode="Shift"
        className="bg-gray-900"
      >
        <Background color="#374151" gap={20} />
        <Controls className="!bg-gray-800 !border-gray-700 !fill-gray-300" />
        <MiniMap
          className="!bg-gray-800 !border-gray-700"
          maskColor="rgba(0,0,0,0.5)"
          nodeColor={(n) => {
            const def = getNodeDefinition(n.type || '');
            if (!def) return '#6b7280';
            if (def.category === 'source') return '#059669';
            if (def.category === 'ai') return '#7c3aed';
            if (def.category === 'transform') return '#d97706';
            return '#2563eb';
          }}
        />
      </ReactFlow>
    </div>
  );
}
