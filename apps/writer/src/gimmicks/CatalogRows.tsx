// Shared virtualized BlueprintCard list of the Cue Picker (collection pages and search results).
import type { GimmickBlueprint } from '@kn/core/gimmicks';
import type { BookVisualDna, ResolvedVisualDna } from '@kn/core/dna';
import { useCallback, type ReactNode } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { useBilling } from '../billing/BillingProvider.tsx';
import { isBlueprintUnlocked } from '../billing/entitlement.ts';
import type { CatalogEntry } from '../db/catalog-repo.ts';
import { space } from '../ui/tokens.ts';
import { BlueprintCard, CARD_HEIGHT } from './BlueprintCard.tsx';

export interface CatalogRowsProps {
  items: CatalogEntry[];
  dna: BookVisualDna;
  look: ResolvedVisualDna;
  favorites: ReadonlySet<string>;
  onInsert(bp: GimmickBlueprint): void;
  onToggleFavorite(id: string): void;
  onPreview(bp: GimmickBlueprint): void;
  testID: string;
  accessibilityLabel: string;
}

const keyOf = (e: CatalogEntry): string => e.row.id;

export function CatalogRows(p: CatalogRowsProps): ReactNode {
  const { dna, look, favorites, onInsert, onToggleFavorite, onPreview } = p;
  const { unlocked } = useBilling();
  const render = useCallback(
    ({ item }: { item: CatalogEntry }) =>
      item.blueprint ? (
        <BlueprintCard
          blueprint={item.blueprint}
          dna={dna}
          look={look}
          favorite={favorites.has(item.row.id)}
          locked={!isBlueprintUnlocked(item.row.id, unlocked)}
          onInsert={onInsert}
          onToggleFavorite={onToggleFavorite}
          onPreview={onPreview}
        />
      ) : null,
    [dna, look, favorites, unlocked, onInsert, onToggleFavorite, onPreview],
  );
  return (
    <FlatList
      data={p.items}
      renderItem={render}
      keyExtractor={keyOf}
      getItemLayout={(_, index) => ({ length: CARD_HEIGHT, offset: CARD_HEIGHT * index, index })}
      initialNumToRender={10}
      maxToRenderPerBatch={12}
      windowSize={7}
      removeClippedSubviews
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.pad}
      style={styles.list}
      testID={p.testID}
      accessibilityLabel={p.accessibilityLabel}
    />
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: space.lg, gap: space.xs },
  list: { flex: 1 },
});
