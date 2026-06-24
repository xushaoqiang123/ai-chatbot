export type PluginCategory = 'chat' | 'knowledge' | 'productivity' | 'artifact';

export interface PluginManifest {
  id: string;
  name: string;
  description: string;
  category: PluginCategory;
  version: string;
  author: string;
  capabilities: string[];
  builtIn: boolean;
}
