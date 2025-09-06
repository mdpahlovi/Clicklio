import axios, { type AxiosResponse, type ErrorResponse } from "@/utils/axios";
import { toast } from "react-hot-toast";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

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
    signinLoading: boolean;
    signupLoading: boolean;
    oAuthSigninLoading: boolean;
    signoutLoading: boolean;
    updateProfileLoading: boolean;
    signin: (credentials: Credentials) => Promise<void>;
    signup: (credentials: { name: string } & Credentials) => Promise<void>;
    oAuthSignin: (credentials: { accessToken: string }) => Promise<void>;
    signOut: () => Promise<void>;
    updateProfile: (user: Partial<User>) => Promise<void>;
};

export const useAuthState = create<AuthStateStore>()(
    persist(
        (set) => ({
            user: null,
            accessToken: null,
            refreshToken: null,
            signinLoading: false,
            signupLoading: false,
            oAuthSigninLoading: false,
            signoutLoading: false,
            updateProfileLoading: false,

            signin: async ({ email, password }) => {
                set({ signinLoading: true });
                try {
                    const response = (await axios.post("/auth/signin", { email, password })) as ApiResponse;
                    set({
                        user: response.data.user,
                        accessToken: response.data.accessToken,
                        refreshToken: response.data.refreshToken,
                    });
                    toast.success(response.message);
                } catch (error) {
                    toast.error((error as ErrorResponse)?.message);
                } finally {
                    set({ signinLoading: false });
                }
            },

            signup: async ({ name, email, password }) => {
                set({ signupLoading: true });
                try {
                    const response = (await axios.post("/auth/signup", { name, email, password })) as ApiResponse;
                    set({
                        user: response.data.user,
                        accessToken: response.data.accessToken,
                        refreshToken: response.data.refreshToken,
                    });
                    toast.success(response.message);
                } catch (error) {
                    toast.error((error as ErrorResponse)?.message);
                } finally {
                    set({ signupLoading: false });
                }
            },

            oAuthSignin: async ({ accessToken }) => {
                set({ oAuthSigninLoading: true });
                try {
                    const profile = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
                        headers: { Authorization: `Bearer ${accessToken}` },
                    });

                    const profileData = await profile.json();

                    const response = (await axios.post("/auth/oauth-signin", {
                        name: profileData.given_name,
                        email: profileData.email,
                        photo: profileData.picture,
                        provider: "GOOGLE",
                    })) as ApiResponse;
                    set({
                        user: response.data.user,
                        accessToken: response.data.accessToken,
                        refreshToken: response.data.refreshToken,
                    });
                    toast.success(response.message);
                } catch (error) {
                    toast.error((error as ErrorResponse)?.message);
                } finally {
                    set({ oAuthSigninLoading: false });
                }
            },

            signOut: async () => {
                set({ signoutLoading: true });
                try {
                    const response = await axios.post("/auth/signout");
                    set({ user: null, accessToken: null, refreshToken: null });

                    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                    // @ts-ignore
                    toast.success(response.message);
                } catch (error) {
                    toast.error((error as ErrorResponse)?.message);
                } finally {
                    set({ signoutLoading: false });
                }
            },

            updateProfile: async (user) => {
                set({ updateProfileLoading: true });
                try {
                    const response = await axios.post("/auth/update-profile", user);
                    set({ user: response.data });

                    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                    // @ts-ignore
                    toast.success(response.message);
                } catch (error) {
                    toast.error((error as ErrorResponse)?.message);
                } finally {
                    set({ updateProfileLoading: false });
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
        },
    ),
);
