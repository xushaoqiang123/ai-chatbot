export type ModelCapability = 'chat' | 'reasoning' | 'fast' | 'pro' | 'legacy' | 'custom';

export interface DeepSeekModelOption {
  id: string;
  label: string;
  description: string;
  capabilities: ModelCapability[];
  isBuiltIn?: boolean;
  deprecatedAt?: string;
}
