// Project cards for the profile README, dark and light:
//   assets/projects/card-<slug>-<theme>.svg   six featured projects, with a picture
//   assets/projects/tile-<slug>-<theme>.svg   everything else, compact
// Pictures live in scripts/shots/ (copied from the portfolio and from each repo).
//   npm run build:projects
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { THEMES, ACCENT, xmlEscape, num } from './lib/brand.mjs'
import { textPath, measure, wrap } from './lib/text.mjs'

const shot = (name) =>
  `data:image/webp;base64,${readFileSync(new URL(`./shots/${name}.webp`, import.meta.url)).toString('base64')}`

const T = (inst, s, o, fill) => `<path d="${textPath(inst, s, o).d}" fill="${fill}"/>`
const lines = (inst, str, size, width, max, x, y, step, fill) =>
  wrap(inst, str, size, width, max)
    .map((l, i) => T(inst, l, { x, y: y + i * step, size }, fill))
    .join('')

function svg(w, h, title, desc, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="t d">
<title id="t">${xmlEscape(title)}</title><desc id="d">${xmlEscape(desc)}</desc>
${body}
</svg>
`
}

// ------------------------------------------------------------- drawn pictures

// CrowdWisdom: the result that was thrown out, from the project's own numbers.
function correlationArt(t) {
  const bar = (x, v, label, on) => {
    const h = (v / 0.15) * 104
    return (
      `<rect x="${x}" y="${num(160 - h)}" width="54" height="${num(h)}" rx="4" fill="${on ? ACCENT : t.ink2}"/>` +
      T('semi', v.toFixed(2), { x: x + 27, y: 152 - h, size: 15, anchor: 'middle' }, t.ink) +
      T('ui', label, { x: x + 27, y: 180, size: 11.5, anchor: 'middle' }, t.ink2)
    )
  }
  const big = textPath('display', '+55%', { x: 28, y: 108, size: 60 })
  return (
    `<path d="${big.d}" fill="${t.ink2}"/>` +
    `<rect x="24" y="84" width="${num(big.width + 10)}" height="5" rx="2.5" fill="${ACCENT}"/>` +
    T('ui', 'yearly backtest result,', { x: 28, y: 134, size: 12.5 }, t.ink2) +
    T('semi', 'thrown out', { x: 28, y: 152, size: 14 }, t.accentText) +
    bar(214, 0.15, 'same day', true) +
    bar(298, 0.01, 'next day', false) +
    T('ui', 'correlation: chatter vs. return', { x: 283, y: 34, size: 11.5, anchor: 'middle' }, t.ink2) +
    `<path d="M200 160.5H366" stroke="${t.line}"/>`
  )
}

// SUSI: the one path every indicator follows.
function pipelineArt(t) {
  const steps = ['practice', 'indicator', 'measurement', 'evidence', 'validation', 'dashboard']
  const pos = [[24, 52], [146, 52], [268, 52], [268, 130], [146, 130], [24, 130]]
  let out = ''
  const arrows = ['M132 72h12', 'M254 72h12', 'M322 92v36', 'M266 150h-12', 'M144 150h-12']
  for (const d of arrows) out += `<path d="${d}" stroke="${ACCENT}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`
  steps.forEach((s, i) => {
    const [x, y] = pos[i]
    const last = i === steps.length - 1
    out += `<rect x="${x}" y="${y}" width="108" height="40" rx="10" fill="${last ? ACCENT : t.elev}" stroke="${last ? ACCENT : t.line}"/>`
    out += T('semi', s, { x: x + 54, y: y + 25, size: 13, anchor: 'middle' }, last ? '#0c0d11' : t.ink)
  })
  return out
}

