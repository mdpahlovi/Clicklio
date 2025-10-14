import { AvatarFallback, AvatarRoot } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useUserStore } from "@/stores/room/useUserStore";
import { ChevronDown } from "lucide-react";

const ArrowDownIcon = () => <ChevronDown className="h-4 w-4" />;

export default function RoomUsers() {
    const currUser = useUserStore((state) => state.currUser);
    const roomUser = useUserStore((state) => state.roomUser);

    if (currUser) {
        const users = Array.from(roomUser.entries());

        return (
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="p-0 h-auto border-none hover:bg-transparent">
                        <div className="flex -space-x-2 items-center">
                            <AvatarRoot className="w-10 h-10 border-2 border-background">
                                <AvatarFallback>{currUser.name.charAt(0).toUpperCase()}</AvatarFallback>
                            </AvatarRoot>
                            {users?.length ? (
                                <AvatarRoot className="w-10 h-10 border-2 border-background">
                                    <AvatarFallback>+{`${users.length}`.padStart(2, "0")}</AvatarFallback>
                                </AvatarRoot>
                            ) : null}
                            <div className="ml-1">
                                <ArrowDownIcon />
                            </div>
                        </div>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                    <DropdownMenuItem>
                        <span className="text-sm">{currUser.name}</span>
                    </DropdownMenuItem>
                    {users?.length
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
