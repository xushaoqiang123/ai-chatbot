import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AgentState {
  isCollaborationEnabled: boolean;
  setCollaborationEnabled: (isCollaborationEnabled: boolean) => void;
}

export const useAgentStore = create<AgentState>()(
  persist(
    (set) => ({
      isCollaborationEnabled: false,
      setCollaborationEnabled: (isCollaborationEnabled) => set({ isCollaborationEnabled }),
    }),
    {
      name: 'ai-chatbot-agent-collaboration',
    },
  ),
);
