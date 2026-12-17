import { owner, previewAllowed } from '@/lib/session'
import { snapshot, demo, ownerLogin } from '@/lib/store'
import { Editor, Login } from './Editor'
import './editor.css'
export const metadata = { title: 'Private journal', robots: { index: false, follow: false } }
export default async function Admin() {
  const token = await owner()
  if (token) return <Editor data={await snapshot(token)} demo={demo} />
  const preview = await previewAllowed()
  return (
    <div className="wrap closing">
      <p className="eyebrow">Owner access</p>
      <h1>Private journal</h1>
      {preview || ownerLogin ? (
        <Login preview={preview} />
      ) : (
        <p className="excerpt">
          Authoring is disabled here. For the local preview use the development server on localhost.
          For live editing configure the owner account.
        </p>
      )}
    </div>
  )
}
