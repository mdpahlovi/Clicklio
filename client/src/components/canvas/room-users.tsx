import { ChevronDown } from "lucide-react";
import { AvatarFallback, AvatarRoot } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useUserStore } from "@/stores/room/useUserStore";

const ArrowDownIcon = () => <ChevronDown className="h-4 w-4" />;

export default function RoomUsers() {
    const currUser = useUserStore((state) => state.currUser);
    const roomUser = useUserStore((state) => state.roomUser);

    if (currUser) {
        const users = Array.from(roomUser.entries());

        return (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <button className="flex items-center -space-x-3">
                        <AvatarRoot className="size-9">
                            <AvatarFallback>{currUser.name.charAt(0).toUpperCase()}</AvatarFallback>
                        </AvatarRoot>
                        {users.length ? (
                            <AvatarRoot className="size-9">
                                <AvatarFallback>+{`${users.length}`.padStart(2, "0")}</AvatarFallback>
                            </AvatarRoot>
                        ) : null}
                        <div className="pl-4">
                            <ArrowDownIcon />
                        </div>
                    </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                    <DropdownMenuItem>
                        <span className="text-sm">{currUser.name}</span>
                    </DropdownMenuItem>
                    {users.length
                        ? users.map(([key, value]) => (
                              <DropdownMenuItem key={key}>
                                  <span className="text-sm">{value.name}</span>
                              </DropdownMenuItem>
                          ))
                        : null}
                </DropdownMenuContent>
            </DropdownMenu>
        );
    }
}
