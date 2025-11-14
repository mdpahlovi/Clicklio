import { openDB } from "idb";
import type { ConnectionEvent, ShapeEvent } from "@/types";
import type { IDBPDatabase } from "idb";
import { NoBackup } from "@/constants/config";

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
    // Only initialize in browser environment
    if (typeof window === "undefined") {
        throw new Error("IndexedDB is only available in the browser");
    }

    if (!dbPromise) {
        dbPromise = openDB("clicklio", 2, {
            upgrade(db, oldVersion) {
                if (!db.objectStoreNames.contains("shapes")) {
                    db.createObjectStore("shapes");
                }

                if (oldVersion < 2 && !db.objectStoreNames.contains("connections")) {
                    db.createObjectStore("connections");
                }
            },
        });
    }
    return dbPromise;
}

export async function getAllShape() {
    if (typeof window === "undefined") return {};

    const db = await getDB();
    const tx = db.transaction("shapes", "readonly");
    const store = tx.objectStore("shapes");

    const shapes: Record<string, string> = {};
    let cursor = await store.openCursor();

    while (cursor) {
        if (typeof cursor.key === "string") {
            shapes[cursor.key] = JSON.stringify(cursor.value);
        }
        cursor = await cursor.continue();
    }

    await tx.done;
    return shapes;
}

export async function getAllShapeWithKey() {
    if (typeof window === "undefined") return [];

    const db = await getDB();
    const tx = db.transaction("shapes", "readonly");
    const store = tx.objectStore("shapes");

    const result: Array<{ shapeId: IDBValidKey; shapeData: ShapeEvent["shapeData"] }> = [];
    let cursor = await store.openCursor();

    while (cursor) {
        result.push({ shapeId: cursor.key, shapeData: cursor.value });
        cursor = await cursor.continue();
    }

    await tx.done;
    return result;
}

export function buildShapes(shapes: Record<string, string>) {
    const result: Array<ShapeEvent> = [];

    const childIds: Set<string> = new Set();
    for (const shapeId in shapes) {
        const shapeData = JSON.parse(shapes[shapeId] || "null");
        if (!shapeData) continue;

        const children = [];
        if (Array.isArray(shapeData.attrs.childId)) {
            for (const childId of shapeData.attrs.childId) {
                const childData = JSON.parse(shapes[childId] || "null");
                if (!childData) continue;

                childIds.add(childId);
                children.push(childData);
            }
        }

        result.push({
            type: "CREATE",
            shapeId,
            shapeData,
            childData: children,
        });
    }

    return result.filter(({ shapeId }) => !childIds.has(shapeId));
}

export async function getAllConnection() {
    if (typeof window === "undefined") return [];
    return (await getDB()).getAll("connections");
}

export async function getAllConnectionWithKey() {
    if (typeof window === "undefined") return [];

    const db = await getDB();
    const tx = db.transaction("connections", "readonly");
    const store = tx.objectStore("connections");

    const result: Array<{ connectionId: IDBValidKey; connectionData: ConnectionEvent["connectionData"] }> = [];
    let cursor = await store.openCursor();

    while (cursor) {
        result.push({ connectionId: cursor.key, connectionData: cursor.value });
        cursor = await cursor.continue();
    }

    await tx.done;
    return result;
}

export async function syncDbShape({ event }: { event: ShapeEvent }) {
    if (typeof window === "undefined") return;
    if (NoBackup.has(event.shapeData.className)) return;

    const db = await getDB();

    if (event.type === "DELETE") {
        await db.delete("shapes", event.shapeId);

        if (Array.isArray(event.shapeData.attrs.childId)) {
            for (const shapeId of event.shapeData.attrs.childId) {
                await db.delete("shapes", shapeId);
            }
        }
    } else {
        await db.put("shapes", event.shapeData, event.shapeId);

        if (Array.isArray(event.childData)) {
            for (const shapeData of event.childData) {
                const shapeId = shapeData.attrs.id as string;
                await db.put("shapes", shapeData, shapeId);
            }
        }
    }
}

export async function syncDbConnection({ event }: { event: ConnectionEvent }) {
    if (typeof window === "undefined") return;

    const db = await getDB();

    if (event.type === "DELETE") {
        await db.delete("connections", event.connectionId);
    } else {
        await db.put("connections", event.connectionData, event.connectionId);
    }
}

export async function resetDatabase() {
    if (typeof window === "undefined") return;

    const db = await getDB();
    await db.clear("shapes");
    await db.clear("connections");
}

export async function delAllConnection() {
    if (typeof window === "undefined") return;
    return (await getDB()).clear("connections");
}
