export type PromptTemplateCategory = 'summary' | 'translation' | 'writing' | 'coding' | 'custom';

export interface PromptTemplate {
  id: string;
  title: string;
  description?: string;
  content: string;
  category: PromptTemplateCategory;
  createdAt: string;
  isBuiltIn?: boolean;
}
