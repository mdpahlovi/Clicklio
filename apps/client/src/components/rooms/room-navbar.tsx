import RoomUsers from "@/components/home/room-users";
import { ChattingIcon } from "@/components/icons";
import AuthDropdown from "@/components/ui/auth-dropdown";
import axios from "@/utils/axios";
import { socketResponse } from "@/utils/socket";
import { IconButton, Input, Sheet, styled, Tooltip } from "@mui/joy";
import { Device, type types } from "mediasoup-client";
import toast from "react-hot-toast";
import { useDebouncedCallback } from "use-debounce";

type NavbarProps = {
    room: string;
    name: string;
    device: Device | null;
    isEditing: React.RefObject<boolean>;
    setDevice: React.Dispatch<React.SetStateAction<Device | null>>;
};

type CreateRouterResponse = { rtpCapabilities: types.RtpCapabilities };

export default function Navbar({ room, device, setDevice, isEditing, name }: NavbarProps) {
    const debouncedUpdate = useDebouncedCallback(async (name: string) => {
        if (!name) return;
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
                <Tooltip title="Chat">
                    <IconButton
                        onClick={async () => {
                            try {
                                const createRouterResponse = await socketResponse<CreateRouterResponse>("create:router", { room });

                                const device = new Device();
                                await device.load({ routerRtpCapabilities: createRouterResponse.data.rtpCapabilities });

                                setDevice(device);
                            } catch (error) {
                                toast.error("Failed to create router");
                            }
                        }}
                        disabled={device !== null}
                    >
                        <ChattingIcon />
                    </IconButton>
                </Tooltip>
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
