import { useUIStore } from '../../stores/uiStore';
import { NodePalette } from '../palette/NodePalette';
import { WorkflowList } from '../runs/WorkflowList';
import { RunHistory } from '../runs/RunHistory';
import { Puzzle, FolderOpen, History } from 'lucide-react';

const tabs = [
  { id: 'palette' as const, icon: Puzzle, label: '节点' },
  { id: 'workflows' as const, icon: FolderOpen, label: '工作流' },
  { id: 'history' as const, icon: History, label: '历史' },
];

export function Sidebar() {
  const sidebarTab = useUIStore((s) => s.sidebarTab);
  const setSidebarTab = useUIStore((s) => s.setSidebarTab);

  return (
    <div className="w-64 bg-gray-900 border-r border-gray-700 flex flex-col flex-shrink-0">
      {/* Tab bar */}
      <div className="flex border-b border-gray-700">
        {tabs.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => setSidebarTab(id)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors
              ${sidebarTab === id
                ? 'text-blue-400 border-b-2 border-blue-400 bg-blue-400/5'
                : 'text-gray-500 hover:text-gray-300'
              }`}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        {sidebarTab === 'palette' && <NodePalette />}
        {sidebarTab === 'workflows' && <WorkflowList />}
        {sidebarTab === 'history' && <RunHistory />}
      </div>
    </div>
  );
}
