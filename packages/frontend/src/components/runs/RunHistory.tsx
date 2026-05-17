import { useEffect, useState } from 'react';
import { api } from '../../api/client';
import { useWorkflowStore } from '../../stores/workflowStore';
import { useExecutionStore } from '../../stores/executionStore';
import { Play, CheckCircle, XCircle, Clock, Loader2 } from 'lucide-react';

interface RunSummary {
  id: string;
  workflowId: string;
  status: string;
  triggerType: string;
  startedAt?: string;
  finishedAt?: string;
  durationMs?: number;
}

export function RunHistory() {
  const workflowId = useWorkflowStore((s) => s.workflowId);
  const activeRunId = useExecutionStore((s) => s.activeRunId);
  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchRuns = async () => {
    if (!workflowId) return;
    setLoading(true);
    try {
      const data = await api.listRuns(workflowId);
      setRuns(data.runs);
    } catch (err) {
      console.error('Failed to list runs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRuns();
  }, [workflowId]);

  // Refresh when a run completes
  const runStatus = useExecutionStore((s) => s.runStatus);
  useEffect(() => {
    if (runStatus === 'success' || runStatus === 'failed') {
      fetchRuns();
    }
  }, [runStatus]);

  const StatusIcon = ({ status }: { status: string }) => {
    switch (status) {
      case 'running':
        return <Loader2 size={14} className="text-yellow-400 animate-spin" />;
      case 'success':
        return <CheckCircle size={14} className="text-green-400" />;
      case 'failed':
        return <XCircle size={14} className="text-red-400" />;
      case 'queued':
        return <Clock size={14} className="text-gray-400" />;
      default:
        return <Play size={14} className="text-gray-500" />;
    }
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case 'running': return '执行中';
      case 'success': return '成功';
      case 'failed': return '失败';
      case 'queued': return '排队中';
      default: return status;
    }
  };

  if (!workflowId) {
    return (
      <div className="p-3">
        <p className="text-sm text-gray-500 text-center py-8">
          请先保存或加载一个工作流
        </p>
      </div>
    );
  }

  return (
    <div className="p-3">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">
          执行历史
        </h3>
        <button
          onClick={fetchRuns}
          className="p-1 rounded hover:bg-gray-700 text-gray-400 text-xs"
        >
          {loading ? '刷新中...' : '刷新'}
        </button>
      </div>

      {runs.length === 0 && (
        <p className="text-sm text-gray-500 text-center py-8">
          暂无执行记录
        </p>
      )}

      <div className="space-y-1">
        {runs.map((run) => (
          <div
            key={run.id}
            className={`px-3 py-2 rounded border ${
              run.id === activeRunId
                ? 'border-blue-500/50 bg-blue-500/10'
                : 'border-gray-800 hover:border-gray-700 bg-gray-800'
            }`}
            style={run.id !== activeRunId ? { backgroundColor: '#1a1d24' } : {}}
          >
            <div className="flex items-center gap-2">
              <StatusIcon status={run.status} />
              <span className="text-sm text-gray-200">{statusLabel(run.status)}</span>
              <span className="text-xs text-gray-500 ml-auto">
                {run.durationMs != null ? `${(run.durationMs / 1000).toFixed(1)}s` : '-'}
              </span>
            </div>
            <div className="text-xs text-gray-600 mt-1">
              {run.startedAt ? new Date(run.startedAt).toLocaleTimeString() : '-'}
              {' · '}
              {run.triggerType === 'manual' ? '手动触发' : run.triggerType}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
