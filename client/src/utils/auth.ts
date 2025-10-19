import { createAuthClient } from "better-auth/react";

export type User = {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    image?: string | null | undefined;
    createdAt: Date;
    updatedAt: Date;
};

export const authClient = createAuthClient({
    baseURL: `${import.meta.env.VITE_APP_SERVER}/api/auth`,
});
