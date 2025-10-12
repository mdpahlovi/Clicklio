import { FolderIcon, SignoutIcon } from "@/components/icons";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarSeparator, MenubarTrigger } from "@/components/ui/menubar";
import { useAuthState } from "@/stores/auth/useAuthStore";
import { useNavigate } from "react-router-dom";

export default function AuthDropdown() {
    const navigate = useNavigate();
    const { user, signOut } = useAuthState();
    if (!user || !user?.id) return null;

    return (
        <Menubar>
            <MenubarMenu>
                <MenubarTrigger asChild>
                    <Button variant="ghost" size="icon">
                        <Avatar size={36} src={user?.photo || undefined} alt={user?.name} />
                    </Button>
                </MenubarTrigger>
                <MenubarContent>
                    <div className="px-2 py-1 flex items-center gap-2">
                        <Avatar size={36} src={user?.photo || undefined} alt={user?.name} />
                        <div className="grid gap-0.5">
                            <h6>{user?.name}</h6>
                            <p className="text-xs leading-none">{user?.email}</p>
                        </div>
                    </div>
                    <MenubarSeparator />
                    <MenubarItem onClick={() => navigate("/rooms")}>
                        <FolderIcon />
                        Dashboard
                    </MenubarItem>
                    <MenubarSeparator />
                    <MenubarItem variant="destructive" onClick={signOut}>
                        <SignoutIcon />
                        Signout
                    </MenubarItem>
                </MenubarContent>
            </MenubarMenu>
        </Menubar>
    );
}
