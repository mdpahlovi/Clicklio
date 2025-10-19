import type { RoomUserRole } from "@/stores/room/useUserStore";

export type Room = {
    id: string;
    name: string;
    photo: string | null;
    description: string | null;
    owner: {
        id: string;
        name: string;
        email: string;
        image: string | null;
    };
    roomUsers: Array<{
        role: RoomUserRole;
        joinedAt: string;
        userInfo: {
            id: string;
            name: string;
            email: string;
            photo: string | null;
        };
    }>;
    createdAt: string;
};

export type ApiResponse<T> = {
    status: number;
    message: string;
    data: T;
};
