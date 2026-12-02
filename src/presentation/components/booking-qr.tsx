import { useRef } from 'react';
import { Image, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useApplication } from '../providers/application-provider';
import { useAction } from './feature-ui';
import { PrimaryButton } from './ui';
interface QrRef {
  toDataURL(callback: (data: string) => void): void;
}
export function BookingQr({
  value,
  code,
  showSaveAction = true,
  size = 220,
}: {
  value: string;
  code: string;
  showSaveAction?: boolean;
  size?: number;
}) {
  const ref = useRef<QrRef | null>(null);
  const { clientFeatures } = useApplication();
  const { busy, run } = useAction();
  const encoded = value.startsWith('data:image/');
  const save = () =>
    run(async () => {
      const base64 = encoded
        ? value.split(',')[1]
        : await new Promise<string>((resolve, reject) => {
            if (!ref.current) {
              reject(new Error('QR chưa sẵn sàng.'));
              return;
            }
            ref.current.toDataURL(resolve);
          });
      const bytes = Uint8Array.from(globalThis.atob(base64), (char) => char.charCodeAt(0));
      await clientFeatures.saveQr(bytes, `ticket-${code}`);
    });
  return (
    <View style={{ alignItems: 'center', gap: 16, paddingVertical: 10 }}>
      {encoded ? (
        <Image source={{ uri: value }} style={{ width: size, height: size }} />
      ) : (
        <QRCode
          value={value}
          size={size - 10}
          quietZone={12}
          getRef={(node) => {
            ref.current = node;
          }}
        />
      )}
      {showSaveAction ? (
        <PrimaryButton
          label="Lưu / chia sẻ QR"
          variant="secondary"
          loading={busy}
          onPress={() => void save()}
        />
      ) : null}
    </View>
  );
}
