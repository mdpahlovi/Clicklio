import { Link } from "@tanstack/react-router";
import RoomUsers from "@/components/canvas/room-users";
import ShareDialog from "@/components/canvas/share-dialog";
import { ShareIcon, SigninIcon } from "@/components/icons";
import AuthDropdown from "@/components/ui/auth-dropdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { cn } from "@/utils/utils";

type NavbarProps = {
    room: string | undefined;
};

export default function Navbar({ room }: NavbarProps) {
    const user = useAuthState((state) => state.user);

    return (
        <Dialog>
            <NavbarSheet className="right-[180px]">
                <RoomUsers />
            </NavbarSheet>
            <NavbarSheet className="right-4">
                <DialogTrigger asChild>
                    <Button variant={room ? "success" : "ghost"}>
                        <ShareIcon />
                        {room ? "Sharing" : "Share"}
                    </Button>
                </DialogTrigger>
                {user && user.id ? (
                    <AuthDropdown />
                ) : (
                    <Link to="/signin">
                        <Button variant="ghost" size="icon">
                            <SigninIcon />
                        </Button>
                    </Link>
                )}
            </NavbarSheet>

            <ShareDialog />
        </Dialog>
    );
}

function NavbarSheet({ className, ...props }: React.ComponentProps<"div">) {
    return <div className={cn("bg-background border shadow fixed top-4 z-10 p-1 rounded-full flex", className)} {...props} />;
}
