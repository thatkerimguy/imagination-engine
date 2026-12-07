// Spanish copy for Help & Legal bodies.
import type { enHelp } from './en-help.ts';

export const esHelp: Record<keyof typeof enHelp, string> = {
  'help.body.fmt.bold': 'Negrita',
  'help.body.fmt.italic': 'Cursiva',
  'help.body.fmt.underline': 'Subrayado',
  'help.body.fmt.strike': 'Tachado',
  'help.body.fmt.highlight': 'Resaltado',
  'help.body.markupNote':
    'Los diálogos y las pausas de escena son bloques propios: añádelos desde el menú + Insertar del Editor de capítulos.',
  'help.body.shortcuts': 'Atajos de teclado',
  'help.body.replayTour': 'Repetir el recorrido de bienvenida',
  'help.body.backup.folder.title': 'Carpeta de copia externa',
  'help.body.backup.folder.body':
    'En Android, vincula una carpeta en Ajustes › Copias y carpeta externa. Tus libros se replican allí y sobreviven a un cambio de teléfono.',
  'help.body.backup.trash.title': 'Papelera de 30 días',
  'help.body.backup.trash.body':
    'Lo eliminado descansa en la Papelera 30 días. Puedes restaurarlo en cualquier momento antes de que termine.',
  'help.body.backup.epub.title': 'Exportar a EPUB 3',
  'help.body.backup.epub.body':
    'Compila una novela en un archivo EPUB 3 para lectores electrónicos. Los efectos interactivos pasan a texto sereno.',
  'help.body.backup.web.title': 'Publicación web',
  'help.body.backup.web.body':
    'Publica una novela en un enlace para compartir y retírala cuando quieras desde la misma pantalla.',
  'help.body.new.1':
    'Editor de prosa continuo con diálogos, pausas de escena y vista previa sin conexión.',
  'help.body.new.2':
    'Efectos de historia en tres capas: 34 objetos en línea más sonido, partículas e iluminación de escena.',
  'help.body.new.3':
    'Doce estilos de libro calibrados con texturas de papel oscuras y claras.',
  'help.body.new.4': 'Copias en carpeta externa, Papelera de 30 días y exportación limpia a EPUB 3.',
  'help.body.licensesTitle': 'Licencias de código abierto',
  'help.body.lic.fontsNotice':
    'Copyright de sus respectivos autores, distribuidas a través de Google Fonts.',
  'help.body.lic.threeName': 'Three.js (solo lector web)',
  'help.body.ofl':
    'Las fuentes incluidas tienen licencia SIL Open Font License 1.1: se pueden usar, incrustar y compartir libremente con sus avisos de copyright, pero no venderse por separado.',
  'help.body.mit':
    'MIT: se concede permiso, sin coste, para usar, copiar, modificar y distribuir el software, siempre que se conserven el aviso de copyright y de permiso. El software se ofrece «tal cual», sin garantía.',
  'help.body.privacy':
    'Lo que escribes se queda en este dispositivo. No se sube nada salvo que publiques tú mismo una novela. No hace falta cuenta para leer ni escribir.',
  'help.body.terms':
    'Eres dueño de lo que escribes y responsable de lo que publicas. El contenido publicado debe cumplir las condiciones de publicación y puede retirarse si no lo hace.',
};
