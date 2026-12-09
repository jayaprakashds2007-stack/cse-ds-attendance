import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { Button } from './ui';

interface ConfirmOptions {
  title: string;
  message?: string;
  confirmText?: string;
  cancelText?: string | null;
  destructive?: boolean;
}

type ConfirmFn = (o: ConfirmOptions) => Promise<boolean>;

const DialogContext = createContext<{ confirm: ConfirmFn; alert: (title: string, message?: string) => Promise<void> } | null>(
  null,
);

/** Cross-platform confirm/alert dialogs (React Native's Alert does nothing on web). */
export function DialogProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);

  const confirm = useCallback<ConfirmFn>(
    (o) =>
      new Promise<boolean>((resolve) => {
        resolver.current = resolve;
        setOpts(o);
      }),
    [],
  );
  const alert = useCallback(
    async (title: string, message?: string) => {
      await confirm({ title, message, confirmText: 'OK', cancelText: null });
    },
    [confirm],
  );

  const close = (v: boolean) => {
    resolver.current?.(v);
    resolver.current = null;
    setOpts(null);
  };

  return (
    <DialogContext.Provider value={{ confirm, alert }}>
      {children}
      <Modal visible={!!opts} transparent animationType="fade" onRequestClose={() => close(false)}>
        <View style={styles.backdrop}>
          <View style={styles.box}>
            <Text style={styles.title}>{opts?.title}</Text>
            {opts?.message ? <Text style={styles.message}>{opts.message}</Text> : null}
            <View style={styles.actions}>
              {opts?.cancelText !== null ? (
                <Button
                  label={opts?.cancelText ?? 'Cancel'}
                  variant="outline"
                  onPress={() => close(false)}
                  style={{ flex: 1 }}
                />
              ) : null}
              <Button
                label={opts?.confirmText ?? 'OK'}
                variant={opts?.destructive ? 'danger' : 'primary'}
                onPress={() => close(true)}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('useDialog must be used inside DialogProvider');
  return ctx;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17,24,39,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  box: { width: '100%', maxWidth: 380, backgroundColor: colors.card, borderRadius: 20, padding: 20 },
  title: { fontSize: 18, fontWeight: '800', color: colors.text },
  message: { fontSize: 15, color: colors.muted, marginTop: 8, lineHeight: 21 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 20 },
});
