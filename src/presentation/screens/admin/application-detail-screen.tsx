import {
  DocumentType,
  getErrorMessage,
  OwnerApplicationStatus,
  type OwnerApplication,
  type OwnerApplicationDocument,
} from '@/application';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, type AppIconName } from '../../components/app-icon';
import { ModalPanel } from '../../components/modal-panel';
import { ExternalClaimReview } from '../../components/external-claim-review';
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
import { useApplication } from '../../providers/application-provider';
import { useToast } from '../../providers/toast-provider';
import { fonts, radius, useThemedStyles, type ThemeColors, useTheme } from '../../theme/theme';
import {
  applicationStatusLabel,
  businessTypeLabel,
  documentTypeLabel,
  formatDateTime,
} from '../../utils/formatters';

function DetailRow({ icon, label, value }: { icon: AppIconName; label: string; value?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <AppIcon name={icon} color={colors.primary} size={18} />
      </View>
      <View style={styles.detailCopy}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value || '—'}</Text>
      </View>
    </View>
  );
}

export function ApplicationDetailScreen({
  applicationId,
  onBack,
}: {
  applicationId: string;
  onBack: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();

  const { ownerApplications } = useApplication();
  const { showToast } = useToast();
  const [application, setApplication] = useState<OwnerApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [rejectVisible, setRejectVisible] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [preview, setPreview] = useState<{ title: string; url: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await ownerApplications.getApplicationById(applicationId);
      setApplication(result);
      if (result.status === OwnerApplicationStatus.PENDING) {
        await ownerApplications.markViewed(applicationId).catch(() => undefined);
      }
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể tải chi tiết hồ sơ.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [applicationId, ownerApplications, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  if (loading && !application)
    return (
      <Screen>
        <PageHeader title="Chi tiết hồ sơ" onBack={onBack} />
        <LoadingState />
      </Screen>
    );
  if (!application)
    return (
      <Screen>
        <PageHeader title="Chi tiết hồ sơ" onBack={onBack} />
        <EmptyState title="Không tìm thấy hồ sơ" />
      </Screen>
    );

  const tone =
    application.status === OwnerApplicationStatus.PENDING
      ? 'warning'
      : application.status === OwnerApplicationStatus.APPROVED
        ? 'success'
        : 'danger';

  const approve = () => {
    Alert.alert('Phê duyệt hồ sơ', `Xác nhận phê duyệt đơn của ${application.fullName}?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Phê duyệt',
        onPress: async () => {
          setBusy(true);
          try {
            await ownerApplications.approve(application.ownerApplicationId);
            setApplication((current) =>
              current ? { ...current, status: OwnerApplicationStatus.APPROVED } : current,
            );
            showToast('Đã phê duyệt hồ sơ thành công.', 'success');
          } catch (error) {
            showToast(getErrorMessage(error), 'error');
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  const reject = async () => {
    setBusy(true);
    try {
      await ownerApplications.reject(application.ownerApplicationId, rejectReason);
      setApplication((current) =>
        current
          ? {
              ...current,
              status: OwnerApplicationStatus.REJECTED,
              rejectReason: rejectReason.trim(),
            }
          : current,
      );
      setRejectVisible(false);
      showToast('Đã từ chối hồ sơ.', 'success');
    } catch (error) {
      showToast(getErrorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  };

  const viewDocument = async (document: OwnerApplicationDocument) => {
    try {
      const url = await ownerApplications.resolveFileUrl(document.fileUrl);
      const raw = document.fileUrl.split('?')[0].toLowerCase();
      const imageType =
        [
          DocumentType.ID_CARD,
          DocumentType.ID_CARD_FRONT,
          DocumentType.ID_CARD_BACK,
          DocumentType.VENUE_IMAGE,
        ].includes(document.documentType) ||
        /\.(png|jpe?g|webp|gif)$/.test(raw) ||
        url.startsWith('data:image');
      if (imageType) setPreview({ title: documentTypeLabel(document.documentType), url });
      else await Linking.openURL(url);
    } catch (error) {
      showToast(getErrorMessage(error, 'Không thể mở tài liệu.'), 'error');
    }
  };

  const address = application.address;
  return (
    <Screen>
      <PageHeader
        title="Chi tiết hồ sơ"
        subtitle={`Mã đơn ${application.ownerApplicationId}`}
        onBack={onBack}
      />
      {application.claimedExternalVenueId ? (
        <ExternalClaimReview applicationId={application.ownerApplicationId} />
      ) : null}
      <Card style={styles.heroCard}>
        <View style={styles.heroIcon}>
          <AppIcon name="stadium" color={colors.white} size={29} />
        </View>
        <Text style={styles.heroTitle}>{application.businessName}</Text>
        <Text style={styles.heroSubtitle}>
          {businessTypeLabel(application.businessType)} · MST {application.taxCode || '—'}
        </Text>
        <StatusBadge label={applicationStatusLabel(application.status)} tone={tone} />
      </Card>

      <Text style={styles.sectionTitle}>Thông tin người đăng ký</Text>
      <Card>
        <DetailRow icon="person" label="Họ và tên" value={application.fullName} />
        <View style={styles.divider} />
        <DetailRow icon="mail" label="Email" value={application.email} />
        <View style={styles.divider} />
        <DetailRow icon="phone" label="Số điện thoại" value={application.phone} />
        <View style={styles.divider} />
        <DetailRow icon="verified" label="Số định danh" value={application.identityNumber} />
      </Card>

      <Text style={styles.sectionTitle}>Địa chỉ kinh doanh</Text>
      <Card>
        <DetailRow
          icon="location"
          label="Địa chỉ"
          value={[
            address?.address,
            address?.ward,
            address?.district,
            address?.city,
            address?.province,
          ]
            .filter(Boolean)
            .join(', ')}
        />
        <View style={styles.divider} />
        <DetailRow
          icon="calendar"
          label="Ngày gửi hồ sơ"
          value={formatDateTime(application.createdAt)}
        />
        {application.reviewedAt ? (
          <>
            <View style={styles.divider} />
            <DetailRow
              icon="check"
              label="Ngày xét duyệt"
              value={formatDateTime(application.reviewedAt)}
            />
          </>
        ) : null}
      </Card>

      <Text style={styles.sectionTitle}>Tài liệu đính kèm</Text>
      {application.documents?.length ? (
        application.documents.map((document) => (
          <Pressable
            key={document.ownerApplicationDocumentId}
            onPress={() => void viewDocument(document)}
          >
            <Card style={styles.documentCard}>
              <View style={styles.documentIcon}>
                <AppIcon name="document" color={colors.primary} size={22} />
              </View>
              <View style={styles.detailCopy}>
                <Text style={styles.documentTitle}>{documentTypeLabel(document.documentType)}</Text>
                <Text style={styles.documentHint}>Nhấn để xem tài liệu</Text>
              </View>
              <AppIcon name="visibility" color={colors.primary} size={21} />
            </Card>
          </Pressable>
        ))
      ) : (
        <EmptyState title="Không có tài liệu đính kèm" />
      )}

      {application.rejectReason ? (
        <Card style={styles.rejectCard}>
          <View style={styles.rejectHeader}>
            <AppIcon name="warning" color={colors.danger} size={21} />
            <Text style={styles.rejectTitle}>Lý do từ chối</Text>
          </View>
          <Text style={styles.rejectText}>{application.rejectReason}</Text>
        </Card>
      ) : null}

      {application.status === OwnerApplicationStatus.PENDING ? (
        <View style={styles.actionRow}>
          <View style={styles.flex}>
            <PrimaryButton
              label="Từ chối"
              variant="danger"
              onPress={() => setRejectVisible(true)}
              disabled={busy}
            />
          </View>
          <View style={styles.flex}>
            <PrimaryButton label="Phê duyệt" onPress={approve} loading={busy} />
          </View>
        </View>
      ) : null}

      <ModalPanel
        visible={rejectVisible}
        title="Từ chối hồ sơ"
        subtitle="Lý do sẽ được gửi tới người đăng ký"
        onClose={() => setRejectVisible(false)}
        footer={
          <PrimaryButton
            label="Xác nhận từ chối"
            variant="danger"
            onPress={reject}
            loading={busy}
          />
        }
      >
        <FormField
          label="Lý do từ chối"
          value={rejectReason}
          onChangeText={setRejectReason}
          placeholder="Nhập lý do cụ thể..."
          multiline
          numberOfLines={5}
        />
      </ModalPanel>

      <ModalPanel
        visible={Boolean(preview)}
        title={preview?.title || 'Xem tài liệu'}
        onClose={() => setPreview(null)}
      >
        {preview ? (
          <Image source={{ uri: preview.url }} resizeMode="contain" style={styles.previewImage} />
        ) : null}
        {preview ? (
          <PrimaryButton
            label="Mở bằng ứng dụng khác"
            variant="secondary"
            icon="visibility"
            onPress={() => void Linking.openURL(preview.url)}
          />
        ) : null}
      </ModalPanel>
    </Screen>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    flex: { flex: 1 },
    heroCard: {
      alignItems: 'center',
      paddingVertical: 24,
      backgroundColor: '#0B4F38',
      borderColor: '#176B50',
    },
    heroIcon: {
      width: 58,
      height: 58,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.13)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    heroTitle: {
      color: colors.white,
      fontFamily: fonts.extrabold,
      fontSize: 20,
      textAlign: 'center',
      marginTop: 11,
    },
    heroSubtitle: { color: '#BDE2D2', fontFamily: fonts.regular, fontSize: 11, marginVertical: 7 },
    sectionTitle: { color: colors.text, fontFamily: fonts.extrabold, fontSize: 16, marginTop: 2 },
    detailRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 5 },
    detailIcon: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    detailCopy: { flex: 1, gap: 3 },
    detailLabel: {
      color: colors.textMuted,
      fontFamily: fonts.semibold,
      fontSize: 9,
      textTransform: 'uppercase',
    },
    detailValue: { color: colors.text, fontFamily: fonts.bold, fontSize: 12, lineHeight: 18 },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: 8, marginLeft: 50 },
    documentCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: -6 },
    documentIcon: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      backgroundColor: colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    documentTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 13 },
    documentHint: { color: colors.textMuted, fontFamily: fonts.regular, fontSize: 10 },
    rejectCard: { backgroundColor: colors.dangerSoft, borderColor: '#F5CBD1' },
    rejectHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    rejectTitle: { color: colors.danger, fontFamily: fonts.bold, fontSize: 13 },
    rejectText: {
      color: '#81313B',
      fontFamily: fonts.regular,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 8,
    },
    actionRow: { flexDirection: 'row', gap: 10 },
    previewImage: {
      width: '100%',
      height: 430,
      borderRadius: radius.md,
      backgroundColor: '#E9EEEB',
    },
  });
function useStyles() {
  return useThemedStyles(createStyles);
}
