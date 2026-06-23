import { useState, useEffect, useCallback } from 'react';
import {
    Button,
    makeStyles,
    tokens,
    Subtitle2,
    Body1,
    Card,
    CardHeader,
    Badge,
    Spinner,
} from '@fluentui/react-components';
import { ArrowDownload24Regular, ArrowClockwise24Regular } from '@fluentui/react-icons';
import { getVersion } from '@tauri-apps/api/app';

import { checkForUpdate, downloadUpdate, installUpdate, relaunchApp } from './updater';
import type { Update } from './updater';

type UpdateState =
    | { status: 'idle' }
    | { status: 'checking' }
    | { status: 'up-to-date' }
    | { status: 'available'; version: string; update: Update }
    | { status: 'downloading' }
    | { status: 'ready'; update: Update }
    | { status: 'error'; message: string };

const useStyles = makeStyles({
    card: {
        width: '100%',
    },
    description: {
        color: tokens.colorNeutralForeground2,
        marginBottom: '12px',
    },
    row: {
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
    },
});

const header = <Subtitle2>Updates</Subtitle2>;
const checkIcon = <ArrowClockwise24Regular />;
const downloadIcon = <ArrowDownload24Regular />;

export function SettingsUpdate() {
    const styles = useStyles();
    const [state, setState] = useState<UpdateState>({ status: 'idle' });
    const [currentVersion, setCurrentVersion] = useState<string>('');

    useEffect(() => {
        void getVersion().then(setCurrentVersion).catch(() => setCurrentVersion(''));
    }, []);

    const handleCheck = useCallback(async () => {
        setState({ status: 'checking' });
        try {
            const update = await checkForUpdate();
            if (update) {
                setState({ status: 'available', version: update.version, update });
            } else {
                setState({ status: 'up-to-date' });
            }
        } catch (err) {
            setState({ status: 'error', message: String(err) });
        }
    }, []);

    const handleDownload = useCallback(async () => {
        if (state.status !== 'available') {
            return;
        }
        const { update } = state;
        setState({ status: 'downloading' });
        try {
            await downloadUpdate(update);
            setState({ status: 'ready', update });
        } catch (err) {
            setState({ status: 'error', message: String(err) });
        }
    }, [state]);

    const handleRestart = useCallback(async () => {
        if (state.status !== 'ready') {
            return;
        }
        try {
            await installUpdate(state.update);
            await relaunchApp();
        } catch (err) {
            setState({ status: 'error', message: String(err) });
        }
    }, [state]);

    useEffect(() => {
        void handleCheck();
    }, [handleCheck]);

    return (
        <Card className={styles.card}>
            <CardHeader header={header} />
            <Body1 className={styles.description}>
                Current version: {currentVersion || '—'}
            </Body1>
            <div className={styles.row}>
                {state.status === 'idle' && (
                    <Button appearance="subtle" icon={checkIcon} onClick={handleCheck}>
                        Check for Updates
                    </Button>
                )}
                {state.status === 'checking' && (
                    <Spinner size="tiny" label="Checking for updates…" />
                )}
                {state.status === 'up-to-date' && (
                    <>
                        <Badge appearance="filled" color="success">Up to date</Badge>
                        <Button appearance="subtle" icon={checkIcon} onClick={handleCheck} size="small">
                            Check Again
                        </Button>
                    </>
                )}
                {state.status === 'available' && (
                    <>
                        <Badge appearance="filled" color="informative">v{state.version} available</Badge>
                        <Button appearance="primary" icon={downloadIcon} onClick={handleDownload}>
                            Download Update
                        </Button>
                    </>
                )}
                {state.status === 'downloading' && (
                    <Spinner size="tiny" label="Downloading update…" />
                )}
                {state.status === 'ready' && (
                    <>
                        <Badge appearance="filled" color="success">Update downloaded</Badge>
                        <Button appearance="primary" icon={checkIcon} onClick={handleRestart}>
                            Restart &amp; Update
                        </Button>
                    </>
                )}
                {state.status === 'error' && (
                    <>
                        <Body1>Update check unavailable</Body1>
                        <Button appearance="subtle" icon={checkIcon} onClick={handleCheck} size="small">
                            Retry
                        </Button>
                    </>
                )}
            </div>
        </Card>
    );
}
