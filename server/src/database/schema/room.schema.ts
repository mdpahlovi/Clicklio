import { relations } from "drizzle-orm";
import { boolean, index, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth.schema";

export const roomUserRoleEnum = pgEnum("room_user_role", ["ADMIN", "EDITOR", "VIEWER"]);

export const room = pgTable(
    "rooms",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        isActive: boolean("is_active").default(true).notNull(),
        name: text("name").notNull(),
        photo: text("photo"),
        description: text("description"),
        ownerId: text("owner_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (table) => [index("rooms_owner_id_index").on(table.ownerId)],
);

export const roomUser = pgTable(
    "room_users",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        roomId: uuid("room_id")
            .notNull()
            .references(() => room.id, { onDelete: "cascade" }),
        userId: text("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        role: roomUserRoleEnum("role").default("VIEWER").notNull(),
        joinedAt: timestamp("joined_at").defaultNow().notNull(),
    },
    (table) => [uniqueIndex("room_users_room_id_user_id_index").on(table.roomId, table.userId)],
);

export const roomShape = pgTable(
    "room_shapes",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        roomId: uuid("room_id")
            .notNull()
            .references(() => room.id, { onDelete: "cascade" }),
        shapeData: jsonb("shape_data").notNull(),
    },
    (table) => [index("room_shapes_room_id_idx").on(table.roomId)],
);

export const roomRelations = relations(room, ({ one, many }) => ({
    ownerInfo: one(user, {
        fields: [room.ownerId],
        references: [user.id],
    }),
    roomUsers: many(roomUser),
    roomShapes: many(roomShape),
}));

export const roomUserRelations = relations(roomUser, ({ one }) => ({
    roomInfo: one(room, {
        fields: [roomUser.roomId],
        references: [room.id],
    }),
    userInfo: one(user, {
        fields: [roomUser.userId],
        references: [user.id],
    }),
}));

export const roomShapeRelations = relations(roomShape, ({ one }) => ({
    roomInfo: one(room, {
        fields: [roomShape.roomId],
        references: [room.id],
    }),
}));

export const userRoomRelations = relations(user, ({ many }) => ({
    ownedRooms: many(room),
    joinedRooms: many(roomUser),
}));
