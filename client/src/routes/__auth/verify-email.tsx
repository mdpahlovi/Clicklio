import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useTransition } from "react";
import { toast } from "react-toastify";
import * as yup from "yup";
import { authClient } from "@/utils/auth";
import { Button } from "@/components/ui/button";

const searchSchema = yup.object().shape({
    user: yup.string().email().required(),
    type: yup.string().required().oneOf(["signup", "reset"]),
});

type Search = yup.InferType<typeof searchSchema>;

export const Route = createFileRoute("/__auth/verify-email")({
    beforeLoad: ({ search }) => {
        if (!searchSchema.isValidSync(search)) {
            throw redirect({ to: "/signin" });
        } else {
            return search;
        }
    },
    validateSearch: (search: Search) => search,
    component: VerifyEmailPage,
});

function VerifyEmailPage() {
    const navigate = useNavigate();
    const { user, type } = Route.useSearch();
    const [loading, startTransition] = useTransition();
    const [resendDisabled, setResendDisabled] = useState(false);
    const [countdown, setCountdown] = useState(0);

    useEffect(() => {
        if (countdown > 0) {
            const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
            return () => clearTimeout(timer);
        } else {
            setResendDisabled(false);
        }
    }, [countdown]);

    const handleResendEmail = () => {
        startTransition(async () => {
            try {
                if (type === "reset") {
                    await authClient.forgetPassword({
                        email: user,
                        redirectTo: `${import.meta.env.VITE_APP_CLIENT}/reset-password`,
                    });
                } else {
                    await authClient.sendVerificationEmail({
                        email: user,
                        callbackURL: `${import.meta.env.VITE_APP_CLIENT}/rooms`,
                    });
                }
                toast.success("Verification email sent successfully!");
                setResendDisabled(true);
                setCountdown(60);
            } catch (error) {
                toast.error("Failed to resend email. Please try again.");
            }
        });
    };

    return (
        <>
            <div className="flex-1 flex items-center justify-center">
                <div className="w-full max-w-xs grid gap-6">
                    <div className="text-center grid gap-2">
                        <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                            <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                                />
                            </svg>
                        </div>
                        <h2>Check your email</h2>
                        <p>We&apos;ve sent a {type === "reset" ? "password reset" : "verification"} link to</p>
                        {user && <p className="font-medium text-foreground">{user}</p>}
                    </div>

                    <div className="grid gap-4">
                        <p className="text-center mb-2">Didn&apos;t receive the email? Check your spam folder or</p>
                        <Button variant="outline" onClick={handleResendEmail} disabled={resendDisabled || loading} loading={loading}>
                            {resendDisabled && countdown > 0 ? `Resend in ${countdown}s` : "Resend Email"}
                        </Button>
                        <Button variant="ghost" onClick={() => navigate({ to: "/signin" })}>
                            Back to Sign In
                        </Button>
                    </div>
                </div>
            </div>
            <p className="text-center">
                <span className="font-semibold">Tip:</span> The link in the email will expire in 24 hours.
                <br />
                Make sure to {type === "reset" ? "reset your password" : "verify your account"} before then.
            </p>
        </>
    );
}
