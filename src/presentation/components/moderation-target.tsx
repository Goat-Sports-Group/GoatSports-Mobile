import { useCallback, useState } from 'react';
import type { ContentReport, ModerationTarget } from '@/application';
import { useApplication } from '../providers/application-provider';
import { ModalPanel } from './modal-panel';
import { Copy, Title } from './feature-ui';
import { Card, PrimaryButton } from './ui';
import { PostMedia } from './post-media';
import { RemoteState, useRemote } from './remote-data';

function TargetDetails({ target, shared = false }: { target: ModerationTarget; shared?: boolean }) {
  const highlight = target.highlight,
    call = target.playerCall;
  return (
    <>
      <Copy>{target.content || 'Nội dung không có văn bản'}</Copy>
      <Copy>
        Trạng thái: {target.status} · {target.attachmentCount} tệp đính kèm
      </Copy>
      <Copy>
        Tác giả: {target.authorId} · {target.createdAt}
      </Copy>
      {target.sport ? <Copy>Môn: {target.sport}</Copy> : null}
      {target.attachments?.length ? (
        <PostMedia
          attachments={target.attachments.map((file, displayOrder) => ({ ...file, displayOrder }))}
        />
      ) : null}
      {highlight ? (
        <Card style={{ gap: 8 }}>
          <Title>{highlight.title || 'Kết quả thi đấu'}</Title>
          <Copy>
            {[highlight.headline, highlight.subtitle, highlight.result, highlight.clubName]
              .filter(Boolean)
              .join(' · ')}
          </Copy>
          {highlight.sides?.map((side, index) => (
            <Copy key={index}>
              {side.name}: {side.score ?? '—'}
              {side.winner ? ' · Thắng' : ''}
            </Copy>
          ))}
          {highlight.stats?.map((stat, index) => (
            <Copy key={index}>
              {stat.label}: {stat.value}
            </Copy>
          ))}
        </Card>
      ) : null}
      {call ? (
        <Card style={{ gap: 8 }}>
          <Title>Tìm người chơi · {call.filled ? 'Đã đủ người' : 'Đang tuyển'}</Title>
          <Copy>
            {call.sport} · {call.playFormat} · {call.playDate} · {call.startTime}–{call.endTime}
          </Copy>
          <Copy>
            {call.location} · Cần {call.slots} người · {call.skillNote} {call.clubName}
          </Copy>
        </Card>
      ) : null}
      {!shared && target.shared ? (
        <Card style={{ gap: 8 }}>
          <Title>Bài viết được chia sẻ</Title>
          <TargetDetails target={target.shared} shared />
        </Card>
      ) : null}
    </>
  );
}

function Target({ type, id }: { type: ContentReport['targetType']; id: string }) {
  const { platform } = useApplication();
  const remote = useRemote(
    useCallback(() => platform.workspace.target(type, id), [id, platform, type]),
  );
  return (
    <RemoteState remote={remote}>
      {remote.data?.found ? (
        <TargetDetails target={remote.data} />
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
