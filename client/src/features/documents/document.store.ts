import { create } from 'zustand';
import { uploadDocument } from './document.service';
import type { UploadedDocument } from './document.types';

interface DocumentState {
  activeDocument?: UploadedDocument;
  isUploading: boolean;
  uploadError?: string;
  upload: (file: File) => Promise<void>;
  clearDocument: () => void;
}

export const useDocumentStore = create<DocumentState>((set) => ({
  activeDocument: undefined,
  isUploading: false,
  uploadError: undefined,
  upload: async (file) => {
    set({ isUploading: true, uploadError: undefined });

    try {
      const activeDocument = await uploadDocument(file);
      set({ activeDocument });
    } catch (error) {
      set({
        uploadError: error instanceof Error ? error.message : '文件上传失败，请稍后重试。',
      });
    } finally {
      set({ isUploading: false });
    }
  },
  clearDocument: () => set({ activeDocument: undefined, uploadError: undefined }),
}));
