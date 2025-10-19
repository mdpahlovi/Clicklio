import { createRouter } from "@tanstack/react-router";

// Import the generated route tree
import { routeTree } from "./routeTree.gen";
import { NotFoundComp } from "./components/ui/not-found-comp";
import { ErrorComp } from "./components/ui/error-comp";

// Create a new router instance
export const getRouter = async () => {
    return createRouter({
        routeTree,
        scrollRestoration: true,
        defaultPreloadStaleTime: 0,
        defaultNotFoundComponent: NotFoundComp,
        defaultErrorComponent: ErrorComp,
    });
};
