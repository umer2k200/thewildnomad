import { cache } from 'react'
import { publicSite } from './model'
import { snapshot } from './store'
export { demo } from './store'
export const readSite = cache(async () => publicSite((await snapshot()).content))
