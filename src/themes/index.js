// 테마 목록. 새 테마를 만들면 여기에 파일 이름을 한 줄 추가해요. (자세한 방법: docs/테마-만들기.md)
// 테마 파일 하나에 오류가 있어도 다른 테마는 그대로 돌아가도록, 파일마다 따로 불러와요.
export const THEME_FILES = [
  './study.js',
  './clocktower.js',
  './hospital.js',
  './school-nightmare.js',
  './night-train.js',
  './mudang.js',
  './deep-station.js',
  './royal-archive.js',
  './winter-post.js',
  './bikini-abyss.js',
  './smart-home.js',
  './pyongyang-hotel.js',
  './closed-park.js',
  './rewind-house.js',
  './rookie-reaper.js',
  './orbital-heist.js',
  './mount-asylum.js',
];

// 각 파일을 불러와서 테마 목록을 돌려줘요. 불러오지 못한 테마는 "오류로 쉬는 중"으로 남겨요.
export async function loadThemes(files = THEME_FILES) {
  const results = await Promise.allSettled(files.map((f) => import(f)));
  return results.map((r, i) => {
    if (r.status === 'fulfilled' && r.value && r.value.default && r.value.default.id) return r.value.default;
    console.error('테마를 불러오지 못했어요:', files[i], r.reason || '(export default가 없어요)');
    return { id: 'broken-' + i, level: '!', name: files[i].replace('./', ''), desc: '오류가 있어서 잠시 쉬어요', ready: false, broken: true };
  });
}
