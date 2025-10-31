import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "react-toastify";
import * as yup from "yup";
import { useAppForm } from "@/components/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { authClient } from "@/utils/auth";

const signupSchema = yup.object().shape({
    name: yup.string().required("Please provide your name"),
    email: yup.string().required("Please provide your email").email("Please provide a valid email address."),
    password: yup
        .string()
        .required("Please provide your password")
        .min(8, "Password must be at least 8 characters")
        .max(40, "Password must not exceed 40 characters"),
});

export const Route = createFileRoute("/__auth/signup")({
    component: SignUpPage,
});

function SignUpPage() {
    const navigate = useNavigate();

    const form = useAppForm({
        defaultValues: { name: "", email: "", password: "" },
        validators: {
            onChangeAsyncDebounceMs: 500,
            onChangeAsync: signupSchema,
        },
        onSubmit: async ({ value }) => {
            await authClient.signUp.email(
                {
                    ...value,
                    phone: "",
                    address: "",
                    callbackURL: `${import.meta.env.VITE_APP_CLIENT}/rooms`,
                },
                {
                    onSuccess: () => {
                        toast.success("Verification link sent to your email!");
                        navigate({ to: "/verify-email", search: { user: value.email, type: "signup" } });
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
                        <h2>Create an account</h2>
                        <p>Please enter your details to get started</p>
                    </div>
                    <form
                        className="grid gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            form.handleSubmit();
                        }}
                    >
                        <form.AppField name="name" children={(field) => <field.FormInput label="Name" />} />
                        <form.AppField name="email" children={(field) => <field.FormInput type="email" label="Email" />} />
                        <form.AppField name="password" children={(field) => <field.FormInput type="password" label="Password" />} />
                        <div className="my-2 flex items-center gap-2">
                            <Checkbox id="terms" />
                            <Label htmlFor="terms">Accept terms and conditions</Label>
                        </div>
                        <form.AppForm>
                            <form.FormSubmit label="Sign up" />
                        </form.AppForm>
                    </form>
                </div>
            </div>
            <p className="text-center">
                Already have an account? <Link to="/signin">Sign in</Link>
            </p>
        </>
    );
}
