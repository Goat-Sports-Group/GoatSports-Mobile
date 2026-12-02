import type { AiVerdict as Verdict } from '@/application';
import { Card, StatusBadge } from './ui';
import { Copy } from './feature-ui';

export function AiVerdict({ value }: { value?: Verdict | null }) {
  if (!value) return null;
  return (
    <Card>
      <StatusBadge
        label={`AI: ${value.label} · Mức ${value.severity}/3`}
        tone={value.severity >= 2 ? 'warning' : 'info'}
      />
      <Copy>{value.reason}</Copy>
      <Copy>Gợi ý hỗ trợ kiểm duyệt. Người quản trị quyết định thao tác xử lý.</Copy>
    </Card>
  );
}
