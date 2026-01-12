import { createRouter } from "@tanstack/react-router";

// Import the generated route tree
import { routeTree } from "./routeTree.gen";
import { ErrorComp } from "./components/ui/error-comp";
import { NotFoundComp } from "./components/ui/not-found-comp";
import { PendingComp } from "./components/ui/pending-comp";

// Create a new router instance
export const getRouter = () => {
    const router = createRouter({
        routeTree,
        context: {},
        scrollRestoration: true,
        defaultPreloadStaleTime: 0,
        defaultPendingComponent: PendingComp,
        defaultErrorComponent: ErrorComp,
        defaultNotFoundComponent: NotFoundComp,
    });

    return router;
};
