// Server imports only. The browser never needs the API key or an upstream URL with credentials.
const { templateId, getCustomJSON } = require('./template')
const { productData, secureLink } = require('./product')

const videoRequests = 'https://api.videomatik.com.br/v1/video-requests'
const playerTemplate = `https://player.videomatik.com.br/api/template/${templateId}/default`
const compositionId = 'default'

function failure(status) {
  return Object.assign(new Error('Serviço de vídeo indisponível.'), { status })
}

function validPost(headers) {
  if (!/^application\/json\s*(?:;|$)/i.test(headers['content-type'] || '')) return false
  if (headers['sec-fetch-site'] && headers['sec-fetch-site'] !== 'same-origin') return false
  try {
    const origin = new URL(headers.origin)
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)
    return origin.origin === headers.origin && origin.host === headers.host
      && (origin.protocol === 'https:' || (local && origin.protocol === 'http:'))
  } catch {
    return false
  }
}

function allowedImage(image, extra = process.env.DEMO_IMAGE_HOSTS || '') {
  const url = secureLink(image)
  return !!url && (url.hostname === 'storage.videomatik.com.br'
    || extra.split(',').some((host) => host.trim().toLowerCase() === url.hostname))
}

function validId(id) {
  return typeof id === 'string' && /^[a-z0-9_-]{21}$/i.test(id)
}

function statusFields(job) {
  if (!['created', 'waiting', 'queued', 'rendering', 'finished', 'error'].includes(job?.state)) {
    throw failure(502)
  }
  const downloadURL = job.state === 'finished' ? job.downloadURL : null
  if (job.state === 'finished' && !secureLink(downloadURL)) throw failure(502)
  return { state: job.state, downloadURL }
}

function retailService(key = process.env.VIDEOMATIK_SERVER_API_KEY, send = fetch) {
  async function request(url, data) {
    if (!key) throw failure(503)
    let response
    try {
      response = await send(url, {
        method: data ? 'POST' : 'GET',
        headers: { authorization: key, 'content-type': 'application/json' },
        body: data && JSON.stringify(data),
        signal: AbortSignal.timeout(15000),
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
      })
      if (response.ok) return await response.json()
    } catch {
      throw failure(502)
    }
    throw failure([404, 429].includes(response.status) ? response.status : 502)
  }

  function publicResult(value) {
    const json = JSON.stringify(value)
    if (json.includes(key) || json.includes(encodeURIComponent(key))) throw failure(502)
    return value
  }

  return {
    async create(input) {
      const data = productData(input)
      if (!data || !allowedImage(data.image)
        || (input.templateId !== undefined && input.templateId !== templateId)
        || (input.compositionId !== undefined && input.compositionId !== compositionId)) {
        throw failure(400)
      }
      const created = await request(videoRequests, {
        templateId, compositionId, customJSON: getCustomJSON(data),
      })
      if (!validId(created?.id)) throw failure(502)
      return publicResult({ id: created.id })
    },
    async status(id) {
      if (!validId(id)) throw failure(404)
      const record = await request(`${videoRequests}/${id}`)
      if (record?.id !== id || record.templateId !== templateId
        || (record.compositionId && record.compositionId !== compositionId)) throw failure(404)
      return publicResult(statusFields(record.renderJob))
    },
    async preview() {
      const value = await request(playerTemplate)
      const animation = value?.animJSON
      if (!Array.isArray(animation?.assets) || !Array.isArray(animation?.layers)
        || !(animation.fr > 0 && animation.w > 0 && animation.h > 0
          && animation.op > animation.ip)) {
        throw failure(502)
      }
      return publicResult(animation)
    },
  }
}

module.exports = {
  validPost, allowedImage, validId, statusFields, retailService,
}
