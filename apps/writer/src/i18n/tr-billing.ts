// Turkish Studio Unlock copy (OVERHAUL-08B). Must mirror every key of en-billing.ts.
import type { enBilling } from './en-billing.ts';

export const trBilling: Record<keyof typeof enBilling, string> = {
  'billing.sheetTitle': 'Stüdyo Kilidi',
  'billing.sheetSub': 'Tek seferlik satın alma · Abonelik yok · Çevrimdışı çalışır',
  'billing.oneTimeBadge': 'Tek seferlik',
  'billing.bulletStyles': '12 Kitap Stili ve tam özel ayarlar',
  'billing.bulletEffects': '34 Hikâye Efekti ve 18 Sahne Atmosferi ön ayarı',
  'billing.bulletExports': 'EPUB 3, DOCX, PDF, HTML ve Royal Road dışa aktarımı',
  'billing.unlockCta': 'Stüdyo Kilidi’ni aç · {{price}}',
  'billing.restoreCta': 'Satın almayı geri yükle',
  'billing.activeTitle': 'Stüdyo Kilidi etkin',
  'billing.activeSub':
    'Tüm Kitap Stilleri, Hikâye Efektleri, Sahne Atmosferleri ve dışa aktarma biçimleri bu cihazda açık.',
  'billing.lockedBadge': 'Stüdyo Kilidi',
  'billing.unlockToInsert': 'Eklemek için Stüdyo Kilidi’ni aç',
  'billing.notice.purchased': 'Stüdyo Kilidi etkinleştirildi.',
  'billing.notice.restored': 'Satın alma geri yüklendi.',
  'billing.notice.pending':
    'Ödeme Google Play’de bekleniyor. Stüdyo Kilidi onaylandığında etkinleşir.',
  'billing.notice.notOwned':
    'Bu Google hesabında önceki bir Stüdyo Kilidi satın alımı bulunamadı.',
  'billing.error.unavailable':
    'Google Play Faturalandırma şu anda kullanılamıyor. İnternete bağlanıp tekrar deneyin.',
  'billing.error.failed': 'İstek tamamlanamadı. Lütfen tekrar deneyin.',
  'billing.settingsTitle': 'Stüdyo Kilidi',
  'billing.settingsLockedSub': 'Tüm stiller, efektler ve dışa aktarımlar',
  'billing.settingsUnlockedSub': 'Bu cihazda etkin',
  'billing.unlockedLabel': 'Etkin',
  'billing.devToggle': 'Stüdyo Kilidi (geliştirici ayarı)',
  'billing.devToggleSub': 'Yalnızca hata ayıklama derlemeleri',
};
