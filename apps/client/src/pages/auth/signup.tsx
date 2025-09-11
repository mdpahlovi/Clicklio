import { useAppForm } from "@/components/form";
import AuthLayout from "@/layout/auth";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { Link, Stack, Typography } from "@mui/joy";
import { Link as RLink } from "react-router-dom";
import * as yup from "yup";

const signupSchema = yup.object().shape({
    name: yup.string().required("Please provide your name"),
    email: yup.string().required("Please provide your email").email("Please provide a valid email address."),
    password: yup
        .string()
        .required("Please provide your password")
        .min(6, "Password must be at least 6 characters")
        .max(40, "Password must not exceed 40 characters"),
});

export default function SignupPage() {
    const { signup } = useAuthState();

    const form = useAppForm({
        defaultValues: { name: "", email: "", password: "" },
        validators: {
            onChangeAsync: signupSchema,
        },
        onSubmit: ({ value }) => signup(value),
    });

    return (
        <AuthLayout>
            <Stack sx={{ mb: 1.75, gap: 0.5 }}>
                <Typography component="h1" level="h3">
                    Sign up
                </Typography>
                <Typography level="body-sm">
                    Already have an account?{" "}
                    <Link component={RLink} to="/signin" level="title-sm">
                        Sign in
                    </Link>
                </Typography>
            </Stack>
            <form
                style={{ display: "grid", gap: 12 }}
                onSubmit={(e) => {
                    e.preventDefault();
                    form.handleSubmit();
                }}
            >
                <form.AppField name="name" children={(field) => <field.FormInput label="Name" />} />
                <form.AppField name="email" children={(field) => <field.FormInput type="email" label="Email" />} />
                <form.AppField name="password" children={(field) => <field.FormInput type="password" label="Password" />} />
                <form.AppForm>
                    <form.FormSubmit label="Sign up" />
                </form.AppForm>
            </form>
        </AuthLayout>
    );
}
