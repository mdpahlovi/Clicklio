import RoomUsers from "@/components/home/room-users";
import AuthDropdown from "@/components/ui/auth-dropdown";
import type { Room } from "@/types/room";
import { Sheet, styled } from "@mui/joy";

export default function RoomNavbar({ room }: { room: Room }) {
    console.log(room);
    return (
        <RoomNavbarSheet>
            <RoomUsers />
            <AuthDropdown />
        </RoomNavbarSheet>
    );
}

const RoomNavbarSheet = styled(Sheet)(() => ({
    position: "fixed",
    top: 16,
    right: 16,
    zIndex: 10,
    padding: 4,
    borderRadius: 99,
    display: "flex",
    gap: 4,
}));
