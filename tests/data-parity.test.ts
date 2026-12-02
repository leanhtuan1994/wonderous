import { expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { artifactImageUrl, collectibles, getTimelineEvents, getWonders, highlights, photoUrl, strings, t } from '../src/data';

// Digests of the Dart constructors and ARB strings at Flutter revision 30ccc36.
// Normalize map key order while retaining list order, duplicate records and exact strings.
function digest(value: unknown): string {
  const serialized = JSON.stringify(value, (_, item) => {
    if (!item || Array.isArray(item) || typeof item !== 'object') return item;
    return Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]]));
  });
  return createHash('sha256').update(serialized).digest('hex');
}

test('all fields and list order match the original Dart catalog in both languages', () => {
  expect(digest(getWonders('en'))).toBe('70038922eac6efdad363bc884fc5ad2e1f619529f5ac466a77a084737ffa985c');
  expect(digest(getWonders('zh'))).toBe('4580e0bb550c32918bf0fd60f79d2d9cc7e3fae9b062983603b777bd18c0d134');
  expect(digest(strings.en)).toBe('32eca4668858fad95c358ab666891dc7f3ca42272c1ba6bcb65748fa46c7896f');
  expect(digest(strings.zh)).toBe('e8679b5d6bdac6d398ce70a8f9477d0c36fb81a5ad7d2fbe84e7546a6574432c');
  expect(digest(getTimelineEvents('en'))).toBe('7fa41042deeb28da44dc82c9152b5c3aa4574023f29d3c865efc9aa833a92c23');
  expect(digest(getTimelineEvents('zh'))).toBe('f1ae260f8e219592299d5244fdc34791a5a8cf71ea8ab6e1a2903f8a7bc4e079');
  expect(digest(collectibles)).toBe('6dee0b89e8832111f9de427933d34e22b73f92c3dc50dd055147db225eff4622');
  expect(digest(highlights)).toBe('1fa681e294d3bc64823428f9b3d26f043b39c7c8c6ccc06b41bd42280dea0fa3');
});

test('locales share museum search records and use the translated parameter order', () => {
  expect(getWonders('zh')[0].searchData).toBe(getWonders('en')[0].searchData);
  expect(t('en', 'collectionLabelCount', { total: 24, count: 3 })).toBe('3 of 24');
  expect(t('zh', 'collectionLabelCount', { total: 24, count: 3 })).toBe('3/24');
});

test('self-hosted media routes use the source filenames and sizes', () => {
  expect(photoUrl('eq4OpDuGN7w', 1600)).toBe('https://www.wonderous.info/unsplash/eq4OpDuGN7w-1600.jpg');
  expect(artifactImageUrl(79091, 'small')).toBe('https://www.wonderous.info/met/79091_600.jpg');
  expect(artifactImageUrl('79091', 'medium')).toBe('https://www.wonderous.info/met/79091_2000.jpg');
  expect(artifactImageUrl(79091)).toBe('https://www.wonderous.info/met/79091.jpg');
});
