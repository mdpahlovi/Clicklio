import { CheckFillIcon, ErrorIcon } from "@/components/icons";
import Logo from "@/components/ui/logo";
import axios from "@/utils/axios";
import { CircularProgress, Divider, Sheet, Stack, Typography } from "@mui/joy";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

export default function VerifyPage() {
    const { token } = useParams();
    const [verified, setVerified] = useState(true);
    const [vLoading, setVLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!token) {
            setVLoading(false);
            setError("Invalid verification token. Please try again.");
            return;
        }

        axios
            .post("/auth/verify-email", { token })
            .then(() => {
                setVerified(true);
                setError("");
            })
            .catch((error) => {
                setVerified(false);
                setError(error.response?.data?.message || "This link may be invalid or expired. Please try again.");
            })
            .finally(() => setVLoading(false));
    }, [token]);

    if (vLoading) {
        return (
            <Stack justifyContent="center" alignItems="center" sx={{ minHeight: "100vh" }}>
                <Stack alignItems="center" gap={2} sx={{ p: 3, pb: 2, border: "1px solid #CCC", borderRadius: 8 }}>
                    <Sheet
                        variant="soft"
                        color="primary"
                        sx={{
                            width: 64,
                            height: 64,
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <CircularProgress size="md" />
                    </Sheet>
                    <Logo />
                    <Divider sx={{ width: "100%" }} />
                    <Stack spacing={1} textAlign="center">
                        <Typography level="h4">Verifying your email...</Typography>
                        <Typography level="body-sm">Please wait while we confirm your email address.</Typography>
                    </Stack>
                </Stack>
            </Stack>
        );
    }

    if (verified) {
        return (
            <Stack justifyContent="center" alignItems="center" sx={{ minHeight: "100vh" }}>
                <Stack alignItems="center" gap={2} sx={{ p: 3, pb: 2, border: "1px solid #CCC", borderRadius: 8 }}>
                    <Sheet
                        variant="soft"
                        color="success"
                        sx={{
                            width: 64,
                            height: 64,
                            borderRadius: "50%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <CheckFillIcon size={32} />
                    </Sheet>
                    <Logo />
                    <Divider sx={{ width: "100%" }} />
                    <Stack spacing={1} textAlign="center">
                        <Typography level="h4">Email verified successfully! 🎉</Typography>
                        <Typography level="body-sm">
                            Welcome to Clicklio — you can now <Link to="/signin">sign in</Link> to continue.
                        </Typography>
                    </Stack>
                </Stack>
            </Stack>
        );
    }

    return (
        <Stack justifyContent="center" alignItems="center" sx={{ minHeight: "100vh" }}>
            <Stack alignItems="center" gap={2} sx={{ p: 3, pb: 2, border: "1px solid #CCC", borderRadius: 8 }}>
                <Sheet
                    variant="soft"
                    color="danger"
                    sx={{
                        width: 64,
                        height: 64,
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <ErrorIcon size={32} />
                </Sheet>
                <Logo />
                <Divider sx={{ width: "100%" }} />
                <Stack spacing={1} textAlign="center">
                    <Typography level="h4">Email verification failed</Typography>
                    <Typography level="body-sm">{error}</Typography>
                </Stack>
            </Stack>
        </Stack>
    );
}
