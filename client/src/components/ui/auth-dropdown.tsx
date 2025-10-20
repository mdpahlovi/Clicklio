import { useNavigate } from "@tanstack/react-router";
import type { Session } from "@/utils/auth";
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
import { authClient } from "@/utils/auth";

export default function AuthDropdown({ user }: { user: Session["user"] }) {
    const navigate = useNavigate();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                    <Avatar size={36} src={user.image || undefined} alt={user.name} />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="mr-4">
                <div className="px-2 py-1 flex items-center gap-2">
                    <Avatar size={36} src={user.image || undefined} alt={user.name} />
                    <div className="grid gap-0.5">
                        <h6>{user.name}</h6>
                        <p className="text-xs leading-none">{user.email}</p>
                    </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate({ to: "/rooms" })}>
                    <FolderIcon />
                    Dashboard
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    variant="destructive"
                    onClick={async () => {
                        await authClient.signOut(
                            {},
                            {
                                onSuccess: () => navigate({ to: "/" }),
                            }
                        );
                    }}
                >
                    <SignoutIcon />
                    Signout
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
