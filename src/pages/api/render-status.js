import { retailService } from '../../videomatikAPI'

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'method_not_allowed' })
  }
  try {
    const status = await retailService().status(req.query.videoRequestId)
    return res.status(200).json(status)
  } catch (error) {
    return res.status(error.status || 502).json({ error: 'status_unavailable' })
  }
}
