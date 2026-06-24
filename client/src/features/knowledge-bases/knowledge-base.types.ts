export interface KnowledgeDocument {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  content: string;
  characterCount: number;
  createdAt: string;
}

export interface KnowledgeBase {
  id: string;
  userId: string;
  name: string;
  description?: string;
  documents: KnowledgeDocument[];
  createdAt: string;
  updatedAt: string;
}
