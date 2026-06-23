import { useCallback, useEffect, useRef } from 'react';
import {
    Toaster,
    useToastController,
    useId,
    Toast,
    ToastTitle,
    ToastBody,
    ToastFooter,
    Button,
    Link,
} from '@fluentui/react-components';

import { checkForUpdate, downloadUpdate, installUpdate, relaunchApp, closeUpdate } from './updater';
import type { Update } from './updater';

const TOAST_ID = 'traverse-update-ready';

export function UpdateNotifier() {
    const toasterId = useId('update-toaster');
    const { dispatchToast, dismissToast } = useToastController(toasterId);
    const pendingUpdate = useRef<Update | null>(null);

    const handleRestart = useCallback(async () => {
        const update = pendingUpdate.current;
        try {
            if (update) {
                await installUpdate(update);
            }
            await relaunchApp();
        } catch (err) {
            console.error('Update install failed:', err);
        }
    }, []);

    const handleDismiss = useCallback(() => {
        dismissToast(TOAST_ID);
    }, [dismissToast]);

    useEffect(() => {
        let cancelled = false;

        async function run() {
            const update = await checkForUpdate();
            if (!update) {
                return;
            }
            if (cancelled) {
                await closeUpdate(update);
                return;
            }

            try {
                // Download (but do NOT install) in the background. Installing is
                // deferred to the user's explicit "Restart & Update" click, since
                // on Windows/Linux installing exits the app immediately.
                await downloadUpdate(update);
            } catch (err) {
                console.error('Update download failed:', err);
                await closeUpdate(update);
                return;
            }

            if (cancelled) {
                await closeUpdate(update);
                return;
            }

            pendingUpdate.current = update;

            dispatchToast(
                <Toast>
                    <ToastTitle>Update ready</ToastTitle>
                    <ToastBody>
                        Traverse v{update.version} has been downloaded. Restart to finish updating.
                    </ToastBody>
                    <ToastFooter>
                        <Button appearance="primary" size="small" onClick={handleRestart}>
                            Restart &amp; Update
                        </Button>
                        <Link onClick={handleDismiss}>Later</Link>
                    </ToastFooter>
                </Toast>,
                { toastId: TOAST_ID, intent: 'info', timeout: -1 },
            );
        }

        void run();

        return () => {
            cancelled = true;
        };
    }, [dispatchToast, handleRestart, handleDismiss]);

    return <Toaster toasterId={toasterId} position="bottom-end" />;
}
