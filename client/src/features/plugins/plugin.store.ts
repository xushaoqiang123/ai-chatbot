import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { builtInPlugins, defaultEnabledPluginIds } from './plugin.catalog';
import { useAuditStore } from '../audit/audit.store';

interface PluginState {
  enabledPluginIds: string[];
  isPluginEnabled: (pluginId: string) => boolean;
  setPluginEnabled: (pluginId: string, enabled: boolean) => void;
  enableAllBuiltIns: () => void;
  disableAllBuiltIns: () => void;
}

export const usePluginStore = create<PluginState>()(
  persist(
    (set, get) => ({
      enabledPluginIds: defaultEnabledPluginIds,
      isPluginEnabled: (pluginId) => get().enabledPluginIds.includes(pluginId),
      setPluginEnabled: (pluginId, enabled) => {
        const plugin = builtInPlugins.find((item) => item.id === pluginId);
        useAuditStore.getState().record({
          action: enabled ? 'plugin.enable' : 'plugin.disable',
          resourceType: 'plugin',
          resourceId: pluginId,
          resourceName: plugin?.name ?? pluginId,
          result: 'success',
        });
        set((state) => ({
          enabledPluginIds: enabled
            ? Array.from(new Set([...state.enabledPluginIds, pluginId]))
            : state.enabledPluginIds.filter((id) => id !== pluginId),
        }));
      },
      enableAllBuiltIns: () => {
        useAuditStore.getState().record({
          action: 'plugin.enable_all',
          resourceType: 'plugin',
          resourceName: '全部内置插件',
          result: 'success',
        });
        set({ enabledPluginIds: defaultEnabledPluginIds });
      },
      disableAllBuiltIns: () => {
        useAuditStore.getState().record({
          action: 'plugin.disable_all',
          resourceType: 'plugin',
          resourceName: '全部内置插件',
          result: 'success',
        });
        set({ enabledPluginIds: [] });
      },
    }),
    {
      name: 'ai-chatbot-plugins',
      onRehydrateStorage: () => (state) => {
        if (!state) {
          return;
        }

        const knownIds = new Set(builtInPlugins.map((plugin) => plugin.id));
        state.enabledPluginIds = state.enabledPluginIds.filter((pluginId) => knownIds.has(pluginId));
      },
    },
  ),
);
