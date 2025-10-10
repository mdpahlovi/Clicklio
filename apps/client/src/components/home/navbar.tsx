import { ShareIcon, SigninIcon } from "@/components/icons";
import AuthDropdown from "@/components/ui/auth-dropdown";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { Button, IconButton, Sheet, styled } from "@mui/joy";
import { Link } from "react-router-dom";

type NavbarProps = {
    room: string | null;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

export default function Navbar({ room, setIsOpen }: NavbarProps) {
    const { user } = useAuthState();

    return (
        <NavbarSheet>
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
    );
}

const NavbarSheet = styled(Sheet)(() => ({
    position: "fixed",
    top: 16,
    right: 16,
    zIndex: 10,
    padding: 4,
    borderRadius: 99,
    display: "flex",
}));
