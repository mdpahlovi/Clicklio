import { useNavigate } from "@tanstack/react-router";
import { toast } from "react-toastify";
import { useDebouncedCallback } from "use-debounce";
import { v4 as uuid } from "uuid";
import type { RoomUser } from "@/stores/room/useUserStore";
import { PlayFillIcon, SquareFillIcon } from "@/components/icons";
import { Button, CopyButton } from "@/components/ui/button";
import { DialogClose, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useCanvas } from "@/contexts/CanvasContext";
import { useUserStore } from "@/stores/room/useUserStore";
import { getAllConnectionWithKey, getAllShapeWithKey } from "@/utils/shapesDB";
import { socket, socketResponse } from "@/utils/socket";
import { cn } from "@/utils/utils";

export default function ShareDialog() {
    const currUser = useUserStore((state) => state.currUser);
    const createCurrUser = useUserStore((state) => state.createCurrUser);
    const updateCurrUser = useUserStore((state) => state.updateCurrUser);
    const deleteCurrUser = useUserStore((state) => state.deleteCurrUser);

    const { roomRef, startVideoChat, resetVideoChat } = useCanvas();

    const navigate = useNavigate();

    const debouncedUpdate = useDebouncedCallback((user: RoomUser) => {
        updateCurrUser(user);

        const room = roomRef.current;
        if (socket.connected && room) {
            socket.emit("create:user", { room, user });
        }
    }, 500);

    return (
        <DialogContent>
            <DialogHeader>
                <DialogTitle>Live collaboration</DialogTitle>
            </DialogHeader>
            {currUser ? (
                <>
                    <Input
                        placeholder="Type Your Name!..."
                        defaultValue={currUser.name}
                        onChange={(e) => debouncedUpdate({ ...currUser, name: e.target.value })}
                        onKeyDown={(e) => e.stopPropagation()}
                    />
                    <div className="flex gap-4">
                        <Input value={window.location.href} readOnly />
                        <CopyButton value={window.location.href} />
                    </div>
                    <Separator />
                    <p>
                        Stopping the session will disconnect you from the room, but you'll be able to continue working with the scene,
                        locally. Note that this won't affect other people, and they'll still be able to collaborate on their version.
                    </p>
                    <div className="flex justify-center">
                        <DialogClose asChild>
                            <Button
                                variant="destructive"
                                onClick={async () => {
                                    try {
                                        deleteCurrUser();
                                        await socketResponse("leave:room", {});
                                        roomRef.current = null;
                                        navigate({ to: "/", search: {} });
                                        resetVideoChat();
                                    } catch (error) {
                                        toast.error("Failed to leave room");
                                    }
                                }}
                            >
                                <SquareFillIcon />
                                Stop Session
                            </Button>
                        </DialogClose>
                    </div>
                </>
            ) : (
                <>
                    <p>
                        Invite People to Collaborate on Your Drawing! 🎨 Create something amazing together! Collaborate on a shared canvas
                        in real time. The session is public anyone by like can join the room.
                    </p>
                    <div className="flex justify-center">
                        <Button
                            onClick={async () => {
                                const room = uuid();

                                try {
                                    const user = createCurrUser(room, "ADMIN");
                                    await socketResponse("create:room", {
                                        room,
                                        user,
                                        shapes: await getAllShapeWithKey(),
                                        connections: await getAllConnectionWithKey(),
                                    });
                                    roomRef.current = room;
                                    navigate({ to: "/", search: { room } });
                                    startVideoChat(room);
                                } catch (error) {
                                    deleteCurrUser();
                                    toast.error("Failed to create room");
                                }
                            }}
                        >
                            <PlayFillIcon />
                            Start Session
                        </Button>
                    </div>
                </>
            )}
        </DialogContent>
    );
}

function Input({ className, ...props }: React.ComponentProps<"input">) {
    return (
        <input
            className={cn("w-full h-9 px-3 py-2 border border-input rounded-lg focus:border-primary focus:outline-none", className)}
            {...props}
        />
    );
}
