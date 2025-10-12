import RoomUsers from "@/components/home/room-users";
import AuthDropdown from "@/components/ui/auth-dropdown";
import { cn } from "@/utils/utils";
import axios from "@/utils/axios";
import { useDebouncedCallback } from "use-debounce";

type NavbarProps = {
    room: string;
    name: string;
    isEditing: React.RefObject<boolean>;
};

export default function Navbar({ room, isEditing, name }: NavbarProps) {
    const debouncedUpdate = useDebouncedCallback(async (name: string) => {
        await axios.patch(`/room/${room}`, { name });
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
            <NavbarSheet className="right-4">
                <AuthDropdown />
            </NavbarSheet>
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
