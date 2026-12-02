import { useCallback, useState } from 'react';
import { Alert, Text } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  isVenueOwner,
  getErrorMessage,
  type Bank,
  type BankAccount,
  type PayoutBalance,
  type Refund,
  type Withdrawal,
  type PayoutEarning,
} from '@/application';
import {
  Card,
  EmptyState,
  FormField,
  LoadingState,
  PageHeader,
  PrimaryButton,
  Screen,
  StatusBadge,
} from '../../components/ui';
import { Copy, Rows, useFeatureStyles, Title, useAction } from '../../components/feature-ui';
import { useApplication, useSession } from '../../providers/application-provider';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { ConfirmAction } from '../../components/remote-data';
import { ModalPanel } from '../../components/modal-panel';
import { BankPicker } from '../../components/bank-picker';

const accountStatusLabels: Record<string, string> = {
  PENDING_VERIFICATION: 'Chờ xác minh',
  VERIFIED: 'Đã xác minh',
  REJECTED: 'Xác minh lỗi',
  DISABLED: 'Ngừng dùng',
};
const refundStatusLabels: Record<string, string> = {
  SUCCEEDED: 'Đã hoàn',
  FAILED: 'Chuyển lỗi',
  PROCESSING: 'Đang chuyển',
  PENDING: 'Đang chuyển',
  AWAITING_CLAIM: 'Chờ bạn nhận',
  AWAITING_BANK_ACCOUNT: 'Chờ liên kết ngân hàng',
  MANUAL_REVIEW: 'Đang xử lý thủ công',
  CREATED: 'Đang tạo',
};

