import { retailService, validPost } from '../../videomatikAPI'

export const config = { api: { bodyParser: { sizeLimit: '32kb' } } }

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'method_not_allowed' })
  }
  if (!validPost(req.headers)) return res.status(403).json({ error: 'invalid_request' })
  try {
    const created = await retailService().create(req.body)
    return res.status(200).json(created)
  } catch (error) {
    return res.status(error.status || 502).json({ error: 'render_unavailable' })
  }
}
