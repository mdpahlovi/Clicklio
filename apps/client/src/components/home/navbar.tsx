import { ShareIcon, SigninIcon } from "@/components/icons";
import AuthDropdown from "@/components/ui/auth-dropdown";
import { Button } from "@/components/ui/button";
import { DialogTrigger } from "@/components/ui/dialog";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { Link } from "react-router-dom";

type NavbarProps = {
    room: string | null;
};

export default function Navbar({ room }: NavbarProps) {
    const user = useAuthState((state) => state.user);

    return (
        <div className="bg-background border fixed top-4 right-4 z-10 p-1 rounded-full flex">
            <DialogTrigger asChild>
                <Button variant={room ? "success" : "ghost"}>
                    <ShareIcon />
                    {room ? "Sharing" : "Share"}
                </Button>
            </DialogTrigger>
            {user && user?.id ? (
                <AuthDropdown />
            ) : (
                <Link to="/signin">
                    <Button variant="ghost" size="icon">
                        <SigninIcon />
                    </Button>
                </Link>
            )}
        </div>
    );
}
