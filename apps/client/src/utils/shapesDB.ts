import { openDB } from "idb";

const dbPromise = openDB("clicklio", 1, {
    upgrade(db) {
        db.createObjectStore("shapes");
    },
});

export async function getAllShapes() {
    return (await dbPromise).getAll("shapes");
}
export async function getAllShapesWithKey() {
    const db = await dbPromise;
    const tx = db.transaction("shapes", "readonly");
    const store = tx.objectStore("shapes");

    let result: { shapeId: IDBValidKey; shapeData: any }[] = [];
    let cursor = await store.openCursor();

    while (cursor) {
        result.push({ shapeId: cursor.key, shapeData: cursor.value });
        cursor = await cursor.continue();
    }

    await tx.done;
    return result;
}
export async function getShape(key: string) {
    return (await dbPromise).get("shapes", key);
}
export async function setShape(key: string, val: string) {
    return (await dbPromise).put("shapes", val, key);
}
export async function delShape(key: string) {
    return (await dbPromise).delete("shapes", key);
}
export async function delAllShapes() {
    return (await dbPromise).clear("shapes");
}
