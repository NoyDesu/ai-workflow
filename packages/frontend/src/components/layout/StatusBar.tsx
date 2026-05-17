import { useWorkflowStore } from '../../stores/workflowStore';
import { useExecutionStore } from '../../stores/executionStore';
import { Wifi, WifiOff, Clock } from 'lucide-react';
import { useEffect, useState } from 'react';

export function StatusBar() {
  const isDirty = useWorkflowStore((s) => s.isDirty);
  const workflowId = useWorkflowStore((s) => s.workflowId);
  const runStatus = useExecutionStore((s) => s.runStatus);
  const duration = useExecutionStore((s) => s.duration);
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    const check = async () => {
      try {
        const res = await fetch('/api/health');
        setConnected(res.ok);
      } catch {
        setConnected(false);
      }
    };
    check();
    const interval = setInterval(check, 30000);
    return () => clearInterval(interval);
  }, []);

  const statusText =
    runStatus === 'running'
      ? '执行中...'
      : runStatus === 'success'
        ? `执行成功${duration != null ? ` (${(duration / 1000).toFixed(1)}s)` : ''}`
        : runStatus === 'failed'
          ? '执行失败'
          : isDirty
            ? '未保存'
            : '就绪';

  const statusColor =
    runStatus === 'running'
      ? 'text-yellow-400'
      : runStatus === 'success'
        ? 'text-green-400'
        : runStatus === 'failed'
          ? 'text-red-400'
          : isDirty
            ? 'text-yellow-500'
            : 'text-gray-400';

  return (
    <div className="h-7 bg-gray-900 border-t border-gray-700 flex items-center px-4 gap-4 text-xs text-gray-500">
      <div className="flex items-center gap-1.5">
        {connected ? (
          <Wifi size={12} className="text-green-500" />
        ) : (
          <WifiOff size={12} className="text-red-500" />
        )}
        <span>{connected ? '已连接' : '断开'}</span>
      </div>

      <div className={`flex items-center gap-1 ${statusColor}`}>
        <Clock size={12} />
        <span>{statusText}</span>
      </div>

      <div className="flex-1" />

      {workflowId && (
        <span className="text-gray-600">ID: {workflowId.slice(0, 8)}</span>
      )}
    </div>
  );
}
