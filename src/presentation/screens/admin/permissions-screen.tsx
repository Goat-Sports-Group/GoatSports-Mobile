import type { Permission } from '@/application';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import {
  Card,
  EmptyState,
  FormField,
  PageHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
} from '../../components/ui';
import { ModalPanel } from '../../components/modal-panel';
import { Copy, Rows, Title, useAction } from '../../components/feature-ui';
import { useApplication } from '../../providers/application-provider';
const empty = { name: '', apiPath: '', method: 'GET', module: '' };
export function PermissionsScreen() {
  const { roles } = useApplication();
  const { busy, run } = useAction();
  const [items, setItems] = useState<Permission[]>([]);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(0);
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState(empty);
  const [selected, setSelected] = useState<Permission>();
  const [open, setOpen] = useState(false);
  const load = useCallback(
    () =>
      run(async () => {
        const r = await roles.getPermissionPage(page, query);
        setItems(r.result);
        setPages(r.meta.pages);
      }),
    [roles, page, query, run],
  );
  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);
  return (
    <Screen>
      <PageHeader title="Quyền API" onBack={() => router.back()} />
      <FormField
        label="Tìm quyền"
        value={query}
        onChangeText={(v) => {
          setQuery(v);
          setPage(0);
        }}
      />
      <PrimaryButton
        label="Thêm quyền"
        onPress={() => {
          setSelected(undefined);
          setDraft(empty);
          setOpen(true);
        }}
      />
      {items.map((p) => (
        <Card key={p.permissionId}>
          <Title>{p.name}</Title>
          <Copy>
            {p.method} {p.apiPath} · {p.module}
          </Copy>
          <Rows>
            <PrimaryButton
              label="Sửa"
              variant="secondary"
              onPress={() => {
                setSelected(p);
                setDraft(p);
                setOpen(true);
              }}
            />
            <PrimaryButton
              label="Xóa"
              variant="danger"
              onPress={() =>
                Alert.alert('Xóa quyền?', p.name, [
                  { text: 'Giữ lại', style: 'cancel' },
                  {
                    text: 'Xóa',
                    style: 'destructive',
                    onPress: () =>
                      void run(async () => {
                        await roles.deletePermission(p.permissionId);
                        await load();
                      }, 'Đã xóa quyền.'),
                  },
                ])
              }
            />
          </Rows>
        </Card>
      ))}
      {!busy && !items.length ? <EmptyState title="Không có quyền phù hợp" /> : null}
      <Rows>
        <PrimaryButton
          label="Trước"
          disabled={page === 0 || busy}
          onPress={() => setPage((p) => p - 1)}
        />
        <Copy>
          {page + 1}/{Math.max(1, pages)}
        </Copy>
        <PrimaryButton
          label="Sau"
          disabled={page + 1 >= pages || busy}
          onPress={() => setPage((p) => p + 1)}
        />
      </Rows>
      <ModalPanel
        visible={open}
        title={selected ? 'Sửa quyền' : 'Thêm quyền'}
        onClose={() => setOpen(false)}
      >
        {(['name', 'apiPath', 'module'] as const).map((k) => (
          <FormField
            key={k}
            label={{ name: 'Tên quyền', apiPath: 'Đường dẫn API', module: 'Module' }[k]}
            value={draft[k]}
            autoCapitalize="none"
            onChangeText={(v) => setDraft((d) => ({ ...d, [k]: v }))}
          />
        ))}
        <SegmentedControl
          value={draft.method}
          onChange={(method) => setDraft((d) => ({ ...d, method }))}
          options={['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((value) => ({
            value,
            label: value,
          }))}
        />
        <PrimaryButton
          label="Lưu quyền"
          loading={busy}
          onPress={() =>
            void run(async () => {
              await roles.savePermission(draft, selected);
              setOpen(false);
              await load();
            }, 'Đã lưu quyền.')
          }
        />
      </ModalPanel>
    </Screen>
  );
}
