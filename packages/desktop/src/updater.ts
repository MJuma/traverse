import { check } from '@tauri-apps/plugin-updater';
import type { Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';

export type { Update };

export async function checkForUpdate(): Promise<Update | null> {
    try {
        return await check();
    } catch (err) {
        console.error('Update check failed:', err);
        return null;
    }
}

export async function downloadUpdate(update: Update): Promise<void> {
    await update.download();
}

export async function installUpdate(update: Update): Promise<void> {
    await update.install();
}

export async function relaunchApp(): Promise<void> {
    await relaunch();
}

export async function closeUpdate(update: Update): Promise<void> {
    try {
        await update.close();
    } catch (err) {
        console.error('Failed to release update handle:', err);
    }
}
