import { create } from 'zustand';

interface LoadingState {
  isRouteLoading: boolean;
  isActionLoading: boolean;
  message: string;
  startAction: (message?: string) => void;
  stopAction: () => void;
  startRoute: (message?: string) => void;
  stopRoute: () => void;
}

export const useLoadingStore = create<LoadingState>((set) => ({
  isRouteLoading: false,
  isActionLoading: false,
  message: 'Crafting your moment…',
  startAction: (message = 'Preparing your invitation…') =>
    set({ isActionLoading: true, message }),
  stopAction: () => set({ isActionLoading: false }),
  startRoute: (message = 'Opening InviteCraft…') =>
    set({ isRouteLoading: true, message }),
  stopRoute: () => set({ isRouteLoading: false }),
}));
