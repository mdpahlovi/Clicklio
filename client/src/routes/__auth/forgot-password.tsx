import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "react-toastify";
import * as yup from "yup";
import { authClient } from "@/utils/auth";
import { useAppForm } from "@/components/form";

const forgotPasswordSchema = yup.object().shape({
    email: yup.string().required("Please provide your email.").email("Please provide a valid email."),
});

export const Route = createFileRoute("/__auth/forgot-password")({
    component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
    const navigate = useNavigate();

    const form = useAppForm({
        defaultValues: { email: "" },
        validators: {
            onChangeAsyncDebounceMs: 500,
            onChangeAsync: forgotPasswordSchema,
        },
        onSubmit: async ({ value }) => {
            await authClient.forgetPassword(
                {
                    email: value.email,
                    redirectTo: `${import.meta.env.VITE_APP_CLIENT}/reset-password`,
                },
                {
                    onSuccess: () => {
                        toast.success("Password reset link sent to your email!");
                        navigate({ to: "/verify-email", search: { user: value.email, type: "reset" } });
                    },
                    onError: ({ error }) => {
                        toast.error(error.message);
                    },
                }
            );
        },
    });

    return (
        <>
            <div className="flex-1 flex items-center justify-center">
                <div className="w-full max-w-xs grid gap-6">
                    <div className="text-center grid gap-2">
                        <h2>Forgot Password</h2>
                        <p>Please enter your email to reset password</p>
                    </div>
                    <form
                        className="grid gap-6"
                        onSubmit={(e) => {
                            e.preventDefault();
                            form.handleSubmit();
                        }}
                    >
                        <form.AppField name="email" children={(field) => <field.FormInput type="email" label="Email" />} />
                        <form.AppForm>
                            <form.FormSubmit label="Send Reset Link" />
                        </form.AppForm>
                    </form>
                </div>
            </div>
            <p className="text-center">
                Remember your password? <Link to="/signin">Sign in</Link>
            </p>
        </>
    );
}
