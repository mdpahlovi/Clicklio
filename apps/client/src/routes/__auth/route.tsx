import { GoogleOAuthProvider } from "@react-oauth/google";
import { Link, Outlet, createFileRoute } from "@tanstack/react-router";
import { Logo } from "@/components/ui/logo";

export const Route = createFileRoute("/__auth")({
    component: AuthLayout,
});

function AuthLayout() {
    return (
        <GoogleOAuthProvider clientId={import.meta.env.VITE_APP_GOOGLE_CLIENT_ID}>
            <div className="flex-1 bg-background grid lg:grid-cols-2">
                <div className="flex flex-col gap-6 p-6 md:p-10">
                    <Link to="/">
                        <Logo />
                    </Link>
                    <Outlet />
                </div>
                <div className="bg-muted relative hidden lg:block">
                    <img
                        src="/auth.webp"
                        alt="Image"
                        className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
                    />
                </div>
            </div>
        </GoogleOAuthProvider>
    );
}
