import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useWorkflowStore } from '../../stores/workflowStore';
import { useUIStore } from '../../stores/uiStore';
import { FileText, Trash2, RefreshCw } from 'lucide-react';

interface WorkflowSummary {
  id: string;
  name: string;
  description: string;
  updatedAt: string;
}

export function WorkflowList() {
  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const loadWorkflow = useWorkflowStore((s) => s.loadWorkflow);
  const setSidebarTab = useUIStore((s) => s.setSidebarTab);

  const fetchWorkflows = async () => {
    setLoading(true);
    try {
      const data = await api.listWorkflows();
      setWorkflows(data.workflows);
    } catch (err) {
      console.error('Failed to list workflows:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, []);

  const handleLoad = async (id: string) => {
    try {
      const data = await api.getWorkflow(id);
      const wf = data as Record<string, unknown>;
      const nodes = (typeof wf.nodes === 'string' ? JSON.parse(wf.nodes as string) : wf.nodes) as Array<Record<string, unknown>>;
      const edges = (typeof wf.edges === 'string' ? JSON.parse(wf.edges as string) : wf.edges) as Array<Record<string, unknown>>;

      loadWorkflow({
        id: wf.id as string,
        name: wf.name as string,
        nodes: nodes.map((n) => ({
          id: n.id as string,
          type: n.type as string,
          position: n.position as { x: number; y: number },
          data: (n.data as Record<string, unknown>) || { label: n.type, config: {}, enabled: true, retryCount: 3, timeoutMs: 300000 },
        })),
        edges: edges.map((e) => ({
          id: e.id as string,
          source: e.source as string,
          target: e.target as string,
          sourceHandle: (e.sourceHandle as string) || 'output',
          targetHandle: (e.targetHandle as string) || 'input',
        })),
      });
      setSidebarTab('palette');
    } catch (err) {
      console.error('Failed to load workflow:', err);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`确定删除 "${name}"?`)) return;
    try {
      await api.deleteWorkflow(id);
      setWorkflows((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      console.error('Failed to delete workflow:', err);
    }
  };

  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">
          工作流列表
        </h3>
        <button
          onClick={fetchWorkflows}
          className="p-1 rounded hover:bg-gray-700 text-gray-400"
          title="刷新"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {workflows.length === 0 && (
        <p className="text-sm text-gray-500 text-center py-8">
          {loading ? '加载中...' : '暂无工作流'}
        </p>
      )}

      <div className="space-y-1">
        {workflows.map((wf) => (
          <div
            key={wf.id}
            className="flex items-center gap-2 px-3 py-2 rounded cursor-pointer
                       hover:bg-gray-800 border border-transparent hover:border-gray-700 group"
            onClick={() => handleLoad(wf.id)}
          >
            <FileText size={14} className="text-gray-500 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="text-sm text-gray-200 truncate">{wf.name}</div>
              <div className="text-xs text-gray-500">
                {new Date(wf.updatedAt).toLocaleDateString()}
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(wf.id, wf.name);
              }}
              className="p-1 rounded hover:bg-red-900/50 text-gray-600 hover:text-red-400
                         opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
