import type { SocialPost } from '@/application';
import { useEffect, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { PrimaryButton } from './ui';
import { Copy } from './feature-ui';
import { useApplication } from '../providers/application-provider';
export function PostMedia({ attachments }: { attachments: SocialPost['attachments'] }) {
  const { ownerApplications } = useApplication();
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    void Promise.all(
      (attachments ?? []).map(async (a) => [
        a.storageKey,
        await ownerApplications.resolveFileUrl(a.storageKey).catch(() => ''),
      ]),
    ).then((v) => {
      if (active) setUrls(Object.fromEntries(v));
    });
    return () => {
      active = false;
    };
  }, [attachments, ownerApplications]);
  return (
    <View style={{ gap: 10 }}>
      {attachments
        ?.slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((a) => {
          const url = urls[a.storageKey];
          return !url ? (
            <Copy key={a.storageKey}>Đang tải tệp đính kèm...</Copy>
          ) : a.type === 'IMAGE' ? (
            <Image
              key={a.storageKey}
              source={{ uri: url }}
              style={{ width: '100%', height: 230, borderRadius: 12 }}
              resizeMode="contain"
            />
          ) : (
            <PrimaryButton
              key={a.storageKey}
              label={a.type === 'VIDEO' ? 'Xem video' : 'Mở tệp đính kèm'}
              variant="secondary"
              onPress={() => void Linking.openURL(url)}
            />
          );
        })}
    </View>
  );
}
