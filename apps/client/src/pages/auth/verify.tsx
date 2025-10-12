import { CheckFillIcon, ErrorIcon } from "@/components/icons";
import { Logo } from "@/components/ui/logo";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import axios from "@/utils/axios";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

export default function VerifyPage() {
    const { token } = useParams();
    const [verified, setVerified] = useState(false);
    const [vLoading, setVLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!token) {
            setVLoading(false);
            setError("Invalid verification token. Please try again.");
            return;
        }

        axios
            .post("/auth/verify", { token })
            .then(() => {
                setVerified(true);
                setError("");
            })
            .catch((error) => {
                setVerified(false);
                setError(error?.message || "Something went wrong. Please try again.");
            })
            .finally(() => setVLoading(false));
    }, [token]);

    if (vLoading) {
        return (
            <div className="h-screen flex items-center justify-center">
                <div className="flex flex-col items-center gap-4 p-4 border rounded-md">
                    <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary">
                        <Spinner className="size-8" />
                    </div>
                    <Logo />
                    <Separator />
                    <div className="text-center grid gap-2">
                        <h4>Verifying your email...</h4>
                        <p>Please wait while we confirm your email address.</p>
                    </div>
                </div>
            </div>
        );
    }

    if (verified) {
        return (
            <div className="h-screen flex items-center justify-center">
                <div className="flex flex-col items-center gap-4 p-4 border rounded-md">
                    <div className="flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 text-primary">
                        <CheckFillIcon size={32} />
                    </div>
                    <Logo />
                    <Separator />
                    <div className="text-center grid gap-2">
                        <h4>Email verified successfully! 🎉</h4>
                        <p>
                            Welcome to Clicklio — you can now <Link to="/signin">sign in</Link> to continue.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="h-screen flex items-center justify-center">
            <div className="flex flex-col items-center gap-4 p-4 border rounded-md">
                <div className="flex items-center justify-center w-16 h-16 rounded-full bg-destructive/10 text-destructive">
                    <ErrorIcon size={32} />
                </div>
                <Logo />
                <Separator />
                <div className="text-center grid gap-2">
                    <h4>Email verification failed</h4>
                    <p>{error}</p>
                </div>
            </div>
        </div>
    );
}
