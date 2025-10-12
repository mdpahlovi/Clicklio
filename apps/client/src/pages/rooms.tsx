import { useAppForm } from "@/components/form";
import { PlusIcon } from "@/components/icons";
import RoomCard from "@/components/rooms/room-card";
import RoomSkeletonGrid from "@/components/rooms/room-skeleton";
import ApiError from "@/components/ui/api-error";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import NotFound from "@/components/ui/not-found";
import type { ApiResponse, Room } from "@/types/room";
import axios from "@/utils/axios";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";
import * as yup from "yup";

const createRoomSchema = yup.object().shape({
    id: yup.string().default(""),
    name: yup
        .string()
        .required("Please provide your room name.")
        .min(3, "Room name must be at least 3 characters.")
        .max(50, "Room name must not exceed 50 characters."),
    description: yup.string().default(""),
});

type Response = ApiResponse<{ rooms: Room[]; total: number }>;

export default function RoomsPage() {
    const [isOpen, setIsOpen] = useState(false);
    const [deleteRoom, setDeleteRoom] = useState<Room | null>(null);

    const { data, isLoading, error, refetch } = useQuery<Response>({
        queryKey: ["rooms"],
        queryFn: async () => await axios.get("/room"),
    });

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
                refetch();
                setIsOpen(false);
                form.reset();
                toast.success(id ? "Room updated successfully" : "Room created successfully");
            } catch (error: any) {
                toast.error(error?.message || "Something went wrong");
            }
        },
    });

    const handleDeleteRoom = async (room: Room) => {
        try {
            await axios.delete(`/room/${room.id}`);
            refetch();
            setDeleteRoom(null);
            toast.success("Room deleted successfully");
        } catch (error: any) {
            toast.error(error?.message || "Failed to delete room");
        }
    };

    if (isLoading) return <RoomSkeletonGrid />;
    if (error) return <ApiError onRetry={() => refetch()} />;

    const { rooms, total } = data?.data || {};

    return (
        <>
            {rooms?.length ? (
                <>
                    <div className="flex items-center justify-between p-4">
                        <h4>Total Room ({total})</h4>
                        <Button onClick={() => setIsOpen(true)}>
                            <PlusIcon />
                            Create Room
                        </Button>
                    </div>
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 px-4 pb-0">
                        {rooms?.map((room, index) => (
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
        </>
    );
}
