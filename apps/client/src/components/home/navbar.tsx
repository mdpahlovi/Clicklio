import { ShareIcon, SigninIcon } from "@/components/icons";
import AuthDropdown from "@/components/ui/auth-dropdown";
import { Button } from "@/components/ui/button";
import { Menubar } from "@/components/ui/menubar";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { Link } from "react-router-dom";

type NavbarProps = {
    room: string | null;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

export default function Navbar({ room, setIsOpen }: NavbarProps) {
    const { user } = useAuthState();

    return (
        <Menubar className="bg-background border fixed top-4 right-4 z-10 p-1 rounded-full flex">
            <Button variant={room ? "default" : "ghost"} onClick={() => setIsOpen(true)}>
                <ShareIcon />
                {room ? "Sharing" : "Share"}
            </Button>
            {user && user?.id ? (
                <AuthDropdown />
            ) : (
                <Link to="/signin">
                    <Button variant="ghost" size="icon">
                        <SigninIcon />
                    </Button>
                </Link>
            )}
        </Menubar>
    );
}
