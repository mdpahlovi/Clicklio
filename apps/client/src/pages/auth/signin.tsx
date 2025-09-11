import { useAppForm } from "@/components/form";
import { GoogleIcon } from "@/components/icons";
import AuthLayout from "@/layout/auth";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { Button, CircularProgress, Divider, Link, Stack, Typography } from "@mui/joy";
import { useGoogleLogin } from "@react-oauth/google";
import toast from "react-hot-toast";
import { Link as RLink, useNavigate } from "react-router-dom";
import * as yup from "yup";

const signinSchema = yup.object().shape({
    email: yup.string().required("Please provide your email.").email("Please provide a valid email."),
    password: yup
        .string()
        .required("Please provide your password.")
        .min(6, "Password must be at least 6 characters.")
        .max(40, "Password must not exceed 40 characters."),
});

export default function JoySignInSideTemplate() {
    const navigate = useNavigate();
    const { signin, oAuthSigninLoading, oAuthSignin } = useAuthState();

    const googleSignin = useGoogleLogin({
        onSuccess: (response) => oAuthSignin({ accessToken: response.access_token }, navigate),
        onError: () => toast.error("Google signin failed"),
    });

    const form = useAppForm({
        defaultValues: { email: "", password: "" },
        validators: {
            onChangeAsync: signinSchema,
        },
        onSubmit: ({ value }) => signin(value, navigate),
    });

    return (
        <AuthLayout>
            <Stack sx={{ mb: 2.5, gap: 0.5 }}>
                <Typography component="h1" level="h3">
                    Sign in
                </Typography>
                <Typography level="body-sm">
                    Don't have any account?{" "}
                    <Link component={RLink} to="/signup" level="title-sm">
                        Sign up
                    </Link>
                </Typography>
            </Stack>
            <Button
                variant="outlined"
                color="neutral"
                startDecorator={oAuthSigninLoading ? <CircularProgress /> : <GoogleIcon />}
                onClick={() => googleSignin()}
                disabled={oAuthSigninLoading}
            >
                Continue with Google
            </Button>
            <Divider sx={{ mt: 2, mb: 1 }}>OR</Divider>
            <form
                style={{ display: "grid", gap: 12 }}
                onSubmit={(e) => {
                    e.preventDefault();
                    form.handleSubmit();
                }}
            >
                <form.AppField name="email" children={(field) => <field.FormInput type="email" label="Email" />} />
                <form.AppField name="password" children={(field) => <field.FormInput type="password" label="Password" />} />
                <form.AppForm>
                    <form.FormSubmit label="Sign in" />
                </form.AppForm>
            </form>
        </AuthLayout>
    );
}
