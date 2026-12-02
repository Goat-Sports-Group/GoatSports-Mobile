import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { getErrorMessage } from '@/application';
import { Card, EmptyState, LoadingState, PrimaryButton } from './ui';
import { Copy, Rows, useAction } from './feature-ui';
import { ModalPanel } from './modal-panel';

export function useRemote<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const version = useRef(0);
  const reload = useCallback(async () => {
    const request = ++version.current;
    setLoading(true);
    setError('');
    try {
      const result = await load();
      if (request === version.current) setData(result);
    } catch (e) {
      if (request === version.current) {
        setData(null);
        setError(getErrorMessage(e));
      }
    } finally {
      if (request === version.current) setLoading(false);
    }
  }, [load]);
  useEffect(() => {
    const tracker = version;
    setData(null);
    void reload();
    return () => {
      tracker.current++;
    };
  }, [reload]);
  return { data, loading, error, reload };
}
export function RemoteState({
  remote,
  children,
}: {
  remote: { loading: boolean; error: string; reload: () => Promise<void> };
  children: ReactNode;
}) {
  if (remote.loading) return <LoadingState />;
  if (remote.error)
    return (
      <Card>
        <EmptyState title="Không tải được dữ liệu" description={remote.error} />
        <PrimaryButton label="Thử lại" onPress={() => void remote.reload()} />
      </Card>
    );
  return <>{children}</>;
}
export function Pager({
  page,
  total,
  size = 20,
  loading,
  onChange,
}: {
  page: number;
  total: number;
  size?: number;
  loading?: boolean;
  onChange: (page: number) => void;
}) {
  return (
    <>
      <Copy>
        Trang {page + 1}/{Math.max(1, Math.ceil(total / size))} · {total} kết quả
      </Copy>
      <Rows>
        <PrimaryButton
          label="Trang trước"
          variant="secondary"
          disabled={loading || page === 0}
          onPress={() => onChange(page - 1)}
        />
        <PrimaryButton
          label="Trang tiếp"
          variant="secondary"
          disabled={loading || (page + 1) * size >= total}
          onPress={() => onChange(page + 1)}
        />
      </Rows>
    </>
  );
}
export function ConfirmAction({
  label,
  description,
  action,
  danger = false,
  disabled = false,
}: {
  label: string;
  description: string;
  action: () => Promise<unknown>;
  danger?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { run, busy } = useAction();
  return (
    <>
      <PrimaryButton
        label={label}
        disabled={disabled}
        variant={danger ? 'danger' : 'secondary'}
        onPress={() => setOpen(true)}
      />
      <ModalPanel
        visible={open}
        title={label}
        onClose={() => {
          if (!busy) setOpen(false);
        }}
      >
        <Copy>{description}</Copy>
        <PrimaryButton
          label="Quay lại"
          variant="ghost"
          disabled={busy}
          onPress={() => setOpen(false)}
        />
        <PrimaryButton
          label="Xác nhận"
          variant={danger ? 'danger' : 'primary'}
          loading={busy}
          onPress={() =>
            void run(async () => {
              await action();
              setOpen(false);
            })
          }
        />
      </ModalPanel>
    </>
  );
}
