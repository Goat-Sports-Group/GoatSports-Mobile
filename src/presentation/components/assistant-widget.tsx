import { useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AssistantScreen } from '../screens/client/assistant-screen';
import { AssistantLauncher } from './assistant-window';

export function AssistantWidget() {
  const path = usePathname();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setOpen(false);
  }, [path]);
  const hasTabs = /^\/player\/(home|venues|community|bookings|profile|notifications)$/.test(path);
  const hasBookingFooter = /^\/player\/venues\/[^/]+$/.test(path);
  const hasChatComposer = /^\/player\/chat\/[^/]+$/.test(path);
  const bottom = insets.bottom + (hasTabs ? 80 : 16);
  const visible = path !== '/player/assistant' && !hasBookingFooter && !hasChatComposer;
  const collapse = () => {
    Keyboard.dismiss();
    setOpen(false);
  };
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 20 }}
    >
      {visible && !open ? (
        <AssistantLauncher bottom={bottom} onPress={() => setOpen(true)} />
      ) : null}
      <AssistantScreen
        floating
        visible={visible && open}
        bottomOffset={bottom}
        onMinimize={collapse}
        onClose={collapse}
      />
    </View>
  );
}
