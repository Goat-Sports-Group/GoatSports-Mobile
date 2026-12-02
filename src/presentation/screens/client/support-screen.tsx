import { useState } from 'react';
import { useRouter } from 'expo-router';
import type { SupportRequest, SupportTopic } from '@/application';
import { useApplication, useSession } from '../../providers/application-provider';
import {
  Card,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { Copy, Title, useFeatureStyles, useAction } from '../../components/feature-ui';

const topics: { value: SupportTopic; label: string }[] = [
  { value: 'BOOKING', label: 'Đặt sân & thanh toán' },
  { value: 'REFUND', label: 'Hủy sân & hoàn tiền' },
  { value: 'CLUB_TOURNAMENT', label: 'CLB & giải đấu' },
  { value: 'ACCOUNT', label: 'Tài khoản' },
  { value: 'FEEDBACK', label: 'Góp ý' },
];
export function SupportScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { platform } = useApplication();
  const { user } = useSession();
  const { run, busy } = useAction();
  const [name, setName] = useState(user?.fullName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [topic, setTopic] = useState<SupportTopic>('BOOKING');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState<SupportRequest | null>(null);
  return (
    <Screen>
      <PageHeader title="Liên hệ hỗ trợ" onBack={() => router.back()} />
      {sent ? (
        <Card style={featureStyles.card}>
          <Title>Đã gửi yêu cầu</Title>
          <Copy>
            {topics.find((t) => t.value === sent.topic)?.label} · {sent.subject}
          </Copy>
          <Copy>GOAT Sports sẽ phản hồi qua {sent.email}.</Copy>
          <PrimaryButton
            label="Gửi yêu cầu khác"
            onPress={() => {
              setSent(null);
              setSubject('');
              setMessage('');
            }}
          />
        </Card>
      ) : (
        <>
          <Copy>Gửi vấn đề của bạn tới đội hỗ trợ. Phản hồi được gửi qua email.</Copy>
          <FormField
            label="Họ tên"
            value={name}
            onChangeText={setName}
            maxLength={120}
            editable={!busy}
          />
          <FormField
            label="Email nhận phản hồi"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            maxLength={160}
            editable={!busy}
          />
          <SegmentedControl
            value={topic}
            onChange={(value) => {
              if (!busy) setTopic(value);
            }}
            options={topics}
          />
          <FormField
            label="Tiêu đề (5–160 ký tự)"
            value={subject}
            onChangeText={setSubject}
            maxLength={160}
            editable={!busy}
          />
          <FormField
            label={`Nội dung (${message.length}/4000)`}
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={4000}
            editable={!busy}
          />
          <PrimaryButton
            label="Gửi yêu cầu"
            loading={busy}
            onPress={() =>
              void run(async () =>
                setSent(await platform.support({ fullName: name, email, topic, subject, message })),
              )
            }
          />
        </>
      )}
    </Screen>
  );
}
