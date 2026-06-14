import { create } from 'zustand';

const useLoadingStore = create((set) => ({
  activeRequests: 0,
  isLoading: false,
  startRequest: () =>
    set((state) => {
      const nextRequests = state.activeRequests + 1;
      return { activeRequests: nextRequests, isLoading: nextRequests > 0 };
    }),
  endRequest: () =>
    set((state) => {
      const nextRequests = Math.max(0, state.activeRequests - 1);
      return { activeRequests: nextRequests, isLoading: nextRequests > 0 };
    }),
}));

export default useLoadingStore;
