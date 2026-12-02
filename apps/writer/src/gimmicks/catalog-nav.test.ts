import { ENGINE_IDS } from '@kn/core/gimmicks';
import { DNA_ARCHETYPE_IDS, dnaCategoryOf } from '@kn/core/dna/archetypes';
import { beforeEach, describe, expect, it } from 'vitest';
import { t } from '../i18n/i18n.ts';
import {
  backAction,
  backRoute,
  canGoBack,
  defaultCategory,
  familiesInRows,
  filterForRoute,
  headerTitleKey,
  HUB,
  orderByIds,
  recallRoute,
  rememberRoute,
  HUB_TABS,
  routeQuery,
  savedIds,
  subFilterOf,
  withSubFilter,
  type CatalogRoute,
} from './catalog-nav.ts';
import { EFFECT_FAMILIES, familyCounts, unmappedEngines } from './effect-families.ts';

const item = (id: string, engine: string, genre: string) => ({ row: { id, engine, genre } });

describe('effect families', () => {
  it('maps every engine to exactly one family', () => {
    expect(unmappedEngines()).toEqual([]);
    const all = EFFECT_FAMILIES.flatMap((f) => [...f.engines]);
    expect(all).toHaveLength(ENGINE_IDS.length);
    expect(new Set(all).size).toBe(all.length);
    expect(EFFECT_FAMILIES).toHaveLength(6);
  });
  it('counts blueprints per family', () => {
    const c = familyCounts([{ engine: 'frame-hud' }, { engine: 'chat-thread' }, { engine: 'x' }]);
    expect(c).toMatchObject({ panels: 1, messages: 1, prose: 1, documents: 0 });
  });
});

describe('3-tab picker', () => {
  it('has Genres | Effects | Saved tabs', () =>
    expect(HUB_TABS).toEqual(['genres', 'effects', 'saved']));
  it('Saved = favorites then non-favorite recents', () => {
    expect(savedIds(['a', 'b'], ['c', 'a'])).toEqual(['a', 'b', 'c']);
    expect(routeQuery({ page: 'saved' }, [], [])).toBeNull();
    expect(routeQuery({ page: 'saved' }, ['a'], ['b'])).toMatchObject({ ids: ['a', 'b'] });
    expect(headerTitleKey({ page: 'saved' }, '')).toBe('picker.tab.saved');
  });
  it('names the 6 effect families', () => {
    expect(EFFECT_FAMILIES.map((f) => t(f.labelKey))).toEqual([
      'Panels',
      'Documents',
      'Messages',
      'Text & Notes',
      'Meters & Mood',
      'Audio & Props',
    ]);
  });
});

describe('default category', () => {
  it('follows the DNA', () => {
    expect(defaultCategory('noir-rain')).toBe('speculative');
    expect(defaultCategory('holographic-system')).toBe('speculative');
    expect(defaultCategory('antique-parchment')).toBe('speculative');
    expect(defaultCategory('classified-dossier')).toBe('grounded');
    expect(defaultCategory('editorial-minimal')).toBe('grounded');
    expect(defaultCategory({ custom: true })).toBe('speculative');
    expect(defaultCategory(undefined)).toBe('speculative');
    for (const id of DNA_ARCHETYPE_IDS.filter((i) => dnaCategoryOf(i) === 'grounded'))
      expect(defaultCategory(id)).toBe('grounded');
  });
});

describe('routes', () => {
  beforeEach(() => rememberRoute(HUB));
  it('goes back to the hub only from sub-pages', () => {
    expect(canGoBack(HUB)).toBe(false);
    expect(canGoBack({ page: 'all' })).toBe(true);
    expect(backRoute()).toEqual(HUB);
  });
  it('builds the query per page', () => {
    expect(routeQuery(HUB, ['a'], ['b'])).toBeNull();
    expect(routeQuery({ page: 'favorites' }, [], ['b'])).toBeNull();
    expect(routeQuery({ page: 'favorites' }, ['a'], [])).toMatchObject({ ids: ['a'] });
    expect(routeQuery({ page: 'recent' }, [], ['b'])).toMatchObject({ ids: ['b'] });
    expect(routeQuery({ page: 'recent' }, [], [])).toBeNull();
    expect(routeQuery({ page: 'genre', genre: 'litrpg' }, [], [])).toMatchObject({
      genre: 'litrpg',
    });
    expect(routeQuery({ page: 'all' }, [], [])).toEqual({ limit: 1500 });
    expect(routeQuery({ page: 'family', familyId: 'prose' }, [], [])).toEqual({ limit: 1500 });
  });
  it('filters by family + category and genre + family', () => {
    const items = [
      item('1', 'frame-hud', 'litrpg'),
      item('2', 'frame-hud', 'mystery'),
      item('3', 'chat-thread', 'litrpg'),
    ];
    const fam: CatalogRoute = { page: 'family', familyId: 'panels' };
    expect(filterForRoute(fam, items)).toHaveLength(2);
    expect(
      filterForRoute({ ...fam, categoryFilter: 'grounded' } as CatalogRoute, items).map(
        (e) => e.row.id,
      ),
    ).toEqual(['2']);
    const genre: CatalogRoute = { page: 'genre', genre: 'litrpg', familyFilter: 'messages' };
    expect(filterForRoute(genre, items).map((e) => e.row.id)).toEqual(['3']);
    expect(filterForRoute({ page: 'all' }, items)).toHaveLength(3);
  });
  it('round-trips sub-filters', () => {
    const g = withSubFilter({ page: 'genre', genre: 'scifi' }, 'prose');
    expect(subFilterOf(g)).toBe('prose');
    expect(subFilterOf(withSubFilter(g, 'all'))).toBe('all');
    const f = withSubFilter({ page: 'family', familyId: 'audio3d' }, 'grounded');
    expect(subFilterOf(f)).toBe('grounded');
    expect(withSubFilter({ page: 'all' }, 'x')).toEqual({ page: 'all' });
  });
  it('orders by ids and lists present families', () => {
    const items = [item('a', 'frame-hud', 'g'), item('b', 'chat-thread', 'g')];
    expect(orderByIds(items, ['b', 'a']).map((e) => e.row.id)).toEqual(['b', 'a']);
    expect(familiesInRows(items)).toEqual(['panels', 'messages']);
  });
  it('remembers the last route', () => {
    expect(recallRoute()).toEqual(HUB);
    rememberRoute({ page: 'recent' });
    expect(recallRoute()).toEqual({ page: 'recent' });
  });
});

describe('sub-page global search header (OVERHAUL-06A)', () => {
  const seals: CatalogRoute = { page: 'family', familyId: 'documents' };

  it('flips a sub-page title to "Search all story effects" while a query is active', () => {
    expect(headerTitleKey(seals, '')).toBe('catalog.family.documents');
    expect(headerTitleKey(seals, 'barometer')).toBe('catalog.searchAllTitle');
    expect(headerTitleKey(HUB, '  ')).toBe('catalog.title');
    expect(t(headerTitleKey(seals, 'barometer'))).toBe('Search all story effects');
    expect(t(headerTitleKey(seals, 'barometer'), undefined, 'tr')).toBe('Tüm efektlerde ara');
  });

  it('Back clears the search first and keeps the exact sub-page, then pops to the hub', () => {
    expect(backAction(seals, 'barometer')).toBe('clear-search');
    expect(backAction(seals, '')).toBe('hub');
    expect(backAction(HUB, 'barometer')).toBe('clear-search');
    expect(backAction(HUB, '')).toBe('close');
  });
});
