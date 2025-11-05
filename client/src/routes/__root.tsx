import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";
import { ToastContainer } from "react-toastify";

import appCss from "../styles.css?url";
import { seo } from "@/utils/seo";

export const Route = createRootRoute({
    head: () => ({
        meta: [
            {
                charSet: "utf-8",
            },
            {
                name: "viewport",
                content: "width=device-width, initial-scale=1.0, user-scalable=no",
            },
            ...seo({
                title: "Clicklio | Whiteboard",
                description: "Clicklio: A virtual whiteboard for teams to brainstorm, plan, and collaborate in real time.",
            }),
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
                <script async src="https://www.googletagmanager.com/gtag/js?id=G-5XSEHVZ65J"></script>
                <script
                    dangerouslySetInnerHTML={{
                        __html: `
                            window.dataLayer = window.dataLayer || [];
                            function gtag(){dataLayer.push(arguments);}
                            gtag('js', new Date());
                            gtag('config', 'G-5XSEHVZ65J');
                        `,
                    }}
                />
            </head>
            <body>
                {children}
                <ToastContainer />
                <Scripts />
            </body>
        </html>
    );
}
