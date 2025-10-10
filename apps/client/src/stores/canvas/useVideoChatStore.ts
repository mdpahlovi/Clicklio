import { create } from "zustand";

type VideoChatStore = {
    initialized: boolean;
    loading: boolean;
    clientStream: boolean;
    remoteStream: number;
    setInitialized: (initialized: boolean) => void;
    setLoading: (loading: boolean) => void;
    setClientStream: (clientStream: boolean) => void;
    setRemoteStream: (remoteStream: number) => void;
};

export const useVideoChatStore = create<VideoChatStore>((set) => ({
    initialized: false,
    loading: false,
    clientStream: false,
    remoteStream: 0,
    setInitialized: (initialized) => set({ initialized }),
    setLoading: (loading) => set({ loading }),
    setClientStream: (clientStream) => set({ clientStream }),
    setRemoteStream: (remoteStream) => set({ remoteStream }),
}));
