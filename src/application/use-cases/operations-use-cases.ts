import { ApplicationError } from '../errors';
import type { FileExporter } from '../client-features';
import type { OperationsRepository, ReportExport, SendBroadcastRequest } from '../operations';

export class OperationsUseCases {
  constructor(
    readonly workspace: OperationsRepository,
    private readonly files: FileExporter,
  ) {}
  sendBroadcast(request: SendBroadcastRequest, key: string) {
    const payload = { ...request, title: request.title.trim(), content: request.content.trim() };
    if (
      !payload.title ||
      payload.title.length > 150 ||
      !payload.content ||
      payload.content.length > 2000
    )
      throw new ApplicationError('Tiêu đề 1–150 ký tự và nội dung 1–2000 ký tự.');
    if (!['ALL', 'PLAYER', 'VENUE_OWNER'].includes(payload.audience) || !key.trim())
      throw new ApplicationError('Chọn nhóm nhận thông báo.');
    return this.workspace.send(payload, key);
  }
  answerGap(id: string, question: string, answer: string) {
    if (
      question.trim().length < 3 ||
      question.trim().length > 500 ||
      answer.trim().length < 10 ||
      answer.trim().length > 4000
    )
      throw new ApplicationError('Câu hỏi 3–500 ký tự; câu trả lời 10–4000 ký tự.');
    return this.workspace.answerGap(id, question.trim(), answer.trim());
  }
  ask(message: string, conversationId: string) {
    if (!message.trim()) throw new ApplicationError('Nhập câu hỏi cho GOAT AI.');
    return this.workspace.assistant(message.trim(), conversationId);
  }
  async download(report: ReportExport) {
    if (report.status !== 'DONE' || Date.parse(report.expiresAt) <= Date.now())
      throw new ApplicationError('Báo cáo chưa sẵn sàng hoặc đã hết hạn.');
    const bytes = await this.workspace.exportFile(report.exportId);
    await this.files.save(
      bytes,
      report.fileName || `goat-report.${report.format}`,
      report.format === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  }
  async downloadPeriodic(id: string, format: 'pdf' | 'xlsx' | 'csv') {
    const bytes = await this.workspace.periodicFile(id, format);
    await this.files.save(
      bytes,
      `bao-cao-${id}.${format}`,
      format === 'pdf'
        ? 'application/pdf'
        : format === 'csv'
          ? 'text/csv'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
  }
}
