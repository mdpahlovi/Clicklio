import { FolderIcon, SignoutIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { useNavigate } from "react-router-dom";

export default function AuthDropdown() {
    const navigate = useNavigate();
    const user = useAuthState((state) => state.user);
    const signOut = useAuthState((state) => state.signOut);
    if (!user || !user?.id) return null;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                    <Avatar size={36} src={user?.photo || undefined} alt={user?.name} />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="mr-4">
                <div className="px-2 py-1 flex items-center gap-2">
                    <Avatar size={36} src={user?.photo || undefined} alt={user?.name} />
                    <div className="grid gap-0.5">
                        <h6>{user?.name}</h6>
                        <p className="text-xs leading-none">{user?.email}</p>
                    </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/rooms")}>
                    <FolderIcon />
                    Dashboard
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={signOut}>
                    <SignoutIcon />
                    Signout
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
