import { useWorkflowStore } from '../../stores/workflowStore';
import { useExecutionStore } from '../../stores/executionStore';
import { useUIStore } from '../../stores/uiStore';
import { api } from '../../api/client';
import {
  Save,
  Play,
  Undo2,
  Redo2,
  FilePlus,
  Loader2,
} from 'lucide-react';
import { useState } from 'react';

export function Toolbar() {
  const {
    workflowId,
    workflowName,
    nodes,
    edges,
    isDirty,
    pushSnapshot,
    undo,
    redo,
    undoStack,
    redoStack,
    setWorkflowId,
    loadWorkflow,
  } = useWorkflowStore();
  const { startRun, activeRunId } = useExecutionStore();
  const setSidebarTab = useUIStore((s) => s.setSidebarTab);
  const [isSaving, setIsSaving] = useState(false);
  const isRunning = activeRunId !== null;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      pushSnapshot();
      const { id } = await api.saveWorkflow({
        id: workflowId || undefined,
        name: workflowName,
        nodes: nodes.map((n) => ({
          id: n.id,
          type: n.type || '',
          position: n.position,
          data: {
            label: n.data.label,
            config: n.data.config,
            enabled: n.data.enabled,
            retryCount: n.data.retryCount,
            timeoutMs: n.data.timeoutMs,
          },
        })),
        edges: edges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          sourceHandle: e.sourceHandle || 'output',
          targetHandle: e.targetHandle || 'input',
        })),
      });
      setWorkflowId(id);
      useWorkflowStore.setState({ isDirty: false });
    } catch (err) {
      console.error('Save failed:', err);
      alert('保存失败: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsSaving(false);
    }
  };

  const handleRun = async () => {
    const id = workflowId;
    if (!id) {
      alert('请先保存工作流');
      return;
    }
    // Auto-save before running
    if (isDirty) {
      await handleSave();
    }
    try {
      const { runId } = await api.triggerRun(workflowId!);
      startRun(runId);
      setSidebarTab('history');

      // Connect WebSocket
      const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${location.host}/ws/runs/${runId}`;
      const ws = new WebSocket(wsUrl);

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        const store = useExecutionStore.getState();

        if (msg.type === 'node_start') {
          store.updateNodeState(msg.nodeId, { status: 'running', startedAt: msg.timestamp });
        } else if (msg.type === 'node_output') {
          store.updateNodeState(msg.nodeId, {
            status: 'success',
            output: msg.output,
            finishedAt: msg.timestamp,
          });
        } else if (msg.type === 'node_error') {
          store.updateNodeState(msg.nodeId, {
            status: 'failed',
            error: msg.error,
            finishedAt: msg.timestamp,
          });
        } else if (msg.type === 'run_complete') {
          store.completeRun(msg.status, msg.duration);
          ws.close();
        }
      };

      ws.onclose = () => {
        const s = useExecutionStore.getState();
        if (s.runStatus === 'running') {
          s.completeRun('failed');
        }
      };
    } catch (err) {
      console.error('Run failed:', err);
      alert('执行失败: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleNew = () => {
    useWorkflowStore.getState().resetCanvas();
  };

  return (
    <div className="h-12 bg-gray-800 border-b border-gray-700 flex items-center px-4 gap-2"
         style={{ backgroundColor: '#16181d' }}>
      {/* Workflow name */}
      <input
        type="text"
        value={workflowName}
        onChange={(e) => useWorkflowStore.getState().setWorkflowName(e.target.value)}
        className="bg-transparent text-gray-200 text-sm font-medium px-2 py-1 rounded
                   hover:bg-gray-800 focus:bg-gray-800 focus:outline-none border border-transparent
                   focus:border-gray-600 w-48"
      />

      <div className="flex-1" />

      {/* Undo/Redo */}
      <button
        onClick={undo}
        disabled={undoStack.length === 0}
        className="p-1.5 rounded hover:bg-gray-700 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed"
        title="撤销"
      >
        <Undo2 size={18} />
      </button>
      <button
        onClick={redo}
        disabled={redoStack.length === 0}
        className="p-1.5 rounded hover:bg-gray-700 text-gray-400 disabled:opacity-30 disabled:cursor-not-allowed"
        title="重做"
      >
        <Redo2 size={18} />
      </button>

      <div className="w-px h-6 bg-gray-700" />

      {/* New */}
      <button
        onClick={handleNew}
        className="p-1.5 rounded hover:bg-gray-700 text-gray-400"
        title="新建"
      >
        <FilePlus size={18} />
      </button>

      {/* Save */}
      <button
        onClick={handleSave}
        disabled={isSaving}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700
                   text-white text-sm font-medium disabled:opacity-50"
        title="保存"
      >
        {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        保存
      </button>

      {/* Run */}
      <button
        onClick={handleRun}
        disabled={isRunning}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700
                   text-white text-sm font-medium disabled:opacity-50"
        title="运行"
      >
        {isRunning ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} />}
        运行
      </button>
    </div>
  );
}