export function BankingScreen() {
  const featureStyles = useFeatureStyles();

  const router = useRouter();
  const { reason, returnBookingId } = useLocalSearchParams<{
    reason?: string;
    returnBookingId?: string;
  }>();
  const { clientFeatures, notifications } = useApplication();
  const { user } = useSession();
  const { busy, run } = useAction();
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [balance, setBalance] = useState<PayoutBalance | null>(null);
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [earnings, setEarnings] = useState<PayoutEarning[]>([]);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [loading, setLoading] = useState(true);
  const [bin, setBin] = useState('');
  const [number, setNumber] = useState('');
  const [name, setName] = useState('');
  const [linkOpen, setLinkOpen] = useState(false);
  const [error, setError] = useState('');
  const owner = isVenueOwner(user?.role?.name);
  const load = useCallback(async () => {
    setError('');
    try {
      const [a, b] = await Promise.all([
        clientFeatures.getBankAccounts(),
        clientFeatures.getBanks(),
      ]);
      setAccounts(a);
      setBanks(b);
      if (reason === 'refund' && a.length === 0) setLinkOpen(true);
      if (owner) {
        const [p, w, e] = await Promise.all([
          clientFeatures.getBalance(),
          clientFeatures.getWithdrawals(),
          clientFeatures.getEarnings(),
        ]);
        setBalance(p);
        setWithdrawals(w);
        setEarnings(e);
      } else setRefunds(await clientFeatures.getRefunds());
    } catch (error) {
      setError(getErrorMessage(error, 'Không tải được tài khoản ngân hàng và khoản hoàn.'));
    } finally {
      setLoading(false);
    }
  }, [clientFeatures, owner, reason]);
  useFocusEffect(
    useCallback(() => {
      void run(load);
    }, [load, run]),
  );
  useFocusEffect(
    useCallback(() => {
      let active = true;
      const unsubscribe = notifications.subscribe((notification) => {
        if (notification.type !== 'REFUND') return;
        void Promise.allSettled([
          clientFeatures.getBankAccounts(),
          clientFeatures.getRefunds(),
        ]).then(([accounts, refunds]) => {
          if (!active) return;
          if (accounts.status === 'fulfilled') setAccounts(accounts.value);
          if (refunds.status === 'fulfilled') setRefunds(refunds.value);
        });
      });
      return () => {
        active = false;
        unsubscribe();
      };
    }, [notifications, clientFeatures]),
  );
  return (
    <Screen>
      <PageHeader
        title={owner ? 'Tài khoản nhận tiền' : 'Ngân hàng & hoàn tiền'}
        onBack={() => router.back()}
      />
      {loading ? (
        <LoadingState />
      ) : error ? (
        <Card style={featureStyles.card}>
          <EmptyState
            title="Không tải được ngân hàng & hoàn tiền"
            description={error}
            icon="warning"
          />
          <PrimaryButton label="Thử lại" loading={busy} onPress={() => void run(load)} />
        </Card>
      ) : (
        <>
          {reason === 'refund' ? (
            <Card style={featureStyles.card}>
              <Title>Nhận hoàn tiền đặt sân</Title>
              <Copy>
                Liên kết tài khoản ngân hàng để nhận tiền hoàn. Bạn có thể quay lại vé để theo dõi
                tiến độ và nhận hoàn tiền.
              </Copy>
              {typeof returnBookingId === 'string' && returnBookingId ? (
                <PrimaryButton
                  label="Quay lại vé đặt sân"
                  variant="secondary"
                  onPress={() =>
                    router.replace({
                      pathname: '/player/bookings/[id]',
                      params: { id: returnBookingId },
                    })
                  }
                />
              ) : null}
            </Card>
          ) : null}
          <Rows>
            <PrimaryButton
              label="Tải lại"
              variant="secondary"
              loading={busy}
              onPress={() => void run(load)}
            />
            <PrimaryButton
              label="Liên kết tài khoản"
              variant="secondary"
              disabled={busy}
              onPress={() => setLinkOpen(true)}
            />
          </Rows>
          <Title>Tài khoản đã liên kết</Title>
          {accounts.length ? (
            accounts.map((account) => (
              <Card key={account.bankAccountId} style={featureStyles.card}>
                <Title>
                  {banks.find((b) => b.bin === account.bankBin)?.shortName ?? account.bankBin} ·
                  •••• {account.accountNumberLast4}
                </Title>
                <Copy>{account.accountName}</Copy>
                <StatusBadge
                  label={`${accountStatusLabels[account.status] || account.status}${account.isDefault && account.status !== 'REJECTED' ? ' · Mặc định' : ''}`}
                  tone={
                    account.status === 'VERIFIED'
                      ? 'success'
                      : account.status === 'REJECTED'
                        ? 'danger'
                        : 'warning'
                  }
                />
                {account.status === 'VERIFIED' && !account.isDefault ? (
                  <PrimaryButton
                    label="Đặt mặc định"
                    variant="secondary"
                    loading={busy}
                    onPress={() =>
                      void run(async () => {
                        await clientFeatures.changeBankAccount('default', account.bankAccountId);
                        await load();
                      })
                    }
                  />
                ) : null}
                {account.status !== 'DISABLED' ? (
                  <PrimaryButton
                    label="Ngừng sử dụng"
                    variant="danger"
                    disabled={busy}
                    onPress={() =>
                      Alert.alert(
                        'Ngừng sử dụng tài khoản',
                        'Các khoản tiền mới sẽ không chuyển vào tài khoản này.',
                        [
                          { text: 'Quay lại', style: 'cancel' },
                          {
                            text: 'Xác nhận',
                            style: 'destructive',
                            onPress: () =>
                              void run(async () => {
                                await clientFeatures.changeBankAccount(
                                  'disable',
                                  account.bankAccountId,
                                );
                                await load();
                              }),
                          },
                        ],
                      )
                    }
                  />
                ) : null}
              </Card>
            ))
          ) : (
            <EmptyState title="Chưa liên kết ngân hàng" />
          )}
          {linkOpen ? (
            <ModalPanel
              visible
              title="Liên kết tài khoản ngân hàng"
              onClose={() => {
                if (!busy) setLinkOpen(false);
              }}
              footer={
                <PrimaryButton
                  label="Đóng"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => setLinkOpen(false)}
                />
              }
            >
              <BankPicker banks={banks} value={bin} onChange={setBin} disabled={busy} />
              <FormField
                label="Số tài khoản"
                keyboardType="number-pad"
                value={number}
                onChangeText={setNumber}
              />
              <FormField
                label="Tên chủ tài khoản"
                value={name}
                onChangeText={setName}
                autoCapitalize="characters"
              />
              <PrimaryButton
                label="Liên kết ngân hàng"
                loading={busy}
                disabled={!bin}
                onPress={() =>
                  void run(async () => {
                    await clientFeatures.linkBankAccount({
                      bankBin: bin,
                      accountNumber: number.trim(),
                      accountName: name,
                    });
                    setNumber('');
                    setName('');
                    setBin('');
                    setLinkOpen(false);
                    await load();
                  }, 'Đã gửi tài khoản để xác minh.')
                }
              />
            </ModalPanel>
          ) : null}
          {owner && balance ? (
            <Card style={featureStyles.card}>
              <Title>Số dư có thể rút</Title>
              <Text style={featureStyles.price}>{formatCurrency(balance.available)}</Text>
              <Copy>
                Đang giữ: {formatCurrency(balance.onHold)} · Thời gian giữ: {balance.holdDays} ngày
              </Copy>
              <Copy>Tối thiểu: {formatCurrency(balance.minimumWithdrawal)}</Copy>
              <FormField
                label="Số tiền muốn rút (VND)"
                value={withdrawAmount}
                keyboardType="numeric"
                onChangeText={(v) => setWithdrawAmount(v.replace(/[^0-9]/g, ''))}
              />
              <PrimaryButton
                label="Chọn toàn bộ số dư"
                variant="ghost"
                onPress={() => setWithdrawAmount(String(Math.floor(balance.available)))}
              />
              <ConfirmAction
                label="Rút tiền về tài khoản mặc định"
                description={`Chuyển ${formatCurrency(Number(withdrawAmount))} về tài khoản mặc định đã xác minh?`}
                disabled={
                  busy ||
                  !Number.isSafeInteger(Number(withdrawAmount)) ||
                  Number(withdrawAmount) < balance.minimumWithdrawal ||
                  Number(withdrawAmount) > balance.available ||
                  !accounts.some((a) => a.isDefault && a.status === 'VERIFIED')
                }
                action={async () => {
                  const withdrawal = await clientFeatures.withdraw(Number(withdrawAmount));
                  await load();
                  if (withdrawal.status === 'FAILED')
                    throw new Error(
                      withdrawal.failureReason ||
                        'Chuyển tiền thất bại; kiểm tra số dư và lịch sử.',
                    );
                  setWithdrawAmount('');
                }}
              />
            </Card>
          ) : null}
          {owner ? (
            <>
              <Title>Các khoản thu</Title>
              {earnings.length ? (
                earnings.map((e) => (
                  <Card key={e.paymentId}>
                    <Copy>
                      {formatCurrency(e.amount)} ·{' '}
                      {e.purpose === 'BOOKING_DEPOSIT'
                        ? 'Cọc sân'
                        : e.purpose === 'BOOKING_REMAINING'
                          ? 'Tiền sân còn lại'
                          : 'Phí giải'}
                    </Copy>
                    <Copy>
                      {e.onHold ? 'Đang giữ' : 'Đã khả dụng'} ·{' '}
                      {new Date(e.paidAt).toLocaleString('vi-VN')}
                    </Copy>
                  </Card>
                ))
              ) : (
                <Copy>Chưa có khoản thu.</Copy>
              )}
              <Title>Lịch sử rút tiền</Title>
              {withdrawals.map((w) => (
                <Card key={w.settlementId}>
                  <Copy>
                    {formatCurrency(w.amount)} · {w.status}
                  </Copy>
                  <Copy>{new Date(w.requestedAt).toLocaleString('vi-VN')}</Copy>
                  {w.failureReason ? <Copy>{w.failureReason}</Copy> : null}
                </Card>
              ))}
            </>
          ) : (
            <>
              <Title>Các khoản hoàn tiền</Title>
              {refunds.length ? (
                refunds.map((r) => (
                  <Card key={r.refundId} style={featureStyles.card}>
                    <Copy>{r.description || 'Khoản hoàn tiền'}</Copy>
                    <Rows>
                      <Text style={featureStyles.price}>{formatCurrency(r.amount)}</Text>
                      <StatusBadge
                        label={refundStatusLabels[r.status] || r.status}
                        tone={
                          r.status === 'SUCCEEDED'
                            ? 'success'
                            : r.status === 'FAILED'
                              ? 'danger'
                              : 'info'
                        }
                      />
                    </Rows>
                    {r.createdAt || r.reason ? (
                      <Copy>
                        {[r.createdAt ? formatDateTime(r.createdAt) : '', r.reason]
                          .filter(Boolean)
                          .join(' · ')}
                      </Copy>
                    ) : null}
                    {r.failureReason && r.status !== 'SUCCEEDED' ? (
                      <Copy>{r.failureReason}</Copy>
                    ) : null}
                    {r.claimable ? (
                      <PrimaryButton
                        label="Nhận / thử lại hoàn tiền"
                        loading={busy}
                        onPress={() =>
                          void run(async () => {
                            await clientFeatures.claimRefund(r.refundId);
                            await load();
                          }, 'Đã gửi yêu cầu nhận hoàn tiền.')
                        }
                      />
                    ) : null}
                  </Card>
                ))
              ) : (
                <EmptyState title="Không có khoản hoàn tiền" />
              )}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
