export const wrapPage = (page: number, count: number) => ((page % count) + count) % count

export function dragPage(origin: number, distance: number, width: number) {
  const nearest = Math.round(origin)
  return Math.max(nearest - 1, Math.min(nearest + 1, origin - distance / Math.max(1, width)))
}

export function releasePage(origin: number, shown: number, distance: number) {
  return Math.abs(distance) > 32 ? Math.round(origin) - Math.sign(distance) : Math.round(shown)
}
