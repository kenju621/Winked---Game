// /store/useSession.ts
import { create } from 'zustand';

interface LocalState {
  sessionId: string | null;
  sessionCode: string | null;
  meId: string | null;
  name: string;
  isKiller: boolean;
  isAlive: boolean;
  set: (p: Partial<LocalState>) => void;
  clear: () => void;
}

export const useSession = create<LocalState>((set) => ({
  sessionId: null,
  sessionCode: null,
  meId: null,
  name: '',
  isKiller: false,
  isAlive: true,
  set: (p) => set(p),
  clear: () => set({ sessionId: null, sessionCode: null, meId: null, name: '', isKiller: false, isAlive: true }),
}));
