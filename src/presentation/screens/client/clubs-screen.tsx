import type { ClubDraft } from '@/application';
import { FormField, SegmentedControl, PrimaryButton } from '../../components/ui';
import { sportOptions, useAction, Title } from '../../components/feature-ui';
import { ProvinceField } from '../../components/province-field';
import { Image } from 'react-native';
import { useApplication } from '../../providers/application-provider';
export function ClubForm({
  draft,
  onChange,
  allowBanner = false,
}: {
  draft: ClubDraft;
  onChange: (draft: ClubDraft) => void;
  allowBanner?: boolean;
}) {
  const { social } = useApplication();
  const { run, busy } = useAction();
  return (
    <>
      {(allowBanner ? (['logoUrl', 'bannerUrl'] as const) : (['logoUrl'] as const)).map((key) => (
        <CardImageField
          key={key}
          value={draft[key]}
          label={key === 'logoUrl' ? 'Ảnh đại diện CLB' : 'Ảnh bìa CLB'}
          busy={busy}
          onPick={() =>
            void run(async () => {
              const media = await social.attachImage(
                key === 'logoUrl' ? 'clubs/logos' : 'clubs/banners',
              );
              if (media)
                onChange({
                  ...draft,
                  [key]: await social.workspace.resolveMedia(media.storageKey),
                });
            })
          }
        />
      ))}
      <FormField
        label="Tên CLB"
        value={draft.name}
        onChangeText={(name) => onChange({ ...draft, name })}
      />
      <FormField
        label="Mô tả"
        value={draft.description ?? ''}
        onChangeText={(description) => onChange({ ...draft, description })}
        multiline
      />
      <Title>Môn thể thao</Title>
      <SegmentedControl
        value={draft.sportType}
        options={sportOptions}
        onChange={(sportType) => onChange({ ...draft, sportType })}
      />
      <ProvinceField
        value={draft.city ?? ''}
        onChange={(city) => onChange({ ...draft, city })}
        optional={false}
      />
      <FormField
        label="Địa điểm hiển thị"
        value={draft.location ?? ''}
        onChangeText={(location) => onChange({ ...draft, location })}
      />
      <FormField
        label="Nhãn (phân cách dấu phẩy)"
        value={draft.tags.join(', ')}
        onChangeText={(text) => onChange({ ...draft, tags: text.split(',').map((t) => t.trim()) })}
      />
      <Title>Quyền riêng tư</Title>
      <SegmentedControl
        value={draft.privacy}
        onChange={(privacy) => onChange({ ...draft, privacy })}
        options={[
          { value: 'PUBLIC', label: 'Công khai' },
          { value: 'PRIVATE', label: 'Riêng tư' },
        ]}
      />
      <Title>Cách tham gia CLB</Title>
      <SegmentedControl
        value={draft.approvalMode}
        onChange={(approvalMode) => onChange({ ...draft, approvalMode })}
        options={[
          { value: 'AUTO', label: 'Tham gia trực tiếp' },
          { value: 'MANUAL', label: 'Cần duyệt' },
        ]}
      />
    </>
  );
}

function CardImageField({
  value,
  label,
  busy,
  onPick,
}: {
  value?: string;
  label: string;
  busy: boolean;
  onPick: () => void;
}) {
  return (
    <>
      {value ? (
        <Image source={{ uri: value }} style={{ height: 120, width: '100%', borderRadius: 12 }} />
      ) : null}
      <PrimaryButton label={label} variant="secondary" disabled={busy} onPress={onPick} />
    </>
  );
}
