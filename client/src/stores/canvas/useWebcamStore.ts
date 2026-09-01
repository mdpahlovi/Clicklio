import { create } from "zustand";

type WebcamStore = {
    loading: boolean;
    localStream: boolean;
    setLoading: (loading: boolean) => void;
    setLocalStream: (localStream: boolean) => void;
};

export const useWebcamStore = create<WebcamStore>((set) => ({
    loading: false,
    localStream: false,
    setLoading: (loading) => set({ loading }),
    setLocalStream: (localStream) => set({ localStream }),
}));
