import { redirect } from "@tanstack/react-router";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
    plugins: [
        inferAdditionalFields({
            user: {
                phone: {
                    type: "string",
                },
                address: {
                    type: "string",
                },
            },
        }),
    ],
    baseURL: import.meta.env.VITE_APP_SERVER,
});

export const validateSession = async () => {
    const { data } = await authClient.getSession();

    if (!data?.user) {
        throw redirect({ to: "/signin" });
    } else if (!data.user.emailVerified) {
        throw redirect({ to: "/verify-email", search: { user: data.user.email, type: "signup" } });
    } else {
        return { user: data.user, session: data.session };
    }
};

export type Session = typeof authClient.$Infer.Session;
