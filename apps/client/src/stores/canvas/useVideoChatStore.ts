import { create } from "zustand";

type VideoChatStore = {
    initialized: boolean;
    loading: boolean;
    localStream: boolean;
    remoteStream: number;
    setInitialized: (initialized: boolean) => void;
    setLoading: (loading: boolean) => void;
    setLocalStream: (localStream: boolean) => void;
    setRemoteStream: (remoteStream: number) => void;
};

export const useVideoChatStore = create<VideoChatStore>((set) => ({
    initialized: false,
    loading: false,
    localStream: false,
    remoteStream: 0,
    setInitialized: (initialized) => set({ initialized }),
    setLoading: (loading) => set({ loading }),
    setLocalStream: (localStream) => set({ localStream }),
    setRemoteStream: (remoteStream) => set({ remoteStream }),
}));
