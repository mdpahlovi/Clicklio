import { useNavigate } from "@tanstack/react-router";
import type { Room } from "@/types/room";
import { DeleteIcon, MenuDotIcon, RenameIcon } from "@/components/icons";
import { AvatarFallback, AvatarImage, AvatarRoot } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

type RoomCardProps = {
    room: Room;
    handleRename: () => void;
    handleDelete: () => void;
};

export default function RoomCard({ room, handleRename, handleDelete }: RoomCardProps) {
    const navigate = useNavigate();

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
        });
    };

    return (
        <Card
            onClick={() => navigate({ to: `/room/${room.id}` })}
            className="relative overflow-hidden cursor-pointer transition-all duration-300 ease-in-out hover:border-primary hover:-translate-y-1 hover:shadow-xl group"
        >
            <div className="aspect-video bg-muted bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2032%2032%27%20width=%278%27%20height=%278%27%20fill=%27none%27%3E%3Ccircle%20fill=%27rgb(0%200%200%20/%200.25)%27%20cx=%2710%27%20cy=%2710%27%20r=%271.6257413380501518%27%3E%3C/circle%3E%3C/svg%3E')] dark:bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%27http://www.w3.org/2000/svg%27%20viewBox=%270%200%2032%2032%27%20width=%278%27%20height=%278%27%20fill=%27none%27%3E%3Ccircle%20fill=%27rgb(255%20255%20255%20/%200.25)%27%20cx=%2710%27%20cy=%2710%27%20r=%271.6257413380501518%27%3E%3C/circle%3E%3C/svg%3E')]">
                {room.photo ? <img src={room.photo} alt={room.name} className="w-full h-full object-cover object-center" /> : null}
            </div>

            <CardContent className="p-3">
                <div className="grid gap-3">
                    <h5>{room.name}</h5>
                    <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <div className="flex -space-x-2">
                                {room.roomUsers.slice(0, 3).map(({ userInfo: user }) => (
                                    <AvatarRoot key={user.id} className="w-8 h-8">
                                        <AvatarImage src={user.photo || undefined} alt={user.name} />
                                        <AvatarFallback>{user.name.charAt(0).toUpperCase()}</AvatarFallback>
                                    </AvatarRoot>
                                ))}
                                {room.roomUsers.length > 3 ? (
                                    <AvatarRoot className="w-8 h-8">
                                        <AvatarFallback>+{room.roomUsers.length - 3}</AvatarFallback>
                                    </AvatarRoot>
                                ) : null}
                            </div>
                            <p>{formatDate(room.createdAt)}</p>
                        </div>

                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 w-8 p-0"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                    }}
                                >
                                    <MenuDotIcon />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleRename();
                                    }}
                                >
                                    <RenameIcon />
                                    <span className="ml-2">Rename</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    variant="destructive"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDelete();
                                    }}
                                >
                                    <DeleteIcon />
                                    <span className="ml-2">Delete</span>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>
            </CardContent>

            <div className="absolute inset-0 bg-black/5 dark:bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

            <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <Button
                    size="sm"
                    variant="outline"
                    className="h-8 w-8 p-0"
                    onClick={(e) => {
                        e.stopPropagation();
                        navigate({ to: `/room/${room.id}` });
                    }}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" color="currentColor" fill="none">
                        <path
                            d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />
                    </svg>
                </Button>
            </div>
        </Card>
    );
}
