import { useState } from 'react';
import { router } from 'expo-router';
import { getErrorMessage, type AccountStatusError } from '@/application';
import { useApplication } from '../providers/application-provider';
import { Copy } from './feature-ui';
import { ModalPanel } from './modal-panel';
import { FormField, PrimaryButton } from './ui';

export function AccountStatusPanel({
  status,
  onClose,
  redirect,
}: {
  status: AccountStatusError;
  onClose: () => void;
  redirect?: string;
}) {
  const { auth } = useApplication();
  const [subject, setSubject] = useState('Yêu cầu mở khóa tài khoản');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const send = async () => {
    if (busy || sent || status.code !== 'ACCOUNT_BLOCKED') return;
    setBusy(true);
    setError('');
    try {
      await auth.submitAccountAppeal({ appealToken: status.appealToken, subject, message });
      setSent(true);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <ModalPanel
      visible
      title={
        status.code === 'ACCOUNT_INACTIVE'
          ? 'Tài khoản chưa được kích hoạt'
          : sent
            ? 'Đã gửi thư tới quản trị viên'
            : 'Tài khoản đã bị khóa'
      }
      subtitle={status.email}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      {status.code === 'ACCOUNT_INACTIVE' ? (
        <>
          <Copy>
            {status.codeSent
              ? 'Mã kích hoạt đã được gửi tới email của bạn.'
              : 'Mã kích hoạt vừa được gửi trước đó. Kiểm tra email hoặc gửi lại tại màn xác thực.'}
          </Copy>
          <PrimaryButton
            label="Xác thực tài khoản"
            onPress={() => {
              onClose();
              router.push({ pathname: '/verify', params: { email: status.email, redirect } });
            }}
          />
        </>
      ) : sent ? (
        <Copy>
          Quản trị viên đã nhận được khiếu nại. Phản hồi sẽ được gửi tới email tài khoản của bạn.
        </Copy>
      ) : (
        <>
          <Copy>
            Gửi thư để quản trị viên xem xét. Mã gửi thư dùng một lần, có hiệu lực{' '}
            {status.appealTtlMinutes} phút từ lúc đăng nhập. Khi hết hạn, hãy đăng nhập lại.
          </Copy>
          <FormField
            label="Tiêu đề"
            value={subject}
            onChangeText={setSubject}
            maxLength={150}
            editable={!busy}
          />
          <FormField
            label="Nội dung khiếu nại"
            value={message}
            onChangeText={setMessage}
            maxLength={4000}
            multiline
            editable={!busy}
          />
          <Copy>{message.trim().length}/4000 ký tự · tối thiểu 10</Copy>
          {error ? <Copy>{error}</Copy> : null}
          <PrimaryButton
            label="Gửi khiếu nại"
            loading={busy}
            disabled={!subject.trim() || message.trim().length < 10}
            onPress={() => void send()}
          />
        </>
      )}
      <PrimaryButton label="Đóng" variant="ghost" disabled={busy} onPress={onClose} />
    </ModalPanel>
  );
}
