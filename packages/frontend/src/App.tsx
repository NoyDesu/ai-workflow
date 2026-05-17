import { ReactFlowProvider } from '@xyflow/react';
import { Sidebar } from './components/layout/Sidebar';
import { MainArea } from './components/layout/MainArea';
import { Toolbar } from './components/layout/Toolbar';
import { StatusBar } from './components/layout/StatusBar';
import { ConfigPanel } from './components/config/ConfigPanel';

export default function App() {
  return (
    <ReactFlowProvider>
      <div className="h-full flex flex-col bg-gray-900">
        <Toolbar />
        <div className="flex-1 flex overflow-hidden">
          <Sidebar />
          <MainArea />
          <ConfigPanel />
        </div>
        <StatusBar />
      </div>
    </ReactFlowProvider>
  );
}
