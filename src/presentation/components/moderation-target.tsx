import { useCallback, useState } from 'react';
import type { ContentReport } from '@/application';
import { useApplication } from '../providers/application-provider';
import { ModalPanel } from './modal-panel';
import { Copy } from './feature-ui';
import { PrimaryButton } from './ui';
import { RemoteState, useRemote } from './remote-data';

function Target({ type, id }: { type: ContentReport['targetType']; id: string }) {
  const { platform } = useApplication();
  const remote = useRemote(
    useCallback(() => platform.workspace.target(type, id), [id, platform, type]),
  );
  return (
    <RemoteState remote={remote}>
      {remote.data?.found ? (
        <>
          <Copy>{remote.data.content || 'Nội dung không có văn bản'}</Copy>
          <Copy>
            Trạng thái: {remote.data.status} · {remote.data.attachmentCount} tệp đính kèm
          </Copy>
          <Copy>
            Tác giả: {remote.data.authorId} · {remote.data.createdAt}
          </Copy>
        </>
      ) : (
        <Copy>Nội dung không còn hoặc không thuộc nguồn hỗ trợ xem trước.</Copy>
      )}
    </RemoteState>
  );
}
export function ModerationTargetViewer({
  type,
  id,
}: {
  type: ContentReport['targetType'];
  id: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <PrimaryButton label="Xem nội dung gốc" variant="secondary" onPress={() => setOpen(true)} />
      <ModalPanel visible={open} title="Nội dung được báo cáo" onClose={() => setOpen(false)}>
        {open ? <Target type={type} id={id} /> : null}
      </ModalPanel>
    </>
  );
}
