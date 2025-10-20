import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { toast } from "react-toastify";
import * as yup from "yup";
import { authClient } from "@/utils/auth";
import { useAppForm } from "@/components/form";

const searchSchema = yup.object().shape({
    token: yup.string().required(),
});

const resetPasswordSchema = yup.object().shape({
    password: yup
        .string()
        .required("Please provide your password.")
        .min(8, "Password must be at least 8 characters")
        .max(40, "Password must not exceed 40 characters"),
    confirmPassword: yup
        .string()
        .required("Please provide your confirm password.")
        .oneOf([yup.ref("password")], "Passwords do not match."),
});

type Search = yup.InferType<typeof searchSchema>;

export const Route = createFileRoute("/__auth/reset-password")({
    beforeLoad: ({ search }) => {
        if (!searchSchema.isValidSync(search)) {
            throw redirect({ to: "/signin" });
        } else {
            return search;
        }
    },
    validateSearch: (search: Search) => search,
    component: ResetPasswordPage,
});

function ResetPasswordPage() {
    const navigate = useNavigate();
    const { token } = Route.useSearch();

    const form = useAppForm({
        defaultValues: { password: "", confirmPassword: "" },
        validators: {
            onChangeAsyncDebounceMs: 500,
            onChangeAsync: resetPasswordSchema,
        },
        onSubmit: async ({ value }) => {
            await authClient.resetPassword(
                { token, newPassword: value.password },
                {
                    onSuccess: () => {
                        toast.success("Password reset successfully!");
                        navigate({ to: "/signin" });
                    },
                    onError: ({ error }) => {
                        toast.error(error.message);
                    },
                }
            );
        },
    });

    return (
        <div className="flex-1 flex items-center justify-center">
            <div className="w-full max-w-xs grid gap-6">
                <div className="text-center grid gap-2">
                    <h2>Reset Password</h2>
                    <p>Please enter your password to reset password</p>
                </div>
                <form
                    className="grid gap-6"
                    onSubmit={(e) => {
                        e.preventDefault();
                        form.handleSubmit();
                    }}
                >
                    <form.AppField name="password" children={(field) => <field.FormInput type="password" label="Password" />} />
                    <form.AppField
                        name="confirmPassword"
                        children={(field) => <field.FormInput type="password" label="Confirm Password" />}
                    />
                    <form.AppForm>
                        <form.FormSubmit label="Reset Password" />
                    </form.AppForm>
                </form>
            </div>
        </div>
    );
}
