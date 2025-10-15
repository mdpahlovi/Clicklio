import { Link, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/__auth/forgot-password")({
    component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
    return (
        <>
            <div className="flex-1 flex items-center justify-center">
                <div className="w-full max-w-xs grid gap-6">
                    <div className="text-center grid gap-2">
                        <h2>Forgot Password</h2>
                        <p>Please enter your email to reset password</p>
                    </div>
                </div>
            </div>
            <p className="text-center">
                Remember your password? <Link to="/signin">Sign in</Link>
            </p>
        </>
    );
}
