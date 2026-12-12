const { test } = require('node:test')
const assert = require('node:assert/strict')
const { templateId } = require('../src/template')
const { productData, personalize } = require('../src/product')
const {
  retailService, validPost, allowedImage, statusFields, validId,
} = require('../src/videomatikAPI')

const image = 'https://storage.videomatik.com.br/static/test.png?sig=example'
const item = { name: 'Produto', description: 'Descrição', price: '1500', image }
const id = 'x9_zcdQ5UV-nW6LNpnndv'
const ready = {
  id, templateId, compositionId: 'default', user: 'internal',
  renderJob: { state: 'finished', downloadURL: 'https://storage.videomatik.com.br/example.mp4?sig=keep', diagnostic: 'internal' },
}
const key = 'fixture-only'
const post = {
  origin: 'https://shop.example', host: 'shop.example',
  'content-type': 'application/json;charset=utf-8', 'sec-fetch-site': 'same-origin',
}

test('parse typed products, decimal prices and blank draft fields', () => {
  assert.deepEqual(productData(item), item)
  assert.equal(productData({ ...item, price: 12.5 }).price, '12.5')
  assert.equal(productData({ ...item, price: '12,50' }).price, '12.50')
  assert.equal(productData({ ...item, name: '', price: '' }, true).price, '0')
  assert.deepEqual(productData({ ...item, extra: 'unused' }), item)
})

test('reject malformed or oversized input before any provider work', () => {
  for (const value of [undefined, null, [], true, {}, { ...item, price: 'Infinity' }, { ...item, name: [] },
    { ...item, price: -1 }, { ...item, image: 'not a URL' }, { ...item, name: 'x'.repeat(30000) }]) {
    assert.equal(productData(value), null)
  }
})

test('new demo writes require same-origin JSON', () => {
  assert.ok(validPost(post))
  assert.ok(validPost({ ...post, origin: 'http://localhost:3000', host: 'localhost:3000' }))
  for (const diff of [{ origin: 'https://other.example' }, { origin: null }, { 'sec-fetch-site': 'same-site' },
    { 'content-type': 'text/plain' }, { origin: 'http://shop.example' }]) {
    assert.ok(!validPost({ ...post, ...diff }))
  }
})

test('approved images keep the full query and disallow credentials and lookalike hosts', () => {
  assert.ok(allowedImage(image))
  assert.ok(allowedImage('https://images.example/file', 'media.example, images.example'))
  for (const invalid of ['http://storage.videomatik.com.br/file', 'https://storage.videomatik.com.br.other.example/file',
    'https://user@storage.videomatik.com.br/file', 'https://storage.videomatik.com.br:1234/file']) {
    assert.ok(!allowedImage(invalid))
  }
})

test('fixed public template, composition, local product mapping and selected fields only', async () => {
  const calls = []
  const service = retailService(key, async (url, config) => {
    calls.push(url)
    assert.equal(config.headers.authorization, key)
    assert.equal(config.redirect, 'error')
    assert.equal(config.credentials, 'omit')
    assert.ok(!url.includes(key))
    const body = JSON.parse(config.body)
    assert.deepEqual(Object.keys(body).sort(), ['compositionId', 'customJSON', 'templateId'])
    assert.equal(body.templateId, templateId)
    assert.equal(body.compositionId, 'default')
    assert.equal(body.customJSON.images[1].source, image)
    assert.equal(body.customJSON.texts[1].value, 'R$ 1.500,00')
    return Response.json(ready)
  })
  assert.deepEqual(await service.create({ ...item, templateId, actions: ['discard'] }), { id })
  assert.deepEqual(calls, ['https://api.videomatik.com.br/v1/video-requests'])
})

test('reject requests for other templates, compositions or sources without sending them', async () => {
  let count = 0
  const service = retailService(key, async () => { count += 1 })
  for (const diff of [{ templateId: 'other' }, { compositionId: 'other' }, { price: null }, { image: 'https://unknown.example/file' }]) {
    await assert.rejects(service.create({ ...item, ...diff }), { status: 400 })
  }
  assert.equal(count, 0)
})

test('existing public IDs and download signatures survive while internal metadata is omitted', async () => {
  assert.ok(validId(id))
  const service = retailService(key, async (url, config) => {
    assert.equal(url, `https://api.videomatik.com.br/v1/video-requests/${id}`)
    assert.equal(config.method, 'GET')
    assert.equal(config.redirect, 'error')
    return Response.json(ready)
  })
  assert.deepEqual(await service.status(id), { state: 'finished', downloadURL: ready.renderJob.downloadURL })
  assert.deepEqual(statusFields({ state: 'rendering', logs: ['private'] }), { state: 'rendering', downloadURL: null })
  assert.doesNotMatch(JSON.stringify(statusFields({ state: 'error', error: { message: 'private' } })), /private/)
  assert.throws(() => statusFields({ state: 'finished', downloadURL: 'file:///invalid' }))
})