// Climax: what changed for the technician (the app itself sits behind a login).
function climaxArt(t) {
  const node = (x, y, w, label, fill, ink, stroke) =>
    `<rect x="${x}" y="${y}" width="${w}" height="34" rx="9" fill="${fill}" stroke="${stroke}"/>` +
    T('semi', label, { x: x + w / 2, y: y + 22, size: 13, anchor: 'middle' }, ink)
  let out = T('ui', 'before', { x: 74, y: 40, size: 11.5, anchor: 'middle' }, t.ink2)
  out += T('ui', 'with the app', { x: 312, y: 40, size: 11.5, anchor: 'middle' }, t.ink2)
  out += node(24, 66, 100, 'WhatsApp', 'none', t.ink2, t.line) + node(24, 108, 100, 'memory', 'none', t.ink2, t.line)
  out += `<path d="M140 104h38m-9-8 9 8-9 8" stroke="${ACCENT}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  ;['clients', 'equipment', 'service history'].forEach((s, i) => {
    out += node(196, 52 + i * 40, 122, s, t.elev, t.ink, t.line)
  })
  out += `<path d="M318 109h8" stroke="${ACCENT}" stroke-width="2.5"/>`
  out += `<rect x="326" y="76" width="56" height="66" rx="9" fill="${ACCENT}"/>`
  out += T('semi', 'next', { x: 354, y: 105, size: 13, anchor: 'middle' }, '#0c0d11')
  out += T('semi', 'visit', { x: 354, y: 122, size: 13, anchor: 'middle' }, '#0c0d11')
  return out + T('ui', 'the next maintenance date follows from the service type', { x: 200, y: 190, size: 11.5, anchor: 'middle' }, t.ink2)
}

// DataLeak: inquiries received versus what the listed supply would predict (1.0).
function dataleakArt(t) {
  const base = 168
  const unit = 70
  const bar = (x, v, label, on) =>
    `<rect x="${x}" y="${num(base - v * unit)}" width="62" height="${num(v * unit)}" rx="4" fill="${on ? ACCENT : t.ink2}"/>` +
    T('semi', `${v.toFixed(2)}x`, { x: x + 31, y: v < 1 ? base - v * unit + 22 : base - v * unit - 8, size: 16, anchor: 'middle' }, v < 1 ? t.sunk : t.ink) +
    T('ui', label, { x: x + 31, y: 186, size: 11.5, anchor: 'middle' }, t.ink2)
  return (
    T('ui', 'inquiries vs. what the supply predicts', { x: 200, y: 26, size: 11.5, anchor: 'middle' }, t.ink2) +
    bar(98, 1.55, 'Corrientes', true) +
    bar(240, 0.84, 'Resistencia', false) +
    `<path d="M60 ${base - unit}H340" stroke="${t.ink}" stroke-width="1.5" stroke-dasharray="5 4"/>` +
    T('ui', 'expected', { x: 340, y: base - unit - 7, size: 11, anchor: 'end' }, t.ink) +
    `<path d="M60 ${base + 0.5}H340" stroke="${t.line}"/>`
  )
}

// DeployFlow: one job, one trace, from the request to the worker.
function deployflowArt(t) {
  const node = (x, label, fill, ink) =>
    `<rect x="${x}" y="70" width="80" height="44" rx="10" fill="${fill}" stroke="${t.line}"/>` +
    T('semi', label, { x: x + 40, y: 97, size: 12.5, anchor: 'middle' }, ink)
  let out = node(16, 'API', t.elev, t.ink) + node(112, 'validator', t.elev, t.ink) + node(208, 'RabbitMQ', ACCENT, '#0c0d11') + node(304, 'worker', t.elev, t.ink)
  for (const x of [98, 194, 290]) out += `<path d="M${x} 92h12" stroke="${ACCENT}" stroke-width="2.5" stroke-linecap="round"/>`
  out += `<path d="M56 134H344" stroke="${ACCENT}" stroke-width="2" stroke-dasharray="4 5"/>`
  for (const x of [56, 152, 248, 344]) out += `<circle cx="${x}" cy="134" r="4" fill="${ACCENT}"/>`
  out += T('ui', 'one trace id across every step', { x: 200, y: 156, size: 11.5, anchor: 'middle' }, t.ink2)
  return out + T('ui', 'failures: retry queue, then dead letter queue', { x: 200, y: 44, size: 11.5, anchor: 'middle' }, t.ink2)
}

// ------------------------------------------------------------- featured cards

const FEATURED = [
  {
    slug: 'lockit', title: 'LockIT!', kind: 'final degree project',
    text: 'A smart locker network for last-mile delivery, from the database to the servo that opens the door.',
    metric: ['14', 'data models behind the API'], stack: 'NestJS · React Native · ESP32 · MQTT',
    image: (theme) => `locker-${theme}`,
  },
  {
    slug: 'susi', title: 'SUSI', kind: '1st prize, INARIA 2026',
    text: 'Sustainability practices become measured, validated indicators, with AI as a copilot and a person deciding.',
    metric: ['200+', 'projects competed for the AI award'], stack: 'Django · React · PostgreSQL · presented at CoNaIISI',
    art: pipelineArt,
  },
  {
    slug: 'crowdwisdom', title: 'CrowdWisdom', kind: 'data · with a teammate',
    text: 'Does Reddit chatter predict stock moves? Five services tested it. The signal measured attention, not prediction.',
    metric: ['70k', 'mentions labelled by a local LLM'], stack: 'Python · TimescaleDB · Ollama',
    art: correlationArt,
  },
  {
    slug: 'dataleak', title: 'DataLeak', kind: 'data science · team of six',
    text: 'Where should a real-estate team open in northeast Argentina? A data pipeline, a demand model and an assistant that knows when to abstain.',
    metric: ['16/18', 'answers right from its SQL assistant'], stack: 'Python · DuckDB · scikit-learn · RAG',
    art: dataleakArt,
  },
  {
    slug: 'climax', title: 'Climax', kind: 'live app',
    text: 'For an independent refrigeration technician who ran his business from WhatsApp and memory.',
    metric: ['6', 'pytest suites in CI'], stack: 'FastAPI · React · Supabase',
    art: climaxArt,
  },
  {
    slug: 'deployflow', title: 'DeployFlow', kind: 'DevOps lab · team',
    text: 'A deploy is validated, queued and traced across every service. I built the API, the validator and the messaging.',
    metric: ['3', 'attempts, then a dead letter queue'], stack: 'FastAPI · RabbitMQ · OpenTelemetry · Jaeger',
    art: deployflowArt,
  },
  {
    slug: 'faro', title: 'Faro', kind: 'AI-assisted first version',
    text: 'Uptime monitor with public status pages: a Postgres job queue, an incident state machine and live updates.',
    metric: ['168', 'tests on a real PostgreSQL'], stack: 'TypeScript · Fastify · React',
    image: (theme) => `faro-${theme}`,
  },
  {
    slug: 'cuentas-claras', title: 'Cuentas claras', kind: 'MCP server + web panel',
    text: 'Reads utility bills and card statements, explains why they went up and plans the way out of debt.',
    metric: ['MCP', 'ask about your bills from Claude'], stack: 'Python · runs on your machine',
    image: () => 'cuentas',
  },
]

function card(p, theme) {
  const t = THEMES[theme]
  const W = 400
  const H = 388
  const top = p.art
    ? `<rect width="${W}" height="208" fill="${t.sunk}"/>${p.art(t)}`
    : `<rect width="${W}" height="208" fill="${t.sunk}"/><image href="${shot(p.image(theme))}" x="0" y="0" width="${W}" height="208" preserveAspectRatio="xMidYMin slice"/>`
  const metric = textPath('display', p.metric[0], { x: 20, y: 349, size: 30 })
  const body = `<clipPath id="c"><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="16"/></clipPath>
<g clip-path="url(#c)"><rect width="${W}" height="${H}" fill="${t.elev}"/>${top}<path d="M0 208.5H${W}" stroke="${t.line}"/></g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="16" fill="none" stroke="${t.line}"/>
${T('display', p.title, { x: 20, y: 243, size: 29 }, t.ink)}
${T('ui', p.kind, { x: W - 20, y: 240, size: 11.5, anchor: 'end' }, t.accentText)}
${lines('ui', p.text, 13.5, W - 40, 3, 20, 268, 18.5, t.ink2)}
<path d="M20 320.5H${W - 20}" stroke="${t.line}"/>
<path d="${metric.d}" fill="${t.accentText}"/>
${T('ui', p.metric[1], { x: 30 + metric.width, y: 347, size: 12.5 }, t.ink)}
${T('ui', p.stack, { x: 20, y: 372, size: 11.5 }, t.ink2)}`
  return svg(W, H, p.title, `${p.text} ${p.metric[0]} ${p.metric[1]}. ${p.stack}.`, body)
}

// ------------------------------------------------------------- compact tiles

const TILES = [
  ['carpincho', 'carpincho', 'systems', 'Redis-compatible database in Go: RESP2, sharded keyspace, append-only file. AI-assisted start.'],
  ['cheprecio', 'ChePrecio', 'applied AI', 'Photograph a supermarket label and a vision model says if the price is expensive, normal or cheap.'],
  ['auctions', 'Auctions and DevOps', 'devops', 'CI/CD, AWS EC2, Grafana and k6 as DevOps team for two course groups, plus a balanced auction app.'],
  ['c45', 'C4.5 from scratch', 'applied AI', 'A decision tree written without any tree library, compared with Random Forest on heart disease data.'],
  ['voltcare', 'VoltCare Analytics', 'data', 'A data engine, a Go API and Power BI dashboards for an electric-vehicle maintenance provider.'],
  ['la-fabiana', 'La Fabiana', 'web', 'A Power BI report rebuilt as an interactive web dashboard for a care home.'],
  ['flota-ops', 'flota-ops', 'automation', 'Six n8n workflows and a Python ETL for a repair shop that serves company fleets.'],
  ['bottling', 'Bottling line', 'embedded', 'A Raspberry Pi Pico that controls a bottling conveyor and stops it when it detects a jam.'],
  ['pareto-funnel', 'Sales funnel', 'web', 'A funnel wired to GoHighLevel through webhooks, covered by 150 tests.'],
  ['bienal', 'Bienal del Chaco', 'web', 'An event management platform with real-time voting through QR codes.'],
  ['portfolio', 'This portfolio', 'web', 'Bilingual React and three.js site with a 3D LockIT! locker and interactive case studies.'],
  ['gis-viewer', 'Web GIS viewer', 'web', 'Map layers, spatial queries and PDF export on a containerised GeoServer and PostGIS stack.'],
]

function tile([, title, kind, text], theme) {
  const t = THEMES[theme]
  const W = 262
  const H = 134
  const body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="12" fill="${t.elev}" stroke="${t.line}"/>
<rect x="16" y="15" width="7" height="7" rx="1.5" fill="${ACCENT}"/>
${T('ui', kind, { x: 29, y: 22.5, size: 11 }, t.accentText)}
${T('semi', title, { x: 16, y: 48, size: 16.5 }, t.ink)}
${lines('ui', text, 12, W - 32, 4, 16, 69, 16, t.ink2)}`
  return svg(W, H, title, text, body)
}

const outDir = fileURLToPath(new URL('../assets/projects/', import.meta.url))
mkdirSync(outDir, { recursive: true })
for (const theme of ['dark', 'light']) {
  for (const p of FEATURED) writeFileSync(`${outDir}card-${p.slug}-${theme}.svg`, card(p, theme))
  for (const p of TILES) writeFileSync(`${outDir}tile-${p[0]}-${theme}.svg`, tile(p, theme))
}
console.log(`${FEATURED.length} cards and ${TILES.length} tiles, dark + light`)
