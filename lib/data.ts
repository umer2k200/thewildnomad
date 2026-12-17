import { cache } from 'react'
import { publicSite } from './model'
import { published, snapshot } from './store'
import { publication } from './publication'
import journal from '../published/journal.json'
export { demo } from './store'

// A configured database remains authoritative, even when empty or unreachable.
const release = published ? publication(journal, true).site : undefined
export const readSite = cache(async () => release ?? publicSite((await snapshot()).content))
