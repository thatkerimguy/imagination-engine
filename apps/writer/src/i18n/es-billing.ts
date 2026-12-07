// Spanish Studio Unlock copy (OVERHAUL-08B). Must mirror every key of en-billing.ts.
import type { enBilling } from './en-billing.ts';

export const esBilling: Record<keyof typeof enBilling, string> = {
  'billing.sheetTitle': 'Desbloqueo Studio',
  'billing.sheetSub': 'Compra única · Sin suscripción · Funciona sin conexión',
  'billing.oneTimeBadge': 'Pago único',
  'billing.bulletStyles': 'Los 12 Estilos del libro y ajuste personalizado completo',
  'billing.bulletEffects': 'Los 34 Efectos de historia y 18 presets de Atmósfera de escena',
  'billing.bulletExports': 'Exportación a EPUB 3, DOCX, PDF, HTML y Royal Road',
  'billing.unlockCta': 'Desbloquear Studio · {{price}}',
  'billing.restoreCta': 'Restaurar compra',
  'billing.activeTitle': 'Desbloqueo Studio activo',
  'billing.activeSub':
    'Todos los Estilos del libro, Efectos de historia, Atmósferas de escena y formatos de exportación están desbloqueados en este dispositivo.',
  'billing.lockedBadge': 'Desbloqueo Studio',
  'billing.unlockToInsert': 'Desbloquea Studio para insertar',
  'billing.notice.purchased': 'Desbloqueo Studio activado.',
  'billing.notice.restored': 'Compra restaurada.',
  'billing.notice.pending':
    'El pago está pendiente en Google Play. El Desbloqueo Studio se activa al confirmarse.',
  'billing.notice.notOwned':
    'No se encontró una compra previa de Desbloqueo Studio en esta cuenta de Google.',
  'billing.error.unavailable':
    'Google Play Billing no está disponible en este momento. Conéctate a internet e inténtalo de nuevo.',
  'billing.error.failed': 'No se pudo completar la solicitud. Inténtalo de nuevo.',
  'billing.settingsTitle': 'Desbloqueo Studio',
  'billing.settingsLockedSub': 'Todos los estilos, efectos y exportaciones',
  'billing.settingsUnlockedSub': 'Desbloqueado en este dispositivo',
  'billing.unlockedLabel': 'Desbloqueado',
  'billing.devToggle': 'Desbloqueo Studio (anulación dev)',
  'billing.devToggleSub': 'Solo compilaciones de depuración',
};
