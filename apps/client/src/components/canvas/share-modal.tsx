import { CopyIcon, PlayFillIcon, SquareFillIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useUserStore, type RoomUser } from "@/stores/room/useUserStore";
import { getAllShapesWithKey } from "@/utils/shapesDB";
import { socket, socketResponse } from "@/utils/socket";
import { cn } from "@/utils/utils";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useDebouncedCallback } from "use-debounce";
import { v4 as uuid } from "uuid";

type ShareModalProps = {
    isOpen: boolean;
    setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
    createDevice: (room: string) => void;
};

export default function ShareModal({ isOpen, setIsOpen, createDevice }: ShareModalProps) {
    const { currUser, createCurrUser, updateCurrUser, deleteCurrUser } = useUserStore();

    const [searchParam, setSearchParam] = useSearchParams();
    const room = searchParam.get("room");

    const debouncedUpdate = useDebouncedCallback((user: RoomUser) => {
        updateCurrUser(user);
        socket.emit("create:user", { room, user });
    }, 500);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Live collaboration</DialogTitle>
                </DialogHeader>
                {room && currUser ? (
                    <>
                        <Input
                            placeholder="Type Your Name!..."
                            defaultValue={currUser?.name}
                            onChange={(e) => debouncedUpdate({ ...currUser, name: e.target.value })}
                            onKeyDown={(e) => e.stopPropagation()}
                        />
                        <div className="flex gap-4">
                            <Input value={window.location.href} readOnly />
                            <Button onClick={() => navigator.clipboard.writeText(window.location.href)}>
                                <CopyIcon />
                                Copy Link
                            </Button>
                        </div>
                        <Separator />
                        <p>
                            Stopping the session will disconnect you from the room, but you'll be able to continue working with the scene,
                            locally. Note that this won't affect other people, and they'll still be able to collaborate on their version.
                        </p>
                        <div className="flex justify-center">
                            <Button
                                variant="destructive"
                                onClick={async () => {
                                    setIsOpen(false);

                                    try {
                                        await socketResponse("leave:room", {});
                                        deleteCurrUser();
                                        setSearchParam({});
                                    } catch (error) {
                                        toast.error("Failed to leave room");
                                    }
                                }}
                            >
                                <SquareFillIcon />
                                Stop Session
                            </Button>
                        </div>
                    </>
                ) : (
                    <>
                        <p>
                            Invite People to Collaborate on Your Drawing! 🎨 Create something amazing together! Collaborate on a shared
                            canvas in real time. The session is public anyone by like can join the room.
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
                                            shapes: await getAllShapesWithKey(),
                                        });
                                        createDevice(room);
                                        setSearchParam({ room });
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
        </Dialog>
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
