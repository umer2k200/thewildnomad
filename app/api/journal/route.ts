import { owner, denied } from '@/lib/session'
import { siteSchema } from '@/lib/model'
import { save } from '@/lib/store'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
export async function PUT(req: Request) {
  const token = await owner(req)
  if (!token) return denied()
  const result = z
    .object({ revision: z.number().int().nonnegative(), content: siteSchema })
    .safeParse(await req.json().catch(() => null))
  if (!result.success)
    return Response.json(
      {
        error: result.error.issues
          .slice(0, 3)
          .map((i) => i.path.join('.') + ' — ' + i.message)
          .join(' · '),
      },
      { status: 422 },
    )
  const { revision, content } = result.data
  try {
    if (!(await save(token, revision, content)))
      return Response.json(
        { error: 'Changed in another tab. Reload before saving.' },
        { status: 409 },
      )
    revalidatePath('/', 'layout')
    return Response.json({ revision: revision + 1 })
  } catch {
    return Response.json(
      { error: 'Save failed. Check storage and media configuration.' },
      { status: 500 },
    )
  }
}
