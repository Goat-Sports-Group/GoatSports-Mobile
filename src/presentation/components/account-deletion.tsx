import { useRef, useState } from 'react';
import { useRouter, type Href } from 'expo-router';
import { deletionBlocker, getErrorMessage } from '@/application';
import { useApplication } from '../providers/application-provider';
import { useToast } from '../providers/toast-provider';
import { formatDate } from '../utils/formatters';
import { ModalPanel } from './modal-panel';
import { Card, FormField, PrimaryButton } from './ui';
import { Copy, Title } from './feature-ui';

export function AccountDeletion() {
  const { users, session } = useApplication();
  const { showToast } = useToast();
  const router = useRouter();
  const [step, setStep] = useState<
    'closed' | 'checking' | 'failed' | 'blocked' | 'confirm' | 'code'
  >('closed');
  const [blockers, setBlockers] = useState<string[]>([]);
  const [code, setCode] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const perform = async (action: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <>
      <Card>
        <Title>Xóa tài khoản</Title>
        <Copy>Yêu cầu xóa dữ liệu tài khoản. Bạn có 30 ngày để đổi ý bằng cách đăng nhập lại.</Copy>
        <PrimaryButton
          label="Yêu cầu xóa tài khoản"
          variant="danger"
          onPress={() =>
            void perform(async () => {
              setStep('checking');
              setCode('');
              setConfirmation('');
              try {
                const codes = await users.getDeletionBlockers();
                setBlockers(codes);
                setStep(codes.length ? 'blocked' : 'confirm');
              } catch (cause) {
                setStep('failed');
                throw cause;
              }
            })
          }
        />
      </Card>
      <ModalPanel
        visible={step !== 'closed'}
        title="Xóa tài khoản"
        onClose={() => {
          if (!busy) setStep('closed');
        }}
      >
        {error ? <Copy>{error}</Copy> : null}
        {step === 'checking' ? <Copy>Đang kiểm tra các việc còn dang dở…</Copy> : null}
        {step === 'blocked' ? (
          <>
            <Copy>Hoàn tất các việc sau trước khi xóa tài khoản:</Copy>
            {blockers.map((code) => {
              const blocker = deletionBlocker(code);
              return (
                <Card key={code}>
                  <Copy>{blocker.text}</Copy>
                  {blocker.route ? (
                    <PrimaryButton
                      label={blocker.label!}
                      variant="secondary"
                      onPress={() => {
                        setStep('closed');
                        router.push(blocker.route as Href);
                      }}
                    />
                  ) : null}
                </Card>
              );
            })}
          </>
        ) : null}
        {step === 'confirm' || step === 'code' ? (
          <>
            <Copy>
              Sau khi xác nhận, tài khoản sẽ đăng xuất trên các thiết bị và chờ xóa 30 ngày. Đăng
              nhập lại trước hạn sẽ hủy yêu cầu. Sau hạn, dữ liệu được xóa hoặc ẩn danh; chứng từ
              giao dịch cần lưu vẫn được giữ theo chính sách.
            </Copy>
            <PrimaryButton
              label="Xem chính sách bảo mật"
              variant="ghost"
              onPress={() => {
                setStep('closed');
                router.push('/player/policy?tab=privacy');
              }}
            />
            <PrimaryButton
              label={step === 'code' ? 'Gửi lại mã email' : 'Gửi mã xác nhận qua email'}
              loading={busy}
              onPress={() =>
                void perform(async () => {
                  await users.sendDeletionCode();
                  setStep('code');
                })
              }
            />
          </>
        ) : null}
        {step === 'code' ? (
          <>
            <FormField
              label="Mã email 6 chữ số"
              value={code}
              onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              maxLength={6}
              editable={!busy}
            />
            <FormField
              label="Gõ XÓA để xác nhận"
              value={confirmation}
              onChangeText={setConfirmation}
              editable={!busy}
            />
            <PrimaryButton
              label="Xác nhận xóa tài khoản"
              variant="danger"
              loading={busy}
              disabled={
                !/^\d{6}$/.test(code) ||
                confirmation.normalize('NFC').trim().toUpperCase() !== 'XÓA'
              }
              onPress={() =>
                void perform(async () => {
                  const purgeAt = await users.requestDeletion(code, confirmation);
                  setStep('closed');
                  await session.logout().catch(() => undefined);
                  router.replace('/player/home');
                  showToast(
                    `Tài khoản sẽ bị xóa vĩnh viễn vào ${formatDate(purgeAt)}. Đăng nhập lại trước hạn nếu bạn đổi ý.`,
                    'success',
                  );
                })
              }
            />
          </>
        ) : null}
        <PrimaryButton
          label="Đóng"
          variant="secondary"
          disabled={busy}
          onPress={() => setStep('closed')}
        />
      </ModalPanel>
    </>
  );
}
