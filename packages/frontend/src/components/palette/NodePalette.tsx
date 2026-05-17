import { type DragEvent } from 'react';
import { nodeDefinitions, nodeCategoryColors } from '../../nodes/definitions';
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

const categoryLabels: Record<string, string> = {
  source: '数据源',
  ai: 'AI 处理',
  transform: '数据处理',
  output: '输出终端',
};

export function NodePalette() {
  const onDragStart = (event: DragEvent, nodeType: string) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const categories = new Map<string, typeof nodeDefinitions>();
  for (const def of nodeDefinitions) {
    const list = categories.get(def.category) || [];
    list.push(def);
    categories.set(def.category, list);
  }

  return (
    <div className="p-3 space-y-4">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">
        节点面板
      </h3>
      {Array.from(categories.entries()).map(([category, nodes]) => (
        <div key={category}>
          <h4 className="text-xs text-gray-500 mb-2">
            {categoryLabels[category] || category}
          </h4>
          <div className="space-y-1">
            {nodes.map((def) => {
              const Icon = iconMap[def.icon] || Globe;
              return (
                <div
                  key={def.type}
                  className="flex items-center gap-2 px-3 py-2 rounded-md cursor-grab
                             bg-gray-800 border border-gray-700 hover:border-gray-500
                             hover:bg-gray-700 transition-colors active:cursor-grabbing"
                  draggable
                  onDragStart={(e) => onDragStart(e, def.type)}
                >
                  <div
                    className={`w-7 h-7 rounded flex items-center justify-center ${nodeCategoryColors[def.category] || 'bg-gray-600'}`}
                  >
                    <Icon size={14} className="text-white" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-200">{def.displayName}</div>
                    <div className="text-xs text-gray-500">{def.description}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
