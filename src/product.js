const { getCustomJSON } = require('./template')

function secureLink(raw) {
  if (typeof raw !== 'string' || raw.length > 8192) return null
  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
    return url
  } catch {
    return null
  }
}

function productData(value, draft = false) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const {
    name, price, image, description = '',
  } = value
  if (typeof name !== 'string' || name.length > 256 || (!draft && !name.trim())
    || typeof description !== 'string' || description.length > 4096
    || !['number', 'string'].includes(typeof price) || !secureLink(image)) return null
  const clean = String(price).trim().replace(',', '.') || (draft ? '0' : '')
  if (!/^\d{1,12}(?:\.\d{1,6})?$/.test(clean)) return null
  return {
    name, description, price: clean, image,
  }
}

// Paths come exclusively from the retail template shipped with this app.
function personalize(template, data) {
  const result = structuredClone(template)
  const fields = getCustomJSON(data)
  function layer(path) {
    return path.replace(/\[(\d+)\]/g, '.$1').split('.').reduce((value, part) => value?.[part], result)
  }
  fields.images.forEach(({ path, source }) => {
    const asset = layer(path)
    if (asset) Object.assign(asset, { p: source, u: '', e: 1 })
  })
  fields.texts.forEach(({ path, value }) => {
    const row = layer(path)
    if (row?.s) row.s.t = value.replace(/\r?\n/g, '\r')
  })
  fields.shapes.forEach(({ path, color }) => {
    const fill = layer(path)?.c
    if (fill?.a === 0 && Array.isArray(fill.k)) {
      const rgb = color.slice(1).match(/../g).map((hex) => parseInt(hex, 16) / 255)
      fill.k = [...rgb, ...fill.k.slice(3)]
    }
  })
  return result
}

module.exports = { productData, secureLink, personalize }
