import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { buildSeedDatabase, DemoDatabaseState } from "../seed/seedData";
import { SessionRecord } from "../types";

export interface AuthSessionState {
  activeUserId: string | null;
  activeCompanyId: string | null;
  isSuperAdmin: boolean;
  superAdminEmail: string | null;
  tourCompletedCompanyIds: string[];
  sessions: SessionRecord[];
}

export interface DemoStore extends DemoDatabaseState {
  auth: AuthSessionState;
  _hasHydrated: boolean;
  setHasHydrated: (val: boolean) => void;
  setAuth: (patch: Partial<AuthSessionState>) => void;
  updateDb: (updater: (state: DemoDatabaseState) => Partial<DemoDatabaseState>) => void;
  resetDemoData: () => void;
}

const initialDb = buildSeedDatabase();

const initialAuth: AuthSessionState = {
  activeUserId: null,
  activeCompanyId: null,
  isSuperAdmin: false,
  superAdminEmail: null,
  tourCompletedCompanyIds: [],
  sessions: [],
};

const noopStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export const useDemoStore = create<DemoStore>()(
  persist(
    (set) => ({
      ...initialDb,
      auth: initialAuth,
      _hasHydrated: false,
      setHasHydrated: (val) => set({ _hasHydrated: val }),
      setAuth: (patch) =>
        set((state) => ({
          auth: { ...state.auth, ...patch },
        })),
      updateDb: (updater) =>
        set((state) => {
          const patch = updater(state);
          return { ...state, ...patch };
        }),
      resetDemoData: () =>
        set(() => ({
          ...buildSeedDatabase(),
          auth: initialAuth,
        })),
    }),
    {
      name: "westmere_demo_db_v1",
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? window.localStorage : noopStorage
      ),
      partialize: (state) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { _hasHydrated, setHasHydrated, setAuth, updateDb, resetDemoData, ...persisted } =
          state;
        return persisted;
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
