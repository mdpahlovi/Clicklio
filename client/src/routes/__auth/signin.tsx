import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { useTransition } from "react";
import { toast } from "react-toastify";
import * as yup from "yup";
import { useAppForm } from "@/components/form";
import { GoogleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { authClient } from "@/utils/auth";

const signinSchema = yup.object().shape({
    email: yup.string().required("Please provide your email.").email("Please provide a valid email."),
    password: yup
        .string()
        .required("Please provide your password.")
        .min(8, "Password must be at least 8 characters.")
        .max(40, "Password must not exceed 40 characters."),
});

export const Route = createFileRoute("/__auth/signin")({
    component: SignInPage,
});

function SignInPage() {
    const router = useRouter();
    const [loading, startTransition] = useTransition();

    const form = useAppForm({
        defaultValues: { email: "", password: "" },
        validators: {
            onChangeAsyncDebounceMs: 500,
            onChangeAsync: signinSchema,
        },
        onSubmit: async ({ value }) => {
            await authClient.signIn.email(value, {
                onSuccess: () => {
                    router.invalidate();
                    router.navigate({ to: "/rooms" });
                },
                onError: ({ error }) => {
                    toast.error(error.message);
                },
            });
        },
    });

    return (
        <>
            <div className="flex-1 flex items-center justify-center">
                <div className="w-full max-w-xs grid gap-4">
                    <div className="text-center grid gap-2">
                        <h2>Welcome back</h2>
                        <p>Please enter your details to sign in</p>
                    </div>
                    <form
                        className="mt-2 grid gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            form.handleSubmit();
                        }}
                    >
                        <form.AppField name="email" children={(field) => <field.FormInput type="email" label="Email" />} />
                        <form.AppField name="password" children={(field) => <field.FormInput type="password" label="Password" />} />
                        <Link to="/forgot-password" className="my-2 ml-auto">
                            Forgot Password?
                        </Link>
                        <form.AppForm>
                            <form.FormSubmit label="Sign in" />
                        </form.AppForm>
                    </form>
                    <Button
                        variant="outline"
                        loading={loading}
                        onClick={() => {
                            startTransition(async () => {
                                await authClient.signIn.social(
                                    {
                                        provider: "google",
                                        callbackURL: import.meta.env.VITE_APP_CLIENT + "/signin",
                                    },
                                    {
                                        onSuccess: () => {
                                            router.invalidate();
                                            router.navigate({ to: "/rooms" });
                                        },
                                        onError: ({ error }) => {
                                            toast.error(error.message);
                                        },
                                    }
                                );
                            });
                        }}
                    >
                        <GoogleIcon />
                        Continue with Google
                    </Button>
                </div>
            </div>
            <p className="text-center">
                Don&apos;t have an account? <Link to="/signup">Sign up</Link>
            </p>
        </>
    );
}
