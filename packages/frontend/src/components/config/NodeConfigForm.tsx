import { useWorkflowStore } from '../../stores/workflowStore';
import { getNodeDefinition } from '../../nodes/definitions';

interface Props {
  nodeId: string;
}

export function NodeConfigForm({ nodeId }: Props) {
  const node = useWorkflowStore((s) => s.getNodeById(nodeId));
  const updateNodeConfig = useWorkflowStore((s) => s.updateNodeConfig);

  if (!node) return null;

  const def = getNodeDefinition(node.type || '');
  if (!def) return <p className="text-gray-400">Unknown node type: {node.type}</p>;

  const config = node.data.config || {};
  const properties = def.configSchema.properties || {};

  const handleChange = (key: string, value: unknown) => {
    updateNodeConfig(nodeId, { [key]: value });
  };

  const renderField = (key: string, schema: Record<string, unknown>) => {
    const type = schema.type as string;
    const value = config[key] ?? schema.default ?? '';
    const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());

    if (schema.enum && type === 'string') {
      return (
        <div key={key} className="mb-3">
          <label className="block text-xs text-gray-400 mb-1">{label}</label>
          <select
            value={value as string}
            onChange={(e) => handleChange(key, e.target.value)}
            className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-gray-200"
          >
            {(schema.enum as string[]).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      );
    }

    if (type === 'string') {
      return (
        <div key={key} className="mb-3">
          <label className="block text-xs text-gray-400 mb-1">{label}</label>
          {key === 'template' || key === 'userPromptTemplate' || key === 'systemPrompt' || key === 'body' ? (
            <textarea
              value={value as string}
              onChange={(e) => handleChange(key, e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-gray-200
                         font-mono min-h-[80px] resize-y"
              placeholder={schema.default as string || ''}
            />
          ) : (
            <input
              type="text"
              value={value as string}
              onChange={(e) => handleChange(key, e.target.value)}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-gray-200"
              placeholder={schema.default as string || ''}
            />
          )}
        </div>
      );
    }

    if (type === 'number') {
      return (
        <div key={key} className="mb-3">
          <label className="block text-xs text-gray-400 mb-1">{label}</label>
          <input
            type="number"
            value={value as number}
            onChange={(e) => handleChange(key, parseFloat(e.target.value) || 0)}
            className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-gray-200"
          />
        </div>
      );
    }

    if (type === 'object') {
      return (
        <div key={key} className="mb-3">
          <label className="block text-xs text-gray-400 mb-1">{label}</label>
          <textarea
            value={JSON.stringify(value, null, 2)}
            onChange={(e) => {
              try {
                handleChange(key, JSON.parse(e.target.value));
              } catch {}
            }}
            className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-gray-200
                       font-mono min-h-[60px] resize-y"
          />
        </div>
      );
    }

    return null;
  };

  return (
    <div className="p-4">
      {/* Node name */}
      <div className="mb-4">
        <label className="block text-xs text-gray-400 mb-1">节点名称</label>
        <input
          type="text"
          value={node.data.label || ''}
          onChange={(e) =>
            useWorkflowStore.setState({
              nodes: useWorkflowStore.getState().nodes.map((n) =>
                n.id === nodeId ? { ...n, data: { ...n.data, label: e.target.value } } : n,
              ),
              isDirty: true,
            })
          }
          className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1.5 text-sm text-gray-200"
        />
      </div>

      {/* Config fields */}
      <div className="border-t border-gray-700 pt-3">
        <h4 className="text-xs text-gray-500 uppercase tracking-wide mb-3">
          节点配置
        </h4>
        {Object.entries(properties).map(([key, schema]) =>
          renderField(key, schema as Record<string, unknown>),
        )}
      </div>

      {/* Toggle enabled */}
      <div className="border-t border-gray-700 pt-3 mt-3">
        <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={node.data.enabled !== false}
            onChange={(e) =>
              useWorkflowStore.setState({
                nodes: useWorkflowStore.getState().nodes.map((n) =>
                  n.id === nodeId ? { ...n, data: { ...n.data, enabled: e.target.checked } } : n,
                ),
                isDirty: true,
              })
            }
            className="rounded bg-gray-700 border-gray-600"
          />
          启用节点
        </label>
      </div>
    </div>
  );
}
