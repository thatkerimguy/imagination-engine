import { describe, expect, it } from 'vitest';
import { createMemoryDatabase } from '../db/memory-driver.ts';
import { NovelRepository } from '../store/repository.ts';
import {
  BACKUP_PROMPT_WORD_THRESHOLD,
  DEFAULT_BACKUP_SETTINGS,
  loadBackupSettings,
  saveBackupSettings,
  shouldShowBackupPrompt,
} from './backup-settings.ts';

describe('1,000-word automatic backup prompt', () => {
  it('stays hidden at or below 1,000 words and shows once exceeded', () => {
    expect(shouldShowBackupPrompt(0, DEFAULT_BACKUP_SETTINGS)).toBe(false);
    expect(shouldShowBackupPrompt(BACKUP_PROMPT_WORD_THRESHOLD, DEFAULT_BACKUP_SETTINGS)).toBe(
      false,
    );
    expect(shouldShowBackupPrompt(BACKUP_PROMPT_WORD_THRESHOLD + 1, DEFAULT_BACKUP_SETTINGS)).toBe(
      true,
    );
  });

  it('hides when an external SAF backup folder is configured', () => {
    expect(
      shouldShowBackupPrompt(2500, {
        ...DEFAULT_BACKUP_SETTINGS,
        safFolderUri: 'content://tree/Documents',
      }),
    ).toBe(false);
  });

  it('persists dismissal via saveBackupSettings', async () => {
    const repo = new NovelRepository(createMemoryDatabase());
    const saved = await saveBackupSettings(repo, { backupPromptDismissedAt: 1_700_000_000_000 });
    expect(shouldShowBackupPrompt(3000, saved)).toBe(false);
    const reloaded = await loadBackupSettings(repo);
    expect(reloaded.backupPromptDismissedAt).toBe(1_700_000_000_000);
    expect(shouldShowBackupPrompt(3000, reloaded)).toBe(false);
  });
});
