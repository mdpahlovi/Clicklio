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
import { useNavigate } from "@tanstack/react-router";

export default function AuthDropdown() {
    const navigate = useNavigate();
    const { data } = authClient.useSession();

    if (!data?.user || !data.user.id) return null;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                    <Avatar size={36} src={data.user.image || undefined} alt={data.user.name} />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="mr-4">
                <div className="px-2 py-1 flex items-center gap-2">
                    <Avatar size={36} src={data.user.image || undefined} alt={data.user.name} />
                    <div className="grid gap-0.5">
                        <h6>{data.user.name}</h6>
                        <p className="text-xs leading-none">{data.user.email}</p>
                    </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate({ to: "/rooms" })}>
                    <FolderIcon />
                    Dashboard
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={() => authClient.signOut()}>
                    <SignoutIcon />
                    Signout
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
