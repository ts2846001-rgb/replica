'use client';

import { View, Text, Pressable, Animated, ViewStyle, TextStyle } from 'react-native';
import { useState, useEffect, useRef, createContext, useContext, ReactNode } from 'react';
import { Icons } from './Icon';
import { Button } from './Button';

interface Toast {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message?: string;
  action?: { label: string; onPress: () => void };
  duration?: number; // ms, 0 = persistent
  dismissible?: boolean;
}

interface ToastContextValue {
  show: (toast: Omit<Toast, 'id'>) => string;
  hide: (id: string) => void;
  hideAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const show = (toast: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).slice(2);
    const newToast = { ...toast, id, duration: toast.duration ?? 5000, dismissible: toast.dismissible ?? true };
    setToasts((prev) => [...prev, newToast]);
    return id;
  };

  const hide = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const hideAll = () => setToasts([]);

  // Auto-dismiss timers
  useEffect(() => {
    const timers = toasts
      .filter((t) => t.duration && t.duration > 0)
      .map((t) => setTimeout(() => hide(t.id), t.duration));
    return () => timers.forEach(clearTimeout);
  }, [toasts]);

  return (
    <ToastContext.Provider value={{ show, hide, hideAll }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={hide} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

function ToastContainer({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }) {
  if (toasts.length === 0) return null;

  return (
    <View style="fixed bottom-6 left-4 right-4 z-toast flex-col gap-3 pointer-events-none">
      {toasts.map((toast) => (
        <AnimatedToast key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </View>
  );
}

function AnimatedToast({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const anim = useRef(new Animated.Value(0)).current;
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [anim]);

  const dismiss = () => {
    if (exiting) return;
    setExiting(true);
    Animated.timing(anim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onDismiss(toast.id);
    });
  };

  const typeStyles = {
    info: 'bg-surface-primary border-border-primary',
    success: 'bg-success-subtle border-success-primary',
    warning: 'bg-warning-subtle border-warning-primary',
    error: 'bg-danger-subtle border-danger-primary',
  };

  const iconMap = {
    info: Icons.Info,
    success: Icons.CheckCircle,
    warning: Icons.AlertTriangle,
    error: Icons.AlertCircle,
  };

  return (
    <Animated.View
      style={[
        'flex-row items-start gap-3 p-4 rounded-lg border shadow-toast',
        typeStyles[toast.type],
        { transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [50, 0] }) }, { opacity: anim }] },
        { pointerEvents: 'auto' },
      ]}
    >
      <iconMap[toast.type] size="lg" color={`var(--color-${toast.type}-primary)`} style={{ marginTop: 2 }} />
      <View style="flex-1 min-w-0">
        <Text style="text-title-md text-text-primary">{toast.title}</Text>
        {toast.message && <Text style="text-body-sm text-text-secondary mt-1">{toast.message}</Text>}
        {toast.action && (
          <Button
            variant="ghost"
            size="sm"
            onPress={() => {
              toast.action.onPress();
              if (toast.dismissible) dismiss();
            }}
            style={{ marginTop: 8 }}
          >
            {toast.action.label}
          </Button>
        )}
      </View>
      {toast.dismissible && (
        <Pressable onPress={dismiss} style="p-1 -m-1" accessibilityLabel="Dismiss">
          <Icons.Close size="md" color="var(--color-icon-tertiary)" />
        </Pressable>
      )}
    </Animated.View>
  );
}

// Convenience hooks
export function useToastHelpers() {
  const { show } = useToast();

  return {
    info: (title: string, message?: string, action?: Toast['action']) => show({ type: 'info', title, message, action }),
    success: (title: string, message?: string, action?: Toast['action']) => show({ type: 'success', title, message, action }),
    warning: (title: string, message?: string, action?: Toast['action']) => show({ type: 'warning', title, message, action }),
    error: (title: string, message?: string, action?: Toast['action']) => show({ type: 'error', title, message, action }),
    dismiss: (id: string) => {},
  };
}