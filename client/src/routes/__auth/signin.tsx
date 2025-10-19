import { useAppForm } from "@/components/form";
import { GoogleIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { authClient } from "@/utils/auth";
import { useGoogleLogin } from "@react-oauth/google";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "react-toastify";
import * as yup from "yup";

const signinSchema = yup.object().shape({
    email: yup.string().required("Please provide your email.").email("Please provide a valid email."),
    password: yup
        .string()
        .required("Please provide your password.")
        .min(6, "Password must be at least 6 characters.")
        .max(40, "Password must not exceed 40 characters."),
});

export const Route = createFileRoute("/__auth/signin")({
    component: SignInPage,
});

function SignInPage() {
    const navigate = useNavigate();

    const oAuthSigninLoading = useAuthState((state) => state.oAuthSigninLoading);
    const oAuthSignin = useAuthState((state) => state.oAuthSignin);

    const googleSignin = useGoogleLogin({
        onSuccess: (response) => oAuthSignin({ accessToken: response.access_token }, navigate),
        onError: () => toast.error("Google signin failed"),
    });

    const form = useAppForm({
        defaultValues: { email: "", password: "" },
        validators: {
            onChangeAsyncDebounceMs: 500,
            onChangeAsync: signinSchema,
        },
        onSubmit: async ({ value }) => {
            await authClient.signIn.email(value, {
                onSuccess: () => {
                    navigate({ to: "/rooms" });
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
                <div className="w-full max-w-xs grid gap-6">
                    <div className="text-center grid gap-2">
                        <h2>Welcome back</h2>
                        <p>Please enter your details to sign in</p>
                    </div>
                    <form
                        className="grid gap-4"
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
                        <Button variant="outline" loading={oAuthSigninLoading} onClick={() => googleSignin()}>
                            <GoogleIcon />
                            Continue with Google
                        </Button>
                    </form>
                </div>
            </div>
            <p className="text-center">
                Don&apos;t have an account? <Link to="/signup">Sign up</Link>
            </p>
        </>
    );
}
