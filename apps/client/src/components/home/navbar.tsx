import RoomUsers from "@/components/home/room-users";
import { ChattingIcon, ShareIcon, SigninIcon } from "@/components/icons";
import AuthDropdown from "@/components/ui/auth-dropdown";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { socketResponse } from "@/utils/socket";
import { Button, IconButton, Sheet, styled, Tooltip } from "@mui/joy";
import { Device, type types } from "mediasoup-client";
import toast from "react-hot-toast";
import { Link } from "react-router-dom";

type NavbarProps = {
    room: string | null;
    device: Device | null;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
    setDevice: React.Dispatch<React.SetStateAction<Device | null>>;
};

type CreateRouterResponse = { rtpCapabilities: types.RtpCapabilities };

export default function Navbar({ room, device, setIsOpen, setDevice }: NavbarProps) {
    const { user } = useAuthState();

    return (
        <>
            {room ? (
                <NavbarSheet sx={{ right: 178 }}>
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
            ) : null}
            <NavbarSheet sx={{ right: 16 }}>
                <Button
                    variant={room ? "solid" : "plain"}
                    color={room ? "success" : "neutral"}
                    startDecorator={<ShareIcon />}
                    onClick={() => setIsOpen(true)}
                    sx={{ p: 0.75, width: 100 }}
                >
                    {room ? "Sharing" : "Share"}
                </Button>
                {user && user?.id ? (
                    <AuthDropdown />
                ) : (
                    <Link to="/signin">
                        <IconButton>
                            <SigninIcon />
                        </IconButton>
                    </Link>
                )}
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
}));
