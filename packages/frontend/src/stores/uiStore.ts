import { create } from 'zustand';

interface UIStore {
  selectedNodeId: string | null;
  configPanelOpen: boolean;
  sidebarTab: 'palette' | 'workflows' | 'history';

  selectNode: (nodeId: string | null) => void;
  openConfigPanel: () => void;
  closeConfigPanel: () => void;
  setSidebarTab: (tab: 'palette' | 'workflows' | 'history') => void;
}

export const useUIStore = create<UIStore>((set) => ({
  selectedNodeId: null,
  configPanelOpen: false,
  sidebarTab: 'palette',

  selectNode: (nodeId) =>
    set({ selectedNodeId: nodeId, configPanelOpen: nodeId !== null }),

  openConfigPanel: () => set({ configPanelOpen: true }),
  closeConfigPanel: () => set({ configPanelOpen: false, selectedNodeId: null }),
  setSidebarTab: (tab) => set({ sidebarTab: tab }),
}));
