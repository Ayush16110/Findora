import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PUBLIC_DIR = fileURLToPath(new URL('../../public', import.meta.url));
export const ITEMS_UPLOAD_DIR = path.join(PUBLIC_DIR, 'uploads', 'items');
const ITEM_URL_PREFIX = '/uploads/items/';

export async function saveItemImage(buffer, extension) {
    await fs.mkdir(ITEMS_UPLOAD_DIR, { recursive: true });
    const filename = `${crypto.randomUUID()}.${extension}`;
    const filePath = path.join(ITEMS_UPLOAD_DIR, filename);
    await fs.writeFile(filePath, buffer);
    return `${ITEM_URL_PREFIX}${filename}`;
}

export async function deleteItemImage(imageUrl) {
    if (typeof imageUrl !== 'string' || !imageUrl.startsWith(ITEM_URL_PREFIX)) {
        return;
    }

    const filename = path.basename(imageUrl);
    if (!filename || filename === '.gitkeep' || imageUrl !== `${ITEM_URL_PREFIX}${filename}`) {
        return;
    }

    const filePath = path.join(ITEMS_UPLOAD_DIR, filename);
    await fs.unlink(filePath).catch(() => {});
}
