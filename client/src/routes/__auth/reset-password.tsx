import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "react-toastify";
import * as z from "zod";
import { authClient } from "@/utils/auth";
import { useAppForm } from "@/components/form";

const searchSchema = z.object({
    token: z.string().min(1),
});

const resetPasswordSchema = z
    .object({
        password: z.string().min(8, "Password must be at least 8 characters").max(40, "Password must not exceed 40 characters"),
        confirmPassword: z.string().min(1, "Please provide your confirm password"),
    })
    .refine((data) => data.password === data.confirmPassword, {
        message: "Passwords do not match",
        path: ["confirmPassword"],
    });

export const Route = createFileRoute("/__auth/reset-password")({
    validateSearch: searchSchema,
    component: ResetPasswordPage,
});

function ResetPasswordPage() {
    const navigate = useNavigate();
    const { token } = Route.useSearch();

    const form = useAppForm({
        defaultValues: { password: "", confirmPassword: "" },
        validators: {
            onChange: resetPasswordSchema,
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
