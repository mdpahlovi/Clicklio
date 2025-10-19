export type RoomUserRole = "ADMIN" | "EDITOR" | "VIEWER";
export type RoomUser = { name: string; role: RoomUserRole; roomId: string; joinAt: string };
export type Pointer = { x: number; y: number };
