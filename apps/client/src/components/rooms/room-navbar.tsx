import RoomUsers from "@/components/home/room-users";
import AuthDropdown from "@/components/ui/auth-dropdown";
import axios from "@/utils/axios";
import { Input, Sheet, styled } from "@mui/joy";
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
            <NavbarSheet sx={{ left: 78 }}>
                <Input
                    sx={{ borderRadius: 99 }}
                    defaultValue={name}
                    onChange={(e) => debouncedUpdate(e.target.value)}
                    onFocus={() => (isEditing.current = true)}
                    onBlur={() => (isEditing.current = false)}
                />
            </NavbarSheet>
            <NavbarSheet sx={{ right: 78 }}>
                <RoomUsers />
            </NavbarSheet>
            <NavbarSheet sx={{ right: 16 }}>
                <AuthDropdown />
            </NavbarSheet>
        </>
    );
}

const NavbarSheet = styled(Sheet)(() => ({
    position: "fixed",
    top: 16,
    zIndex: 10,
    padding: 4,
    borderRadius: 99,
    display: "flex",
    gap: 4,
}));
