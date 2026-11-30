// Gate 3 sample-mechanic rule: sampleProps may not show a different variant than defaultProps.
import { describe, expect, it } from 'vitest';
import { sampleMechanicIssues } from './critic-gates.mjs';

const variants = { 'audio-stinger': { key: 'foley', values: ['thunder', 'unsheathe'] } };
const bp = (sample) => ({
  engine: 'audio-stinger',
  defaultProps: { foley: 'thunder' },
  sampleProps: sample,
});

describe('G3 sampleProps mechanic match', () => {
  it('fails when the sample variant differs from the default', () => {
    expect(sampleMechanicIssues(bp({ foley: 'unsheathe' }), variants)).toEqual([
      'G3: sampleProps.foley "unsheathe" must match defaultProps "thunder"',
    ]);
  });
  it('passes when equal, when unset, or for engines without a variant key', () => {
    expect(sampleMechanicIssues(bp({ foley: 'thunder' }), variants)).toEqual([]);
    expect(sampleMechanicIssues(bp({ label: 'x' }), variants)).toEqual([]);
    expect(sampleMechanicIssues({ ...bp({}), engine: 'bespoke-3d' }, variants)).toEqual([]);
  });
});
