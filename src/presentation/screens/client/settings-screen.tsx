import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Switch, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Gender } from '@/application';
import {
  Avatar,
  Card,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { Copy, useFeatureStyles, useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { RemoteState, useRemote } from '../../components/remote-data';
import { formatDate } from '../../utils/formatters';
import { AccountDeletion } from '../../components/account-deletion';

function PersonalizationSettings() {
  const featureStyles = useFeatureStyles();

  const { operations } = useApplication();
  const { busy, run } = useAction();
  const remote = useRemote(useCallback(() => operations.workspace.personalization(), [operations]));
  return (
    <Card style={featureStyles.card}>
      <Copy>Gợi ý sân theo hoạt động</Copy>
      <Copy>
        Cho phép dùng lịch sử xem và đặt sân để gợi ý. Tắt sẽ xóa lịch sử hoạt động đã lưu cho gợi
        ý.
      </Copy>
      <RemoteState remote={remote}>
        <Switch
          accessibilityLabel="Gợi ý theo hoạt động"
          value={remote.data?.enabled ?? false}
          disabled={busy || !remote.data}
          onValueChange={(enabled) =>
            void run(
              async () => {
                await operations.workspace.setPersonalization(enabled);
                await remote.reload();
              },
              enabled
                ? 'Đã bật gợi ý theo hoạt động.'
                : 'Đã tắt và xóa lịch sử hoạt động dùng cho gợi ý.',
            )
          }
        />
      </RemoteState>
    </Card>
  );
}

export function SettingsScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { users, clientFeatures, session, auth } = useApplication();
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  const { user } = useSession();
  const { busy, run } = useAction();
  const tab = params.tab === 'security' ? 'security' : 'personal';
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [gender, setGender] = useState<string>('OTHER');
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [create, setCreate] = useState(false);
  useEffect(() => {
    if (user) {
      setName(user.fullName);
      setUsername(user.username);
      setPhone(user.phone ?? '');
      setCountry(user.country ?? '');
      setGender(user.gender ?? 'OTHER');
      setCreate(user.hasPassword === false);
    }
  }, [user]);
  if (!user) return null;
  return (
    <Screen>
      <PageHeader
        title={tab === 'security' ? 'Đăng nhập & bảo mật' : 'Hồ sơ cá nhân'}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/player/profile'))}
      />
      {tab === 'security' ? <PersonalizationSettings /> : null}
      {tab === 'personal' ? (
        <>
          <View style={{ alignItems: 'center' }}>
            <Avatar
              uri={avatarPreview ?? users.getAvatarUrl(user)}
              name={user.fullName}
              size={88}
            />
          </View>
          <PrimaryButton
            label="Đổi ảnh đại diện"
            variant="secondary"
            loading={busy}
            onPress={() =>
              void run(async () => {
                const asset = await users.pickAvatar();
                if (asset) {
                  setAvatarPreview(asset.uri);
                  try {
                    await users.uploadAvatar(user.userId, asset);
                    const refreshed = await auth.getCurrentUser();
                    const url = users.getAvatarUrl(refreshed);
                    for (let attempt = 0; url && attempt < 6 && active.current; attempt++) {
                      if (await Image.prefetch(url).catch(() => false)) break;
                      if (attempt < 5) await new Promise((resolve) => setTimeout(resolve, 1500));
                    }
                    if (active.current) await session.reload();
                  } finally {
                    if (active.current) setAvatarPreview(null);
                  }
                }
              }, 'Đã cập nhật ảnh.')
            }
          />
          <Card style={featureStyles.card}>
            <Copy>Email: {user.email}</Copy>
            <Copy>Tham gia từ: {formatDate(user.createdAt)}</Copy>
          </Card>
          <Card style={featureStyles.card}>
            <FormField label="Họ tên" value={name} onChangeText={setName} />
            <FormField
              label="Tên đăng nhập"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
            />
            <FormField
              label="Số điện thoại"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
            <FormField label="Quốc gia" value={country} onChangeText={setCountry} />
            <SegmentedControl
              value={gender}
              onChange={setGender}
              options={[
                { value: Gender.MALE, label: 'Nam' },
                { value: Gender.FEMALE, label: 'Nữ' },
                { value: Gender.OTHER, label: 'Khác' },
              ]}
            />
            <PrimaryButton
              label="Lưu thông tin"
              loading={busy}
              onPress={() =>
                void run(async () => {
                  await users.updateUser(user.userId, {
                    username,
                    fullName: name,
                    phone,
                    country,
                    gender,
                  });
                  await session.reload();
                }, 'Đã lưu hồ sơ.')
              }
            />
          </Card>
        </>
      ) : (
        <Card style={featureStyles.card}>
          {user.hasPassword === undefined ? (
            <View>
              <Copy>Tài khoản chỉ đăng nhập qua Google và chưa có mật khẩu</Copy>
              <Switch value={create} onValueChange={setCreate} />
            </View>
          ) : null}
          {!create ? (
            <FormField
              label="Mật khẩu hiện tại"
              value={current}
              onChangeText={setCurrent}
              secureTextEntry
            />
          ) : null}
          <FormField
            label="Mật khẩu mới"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            helper="Ít nhất 8 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt."
          />
          <FormField
            label="Xác nhận mật khẩu"
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
          />
          <PrimaryButton
            label={create ? 'Tạo mật khẩu' : 'Đổi mật khẩu'}
            loading={busy}
            disabled={!create && !current}
            onPress={() =>
              void run(async () => {
                await clientFeatures.changePassword(
                  password,
                  confirm,
                  create ? undefined : current,
                );
                setCurrent('');
                setPassword('');
                setConfirm('');
              }, 'Đã cập nhật mật khẩu.')
            }
          />
        </Card>
      )}
      {tab === 'security' ? <AccountDeletion /> : null}
    </Screen>
  );
}