test('only the requested demo job is returned', async () => {
  for (const diff of [{ templateId: 'other' }, { id: 'Y6_zcdQ5UV-nW6LNpnndv' }, { compositionId: 'other' }]) {
    const service = retailService(key, async () => Response.json({ ...ready, ...diff }))
    await assert.rejects(service.status(id), { status: 404 })
  }
  for (const invalid of [null, '123', [id], id + '/', '../', 'x'.repeat(400)]) assert.ok(!validId(invalid))
})

test('provider credentials, error bodies and transport errors never appear in public failures', async () => {
  for (const send of [
    async () => new Response(key, { status: 401 }),
    async () => new Response(key),
    async () => { throw new Error(key) },
  ]) {
    await assert.rejects(retailService(key, send).status(id), (err) => err.status === 502 && !err.message.includes(key))
  }
  await assert.rejects(retailService('', () => assert.fail()).create(item), { status: 503 })
})

test('preview uses the existing fixed player server and delivers only a template', async () => {
  const animation = { w: 1080, h: 1920, fr: 30, ip: 0, op: 100, layers: [], assets: [] }
  const service = retailService(key, async (url, config) => {
    assert.equal(url, `https://player.videomatik.com.br/api/template/${templateId}/default`)
    assert.equal(config.headers.authorization, key)
    assert.equal(config.redirect, 'error')
    return Response.json({ animJSON: animation, private: key })
  })
  assert.deepEqual(await service.preview(), animation)
  await assert.rejects(retailService(key, () => Response.json({ animJSON: key })).preview())
})

test('the product preview fills only known layers and leaves its source intact', () => {
  const animation = { assets: [{}, {}, {}, { layers: Array.from({ length: 6 }, () => ({
    t: { d: { k: [{ s: { t: 'old' } }] } },
  })) }, {}] }
  const result = personalize(animation, item)
  assert.equal(result.assets[1].p, image)
  assert.equal(result.assets[3].layers[1].t.d.k[0].s.t, 'R$ 1.500,00')
  assert.equal(result.assets[3].layers[3].t.d.k[0].s.t, item.description)
  assert.equal(result.assets[3].layers[5].t.d.k[0].s.t, item.name)
  assert.equal(animation.assets[3].layers[5].t.d.k[0].s.t, 'old')
})

test('client bundle configuration contains no API credential mapping', () => {
  const config = require('../next.config')
  assert.equal(config.env?.VIDEOMATIK_API_KEY, undefined)
})

test('an old browser key alone enables no requests, including preview and existing links', async (t) => {
  const old = process.env.VIDEOMATIK_API_KEY
  const current = process.env.VIDEOMATIK_SERVER_API_KEY
  t.after(() => {
    if (old === undefined) delete process.env.VIDEOMATIK_API_KEY
    else process.env.VIDEOMATIK_API_KEY = old
    if (current === undefined) delete process.env.VIDEOMATIK_SERVER_API_KEY
    else process.env.VIDEOMATIK_SERVER_API_KEY = current
  })
  process.env.VIDEOMATIK_API_KEY = 'old-public-fixture'
  delete process.env.VIDEOMATIK_SERVER_API_KEY
  let requests = 0
  const service = retailService(undefined, async () => { requests += 1 })
  await assert.rejects(service.create(item), { status: 503 })
  await assert.rejects(service.preview(), { status: 503 })
  await assert.rejects(service.status(id), { status: 503 })
  assert.equal(requests, 0)
  process.env.VIDEOMATIK_SERVER_API_KEY = key
  const enabled = retailService(undefined, async (url, config) => {
    assert.equal(config.headers.authorization, key)
    return Response.json(ready)
  })
  assert.deepEqual(await enabled.create(item), { id })
  assert.equal(require('../next.config').env?.VIDEOMATIK_SERVER_API_KEY, undefined)
})

test('provider echoes inside public fields never reach previews or downloads', async () => {
  const animation = { w: 360, h: 640, fr: 24, ip: 0, op: 60, layers: [], assets: [{ p: 'https://example.org/?ref=' + key }] }
  const echo = { ...ready, renderJob: { state: 'finished', downloadURL: 'https://storage.example/?ref=' + key } }
  const service = retailService(key, async () => Response.json({ ...echo, animJSON: animation }))
  await assert.rejects(service.preview(), { status: 502 })
  await assert.rejects(service.status(id), { status: 502 })
})

test('price and product data are not shared between two previews', () => {
  const animation = { assets: [{}, {}, {}, { layers: Array.from({ length: 6 }, () => ({
    t: { d: { k: [{ s: { t: 'original' } }] } },
  })) }] }
  const one = personalize(animation, item)
  const two = personalize(animation, { ...item, name: 'Outra oferta', image: 'https://storage.example/other.png', price: '123.70' })
  assert.equal(one.assets[3].layers[5].t.d.k[0].s.t, 'Produto')
  assert.equal(one.assets[1].p, image)
  assert.equal(two.assets[3].layers[1].t.d.k[0].s.t, 'R$ 123,70')
  assert.equal(two.assets[3].layers[5].t.d.k[0].s.t, 'Outra oferta')
  assert.equal(animation.assets[3].layers[5].t.d.k[0].s.t, 'original')
})
