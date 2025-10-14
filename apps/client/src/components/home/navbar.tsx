import ShareDialog from "@/components/canvas/share-dialog";
import { ShareIcon, SigninIcon } from "@/components/icons";
import AuthDropdown from "@/components/ui/auth-dropdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { useRef } from "react";
import { Link } from "react-router-dom";

type NavbarProps = {
    room: string | null;
};

export default function Navbar({ room }: NavbarProps) {
    const user = useAuthState((state) => state.user);
    const shareTriggerRef = useRef<HTMLButtonElement>(null);

    return (
        <>
            <div className="bg-background border fixed top-4 right-4 z-10 p-1 rounded-full flex">
                <Button variant={room ? "success" : "ghost"} onClick={() => shareTriggerRef.current?.click()}>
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
            </div>

            <Dialog>
                <DialogTrigger asChild>
                    <button ref={shareTriggerRef} className="hidden" />
                </DialogTrigger>
                <ShareDialog />
            </Dialog>
        </>
    );
}
