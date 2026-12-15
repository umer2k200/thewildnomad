import { categories, type Ride } from './model'
export function expenses(r: Ride, side: 'mine' | 'group', category?: (typeof categories)[number]) {
  const entries = r.expenses.filter((e) => !category || e.category === category)
  if (!entries.length || entries.some((e) => e[side] == null)) return
  if (!category && categories.some((k) => !entries.some((e) => e.category === k))) return
  return entries.reduce((s, e) => s + (e[side] ?? 0), 0)
}
