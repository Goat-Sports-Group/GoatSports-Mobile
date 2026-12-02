import { fonts, radius } from '@/presentation/theme/theme';
import { createContext, type PropsWithChildren, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';

type ToastType = 'success' | 'error' | 'info';

interface ToastContextValue {
  showToast(message: string, type?: ToastType): void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: PropsWithChildren) {
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ message, type });
    Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    timer.current = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setToast(null));
    }, 3200);
  }, [opacity]);

  const value = useMemo(() => ({ showToast }), [showToast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toast,
            toast.type === 'success' && styles.success,
            toast.type === 'error' && styles.error,
            { opacity, transform: [{ translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] },
          ]}>
          <Text style={styles.toastText}>{toast.message}</Text>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error('ToastProvider is missing.');
  return value;
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    bottom: 32,
    zIndex: 100,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 13,
    backgroundColor: '#1F4D6B',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 7,
  },
  success: { backgroundColor: '#087A52' },
  error: { backgroundColor: '#B63140' },
  toastText: { color: '#FFFFFF', fontFamily: fonts.semibold, fontSize: 13, lineHeight: 19, textAlign: 'center' },
});
