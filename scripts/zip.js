/**
 * Packs a folder into a .zip file: its files at the root of the archive (index.html, res/...),
 * as game platforms expect an upload to be. Plain Node (zlib), no zip tool or package needed.
 *
 *   await zipFolder("dist/build", "dist/Lines 98[Base].zip");
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { crc32, deflateRawSync } from "node:zlib";

const DEFLATE = 8;
const STORE = 0;
// "Made by" / "needed to extract" version 2.0; bit 11 of the flags: names are UTF-8.
const ZIP_VERSION = 20;
const UTF8_NAMES = 1 << 11;

/** Every file under `folder`, as paths relative to it with "/" separators, sorted. */
function listFiles(folder, prefix = "") {
    return readdirSync(path.join(folder, prefix), { withFileTypes: true })
        .sort((first, second) => first.name.localeCompare(second.name))
        .flatMap((entry) => {
            const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
            return entry.isDirectory() ? listFiles(folder, relative) : [relative];
        });
}

/** Date and time in the MS-DOS format zip headers use. */
function dosDateTime(date) {
    const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
    const day = ((Math.max(date.getFullYear(), 1980) - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
    return { time, day };
}

/** Writes `folder`'s files into the zip file `target` (replaced if it exists). */
export function zipFolder(folder, target) {
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const name of listFiles(folder)) {
        const file = path.join(folder, name);
        const content = readFileSync(file);
        const deflated = deflateRawSync(content, { level: 9 });
        // Already compressed files (png, mp3, ...) may not get smaller: those are stored as they are.
        const method = deflated.length < content.length ? DEFLATE : STORE;
        const data = method === DEFLATE ? deflated : content;
        const nameBytes = Buffer.from(name, "utf-8");
        const { time, day } = dosDateTime(statSync(file).mtime);
        const checksum = crc32(content);

        const local = Buffer.alloc(30);
        local.writeUInt32LE(0x04034b50, 0);
        local.writeUInt16LE(ZIP_VERSION, 4);
        local.writeUInt16LE(UTF8_NAMES, 6);
        local.writeUInt16LE(method, 8);
        local.writeUInt16LE(time, 10);
        local.writeUInt16LE(day, 12);
        local.writeUInt32LE(checksum, 14);
        local.writeUInt32LE(data.length, 18);
        local.writeUInt32LE(content.length, 22);
        local.writeUInt16LE(nameBytes.length, 26);
        local.writeUInt16LE(0, 28);

        const central = Buffer.alloc(46);
        central.writeUInt32LE(0x02014b50, 0);
        central.writeUInt16LE(ZIP_VERSION, 4);
        central.writeUInt16LE(ZIP_VERSION, 6);
        central.writeUInt16LE(UTF8_NAMES, 8);
        central.writeUInt16LE(method, 10);
        central.writeUInt16LE(time, 12);
        central.writeUInt16LE(day, 14);
        central.writeUInt32LE(checksum, 16);
        central.writeUInt32LE(data.length, 20);
        central.writeUInt32LE(content.length, 24);
        central.writeUInt16LE(nameBytes.length, 28);
        // Extra field, comment, disk number, internal and external attributes: none.
        central.writeUInt32LE(offset, 42);

        localParts.push(local, nameBytes, data);
        centralParts.push(central, nameBytes);
        offset += local.length + nameBytes.length + data.length;
    }

    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const count = centralParts.length / 2;
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(count, 8);
    end.writeUInt16LE(count, 10);
    end.writeUInt32LE(centralSize, 12);
    end.writeUInt32LE(offset, 16);

    writeFileSync(target, Buffer.concat([...localParts, ...centralParts, end]));
    return count;
}
