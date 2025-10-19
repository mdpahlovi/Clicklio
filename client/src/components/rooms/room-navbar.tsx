import { useDebouncedCallback } from "use-debounce";
import type { User } from "@/utils/auth";
import RoomUsers from "@/components/canvas/room-users";
import AuthDropdown from "@/components/ui/auth-dropdown";
import axios from "@/utils/axios";
import { cn } from "@/utils/utils";

type NavbarProps = {
    roomRef: React.RefObject<string | null>;
    isEditing: React.RefObject<boolean>;
    name: string;
    user: User | null;
};

export default function Navbar({ roomRef, isEditing, name, user }: NavbarProps) {
    const debouncedUpdate = useDebouncedCallback(async (value: string) => {
        await axios.patch(`/room/${roomRef.current}`, { name: value });
    }, 500);

    return (
        <>
            <NavbarSheet className="left-[78px]">
                <Input
                    defaultValue={name}
                    onChange={(e) => debouncedUpdate(e.target.value)}
                    onFocus={() => (isEditing.current = true)}
                    onBlur={() => (isEditing.current = false)}
                />
            </NavbarSheet>
            <NavbarSheet className="right-[78px]">
                <RoomUsers />
            </NavbarSheet>
            <NavbarSheet className="right-4">{user ? <AuthDropdown user={user} /> : null}</NavbarSheet>
        </>
    );
}

function NavbarSheet({ className, ...props }: React.ComponentProps<"div">) {
    return <div className={cn("bg-background border fixed top-4 z-10 p-1 rounded-full flex gap-1", className)} {...props} />;
}

function Input({ className, ...props }: React.ComponentProps<"input">) {
    return (
        <input
            className={cn("w-full h-9 px-3 py-2 border border-input rounded-full focus:border-primary focus:outline-none", className)}
            {...props}
        />
    );
}
