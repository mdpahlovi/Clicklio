import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";
import { ToastContainer } from "react-toastify";

import appCss from "../styles.css?url";
import { authClient } from "@/utils/auth";

export const Route = createRootRoute({
    beforeLoad: async () => {
        const { data } = await authClient.getSession();

        if (!data?.user) {
            return { user: null, session: null };
        } else {
            return { user: data.user, session: data };
        }
    },
    head: () => ({
        meta: [
            {
                charSet: "utf-8",
            },
            {
                name: "viewport",
                content: "width=device-width, initial-scale=1",
            },
            {
                title: "Clicklio | Whiteboard",
                description: "Clicklio: a virtual collaborative whiteboard tool for real-time teamwork and creativity.",
            },
        ],
        links: [
            {
                rel: "stylesheet",
                href: appCss,
            },
        ],
    }),

    shellComponent: RootDocument,
});

function RootDocument({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <head>
                <HeadContent />
            </head>
            <body>
                {children}
                <ToastContainer />
                <Scripts />
            </body>
        </html>
    );
}
