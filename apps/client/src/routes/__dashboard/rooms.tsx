import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "react-toastify";
import * as yup from "yup";
import type { Room } from "@/types/room";
import { useAppForm } from "@/components/form";
import { PlusIcon } from "@/components/icons";
import NotFound from "@/components/rooms/not-found";
import RoomCard from "@/components/rooms/room-card";
import RoomSkeleton from "@/components/rooms/room-skeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import axios from "@/utils/axios";

const createRoomSchema = yup.object().shape({
    id: yup.string().default(""),
    name: yup
        .string()
        .required("Please provide your room name.")
        .min(3, "Room name must be at least 3 characters.")
        .max(50, "Room name must not exceed 50 characters."),
    description: yup.string().default(""),
});

type Response = {
    rooms: Array<Room>;
    total: number;
};

export const Route = createFileRoute("/__dashboard/rooms")({
    component: RoomsPage,
    loader: async (): Promise<Response> => {
        const response = await axios.get("/room");
        return response.data;
    },
    pendingComponent: RoomSkeleton,
});

function RoomsPage() {
    const [isOpen, setIsOpen] = useState(false);
    const [deleteRoom, setDeleteRoom] = useState<Room | null>(null);

    const data = Route.useLoaderData();
    const router = useRouter();

    const form = useAppForm({
        defaultValues: { id: "", name: "", description: "" },
        validators: {
            onChangeAsyncDebounceMs: 500,
            onChangeAsync: createRoomSchema,
        },
        onSubmit: async ({ value: { id, ...value } }) => {
            try {
                if (id) {
                    await axios.patch(`/room/${id}`, value);
                } else {
                    await axios.post("/room", value);
                }
                router.invalidate();
                setIsOpen(false);
                form.reset();
                toast.success(id ? "Room updated successfully" : "Room created successfully");
            } catch (updateError: any) {
                toast.error(updateError?.message || "Something went wrong");
            }
        },
    });

    const handleDeleteRoom = async (room: Room) => {
        try {
            await axios.delete(`/room/${room.id}`);
            router.invalidate();
            setDeleteRoom(null);
            toast.success("Room deleted successfully");
        } catch (deleteError: any) {
            toast.error(deleteError?.message || "Failed to delete room");
        }
    };

    return (
        <div className="flex-1">
            {data.rooms.length ? (
                <>
                    <div className="flex items-center justify-between p-4">
                        <h4>Total Room ({data.total})</h4>
                        <Button onClick={() => setIsOpen(true)}>
                            <PlusIcon />
                            Create Room
                        </Button>
                    </div>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 px-4 pb-0">
                        {data.rooms.map((room, index) => (
                            <RoomCard
                                key={index}
                                room={room}
                                handleRename={() => {
                                    form.setFieldValue("id", room.id);
                                    form.setFieldValue("name", room.name);
                                    form.setFieldValue("description", room.description || "");
                                    setIsOpen(true);
                                }}
                                handleDelete={() => setDeleteRoom(room)}
                            />
                        ))}
                    </div>
                </>
            ) : (
                <NotFound onClick={() => setIsOpen(true)} />
            )}

            <Dialog
                open={isOpen}
                onOpenChange={() => {
                    setIsOpen(false);
                    setTimeout(() => form.reset(), 150);
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{form.getFieldValue("id") ? "Update Room" : "Create Room"}</DialogTitle>
                    </DialogHeader>
                    <form
                        className="grid gap-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            form.handleSubmit();
                        }}
                    >
                        <form.AppField name="name" children={(field) => <field.FormInput label="Room Name" />} />
                        <form.AppField name="description" children={(field) => <field.FormTextarea label="Description" />} />
                        <form.AppForm>
                            <form.FormSubmit label={form.getFieldValue("id") ? "Update Room" : "Create Room"} />
                        </form.AppForm>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog open={deleteRoom !== null} onOpenChange={() => setDeleteRoom(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Confirm Delete</DialogTitle>
                    </DialogHeader>
                    <p>
                        Are you sure you want to delete the room "{deleteRoom?.name}"?
                        <br />
                        This action cannot be undone and all associated data will be permanently removed.
                    </p>
                    <div className="flex justify-end gap-4">
                        <Button variant="outline" onClick={() => setDeleteRoom(null)}>
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={() => {
                                if (deleteRoom) handleDeleteRoom(deleteRoom);
                            }}
                        >
                            Delete Room
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
