import { toast } from "react-toastify";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { UseNavigateResult } from "@tanstack/react-router";
import type { AxiosResponse } from "@/utils/axios";
import axios from "@/utils/axios";

export type User = {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    photo: string | null;
    otherInfo: Record<string, string> | null;
    createdAt: Date;
};

export type Credentials = { email: string; password: string };
export type ApiResponse = AxiosResponse<{ user: User; accessToken: string; refreshToken: string }>;

type AuthStateStore = {
    user: User | null;
    accessToken: string | null;
    refreshToken: string | null;
    oAuthSigninLoading: boolean;
    signoutLoading: boolean;
    signin: (credentials: Credentials, navigate: UseNavigateResult<string>) => Promise<void>;
    signup: (credentials: { name: string } & Credentials) => Promise<void>;
    oAuthSignin: (credentials: { accessToken: string }, navigate: UseNavigateResult<string>) => Promise<void>;
    signOut: () => Promise<void>;
    updateProfile: (user: Partial<User>) => Promise<void>;
};

export const useAuthState = create<AuthStateStore>()(
    persist(
        (set) => ({
            user: null,
            accessToken: null,
            refreshToken: null,
            oAuthSigninLoading: false,
            signoutLoading: false,

            signin: async ({ email, password }, navigate) => {
                try {
                    const response: ApiResponse = await axios.post("/auth/signin", { email, password });
                    set({
                        user: response.data.user,
                        accessToken: response.data.accessToken,
                        refreshToken: response.data.refreshToken,
                    });
                    toast.success(response.message);
                    navigate({ to: "/rooms" });
                } catch (error: any) {
                    toast.error(error?.message || "Something went wrong");
                }
            },

            signup: async ({ name, email, password }) => {
                try {
                    const response: AxiosResponse<undefined> = await axios.post("/auth/signup", { name, email, password });
                    toast.success(response.message);
                } catch (error: any) {
                    toast.error(error?.message || "Something went wrong");
                }
            },

            oAuthSignin: async ({ accessToken }, navigate) => {
                set({ oAuthSigninLoading: true });
                try {
                    const profile = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
                        headers: { Authorization: `Bearer ${accessToken}` },
                    });

                    const profileData = await profile.json();

                    const response: ApiResponse = await axios.post("/auth/oauth-signin", {
                        name: profileData.name,
                        email: profileData.email,
                        photo: profileData.picture || null,
                        provider: "GOOGLE",
                    });
                    set({
                        user: response.data.user,
                        accessToken: response.data.accessToken,
                        refreshToken: response.data.refreshToken,
                    });
                    toast.success(response.message);
                    navigate({ to: "/rooms" });
                } catch (error: any) {
                    toast.error(error?.message || "Something went wrong");
                } finally {
                    set({ oAuthSigninLoading: false });
                }
            },

            signOut: async () => {
                set({ signoutLoading: true });
                try {
                    const response: AxiosResponse<undefined> = await axios.post("/auth/signout");
                    set({ user: null, accessToken: null, refreshToken: null });

                    toast.success(response.message);
                } catch (error: any) {
                    toast.error(error?.message || "Something went wrong");
                } finally {
                    set({ signoutLoading: false });
                }
            },

            updateProfile: async (user) => {
                try {
                    const response: AxiosResponse<User> = await axios.post("/auth/update-profile", user);
                    set({ user: response.data });

                    toast.success(response.message);
                } catch (error: any) {
                    toast.error(error?.message || "Something went wrong");
                }
            },
        }),
        {
            name: "clicklio-auth",
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                user: state.user,
                accessToken: state.accessToken,
                refreshToken: state.refreshToken,
            }),
        }
    )
);
