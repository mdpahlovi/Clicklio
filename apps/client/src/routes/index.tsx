import Loader from "@/components/ui/loader";
import DashboardLayout from "@/layout/dashboard";
import ProtectedRoute from "@/routes/protected-route";
import { Suspense, lazy } from "react";
import { createBrowserRouter } from "react-router-dom";

import SigninPage from "@/pages/auth/signin";
import SignupPage from "@/pages/auth/signup";
import VerifyPage from "@/pages/auth/verify";
import RoomsPage from "@/pages/rooms";
import SettingPage from "@/pages/setting";

const HomePage = lazy(() => import("@/pages/home"));
const RoomPage = lazy(() => import("@/pages/room"));

const router = createBrowserRouter([
    {
        path: "/",
        element: (
            <Suspense fallback={<Loader />}>
                <HomePage />
            </Suspense>
        ),
    },
    { path: "/signin", element: <SigninPage /> },
    { path: "/signup", element: <SignupPage /> },
    { path: "/verify/:token", element: <VerifyPage /> },
    {
        path: "/",
        element: (
            <ProtectedRoute>
                <DashboardLayout />
            </ProtectedRoute>
        ),
        children: [
            { path: "/rooms", element: <RoomsPage /> },
            { path: "/setting", element: <SettingPage /> },
        ],
    },
    {
        path: "/room/:id",
        element: (
            <ProtectedRoute>
                <Suspense fallback={<Loader />}>
                    <RoomPage />
                </Suspense>
            </ProtectedRoute>
        ),
    },
]);

export default router;
