import { openDB } from "idb";
import type { IDBPDatabase } from "idb";
import { NoBackup } from "@/constants/config";

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
    // Only initialize in browser environment
    if (typeof window === "undefined") {
        throw new Error("IndexedDB is only available in the browser");
    }

    if (!dbPromise) {
        dbPromise = openDB("clicklio", 1, {
            upgrade(db) {
                db.createObjectStore("shapes");
            },
        });
    }
    return dbPromise;
}

export async function getAllShape() {
    if (typeof window === "undefined") return [];
    return (await getDB()).getAll("shapes");
}

export async function getAllShapeWithKey() {
    if (typeof window === "undefined") return [];

    const db = await getDB();
    const tx = db.transaction("shapes", "readonly");
    const store = tx.objectStore("shapes");

    const result: Array<{ shapeId: IDBValidKey; shapeData: any }> = [];
    let cursor = await store.openCursor();

    while (cursor) {
        result.push({ shapeId: cursor.key, shapeData: cursor.value });
        cursor = await cursor.continue();
    }

    await tx.done;
    return result;
}

export async function getShape(key: string) {
    if (typeof window === "undefined") return null;
    return (await getDB()).get("shapes", key);
}

export async function setShape(key: string, val: any) {
    if (typeof window === "undefined" || NoBackup.includes(val.className)) return;
    return (await getDB()).put("shapes", val, key);
}

export async function delShape(key: string) {
    if (typeof window === "undefined") return;
    return (await getDB()).delete("shapes", key);
}

export async function delAllShape() {
    if (typeof window === "undefined") return;
    return (await getDB()).clear("shapes");
}
