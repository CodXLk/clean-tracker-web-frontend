// Server-only: reads the public folder from disk. Never import from a "use client" component.
import { readdir, stat } from "node:fs/promises";
import path from "node:path";

const IMAGE_FILE = /\.(jpe?g|png|webp|avif)$/i;

export interface PublicImage {
    /** File name without its extension. */
    name: string;
    src: string;
}

/**
 * Images in a /public folder, in natural file-name order.
 *
 * Optimised images are cached by URL, so a photo replaced under the same name would keep showing the old one.
 * Versioning by save time and size gives a replaced file a new URL. A folder used here must be listed in
 * `images.localPatterns` in next.config.ts, because query strings are blocked by default.
 */
export async function listPublicImages(folder: string): Promise<PublicImage[]> {
    const dir = path.join(process.cwd(), "public", folder);
    try {
        const files = (await readdir(dir)).filter((file) => IMAGE_FILE.test(file));
        files.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
        return await Promise.all(
            files.map(async (file) => {
                const { mtimeMs, size } = await stat(path.join(dir, file));
                const version = `${Math.round(mtimeMs).toString(36)}-${size.toString(36)}`;
                return { name: file.replace(/\.[^.]+$/, ""), src: `/${folder}/${encodeURIComponent(file)}?v=${version}` };
            }),
        );
    } catch {
        return [];
    }
}
