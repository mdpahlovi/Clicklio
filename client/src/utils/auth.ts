import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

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

export type Session = typeof authClient.$Infer.Session;
