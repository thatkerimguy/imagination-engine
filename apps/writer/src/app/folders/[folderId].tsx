// A Notes sub-folder, protected by ItemLockGate when locked.
import { useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { NotesWorkspace } from '../../notes/NotesWorkspace.tsx';
import { ItemLockGate } from '../../security/LockGate.tsx';

export default function FolderScreen(): ReactNode {
  const { folderId } = useLocalSearchParams<{ folderId: string }>();
  return (
    <ItemLockGate itemId={folderId} title="Folder">
      <NotesWorkspace folderId={folderId} />
    </ItemLockGate>
  );
}
