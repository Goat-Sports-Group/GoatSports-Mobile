import { useCallback, useEffect } from 'react';
import { useApplication } from '../providers/application-provider';
import { Card, EmptyState, PrimaryButton } from './ui';
import { Copy, Title, useAction } from './feature-ui';
import { RemoteState, useRemote } from './remote-data';

export function ReportExports({ types, revision = 0 }: { types: string; revision?: number }) {
  const { operations } = useApplication();
  const { run, busy } = useAction();
  const load = useCallback(
    () => operations.workspace.exports(types.split(',')),
    [operations, types],
  );
  const remote = useRemote(load);
  const { reload, data } = remote;
  useEffect(() => {
    if (revision) void reload();
  }, [revision, reload]);
  useEffect(() => {
    if (!data?.some((r) => r.status === 'PENDING' || r.status === 'RUNNING')) return;
    const timer = setInterval(() => void reload(), 4000);
    return () => clearInterval(timer);
  }, [data, reload]);
  return (
    <Card>
      <Title>Báo cáo đã xuất</Title>
      <PrimaryButton label="Cập nhật báo cáo" variant="ghost" onPress={() => void reload()} />
      <RemoteState remote={remote}>
        {!data?.length ? (
          <EmptyState title="Chưa có báo cáo" />
        ) : (
          data.map((r) => (
            <Card key={r.exportId}>
              <Copy>
                {r.fileName || r.filterSummary || r.reportType} · {r.format.toUpperCase()} ·{' '}
                {r.status}
              </Copy>
              <Copy>
                {r.rowCount ?? '—'} dòng · {new Date(r.createdAt).toLocaleString('vi-VN')}
              </Copy>
              {r.failureReason ? <Copy>{r.failureReason}</Copy> : null}
              {r.status === 'DONE' ? (
                <PrimaryButton
                  label="Tải / chia sẻ"
                  variant="secondary"
                  disabled={busy || Date.parse(r.expiresAt) <= Date.now()}
                  onPress={() => void run(() => operations.download(r))}
                />
              ) : null}
            </Card>
          ))
        )}
      </RemoteState>
    </Card>
  );
}
