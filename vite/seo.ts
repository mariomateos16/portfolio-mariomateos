/**
 * SEO y cabeceras del build (auditoría de SEO y rendimiento, docs/decisiones-auditoria.md).
 * Todo sale de src/data (única fuente de verdad) y nada de esto se ve con JavaScript activo:
 *
 * - <noscript> con lo esencial (sobre mí, experiencia, proyectos, habilidades y contacto) en HTML
 *   real, para rastreadores y lectores sin JavaScript;
 * - datos estructurados JSON-LD (Person, WebSite y la lista de proyectos);
 * - canonical y og:url, sitemap.xml y la línea Sitemap de robots.txt solo si hay dominio propio
 *   (variable SITE_URL, p. ej. en .env.production.local o en el panel del hosting);
 * - _headers (Netlify): cabeceras de seguridad, CSP con el hash de cada script en línea y caché
 *   larga para los assets con hash. `vite preview` aplica el mismo archivo, para probarlo en local.
 */
import { createHash } from 'node:crypto'
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer, loadEnv, type Plugin } from 'vite'

interface Experience {
  job: string
  company: string
  period: string
}
interface Project {
  title: string
  slug?: string
  description: string
  tags: string[]
  demoUrl?: string
  repoUrl?: string
  showcase?: { note: string }
}
interface SiteData {
  name: string
  brand: string
  synopsis: string
  experiences: Experience[]
  projects: Project[]
  skills: string[]
  socials: { label: string; url: string }[]
  email: string | null
}

/** Rutas con contenido propio que se ofrecen a los buscadores (las de partida no). */
const INDEXABLE = ['/', '/rapido', '/mision/sobre-mi', '/mision/habilidades', '/mision/proyectos', '/mision/contacto']

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** "Web Pokemon" → "web-pokemon" (igual que src/game/missions.ts). */
const slugify = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Lee src/data con un servidor de Vite aparte (resuelve las imágenes que importan los datos). */
async function loadSiteData(root: string): Promise<SiteData> {
  const server = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
  try {
    const load = (file: string) => server.ssrLoadModule(file) as Promise<Record<string, unknown>>
    const [site, experience, projects, skills, socials, contact] = await Promise.all([
      load('/src/data/site.ts'),
      load('/src/data/experience.ts'),
      load('/src/data/projects.ts'),
      load('/src/data/skills.ts'),
      load('/src/data/socials.ts'),
      load('/src/data/contact.ts'),
    ])
    const info = site.site as { name: string; brand: string }
    const email = (contact.contactItems as { kind: string; label: string }[]).find((item) => item.kind === 'email')?.label ?? null
    return {
      name: info.name,
      brand: info.brand,
      synopsis: site.synopsis as string,
      experiences: experience.experiences as Experience[],
      projects: projects.projects as Project[],
      skills: (skills.skills as { name: string }[]).map((skill) => skill.name),
      socials: socials.socials as { label: string; url: string }[],
      email,
    }
  } finally {
    await server.close()
  }
}

function currentJob(data: SiteData) {
  return data.experiences.find((e) => /actualidad/i.test(e.period)) ?? data.experiences[data.experiences.length - 1]
}

function noscriptHtml(data: SiteData) {
  const job = currentJob(data)
  const link = (url: string, text: string) => `<a href="${escapeHtml(url)}">${escapeHtml(text)}</a>`
  const projects = data.projects.map((p) => {
    const links = [p.demoUrl && link(p.demoUrl, 'ver la web'), p.repoUrl && link(p.repoUrl, 'código')].filter(Boolean).join(', ')
    const extra = links ? ` (${links})` : p.showcase ? ` (${escapeHtml(p.showcase.note)})` : ''
    return `<li><strong>${escapeHtml(p.title)}</strong>: ${escapeHtml(p.description)}${extra}</li>`
  })
  const contact = [...data.socials.map((s) => `<li>${link(s.url, s.label)}</li>`), ...(data.email ? [`<li>${link(`mailto:${data.email}`, data.email)}</li>`] : [])]
  return [
    '<noscript>',
    '<main style="max-width:44rem;margin:2rem auto;padding:0 1rem;font-family:system-ui,sans-serif;line-height:1.5;color:#f4f2ff;background:#1b1a2e">',
    `<h1>${escapeHtml(data.name)}</h1>`,
    `<p>${escapeHtml(job ? `${job.job} en ${job.company}.` : '')} ${escapeHtml(data.synopsis)}</p>`,
    '<p>Este portafolio es interactivo y necesita JavaScript. Aquí tienes lo esencial; la versión de una sola página está en <a href="/rapido">/rapido</a>.</p>',
    '<h2>Proyectos</h2>',
    `<ul>${projects.join('')}</ul>`,
    '<h2>Habilidades</h2>',
    `<p>${escapeHtml(data.skills.join(', '))}.</p>`,
    '<h2>Experiencia</h2>',
    `<ul>${data.experiences.map((e) => `<li>${escapeHtml(e.job)} en ${escapeHtml(e.company)} (${escapeHtml(e.period)})</li>`).join('')}</ul>`,
    '<h2>Contacto</h2>',
    `<ul>${contact.join('')}</ul>`,
    '</main>',
    '</noscript>',
  ].join('\n')
}

function jsonLd(data: SiteData, siteUrl: string) {
  const job = currentJob(data)
  const person: Record<string, unknown> = {
    '@type': 'Person',
    ...(siteUrl ? { '@id': `${siteUrl}/#persona`, url: `${siteUrl}/` } : {}),
    name: data.name,
    ...(job ? { jobTitle: job.job, worksFor: { '@type': 'Organization', name: job.company } } : {}),
    description: data.synopsis,
    knowsAbout: data.skills,
    sameAs: data.socials.map((s) => s.url),
  }
  const author = siteUrl ? { '@id': `${siteUrl}/#persona` } : { '@type': 'Person', name: data.name }
  const graph = [
    person,
    { '@type': 'WebSite', name: data.brand, inLanguage: 'es', ...(siteUrl ? { url: `${siteUrl}/` } : {}), author },
    {
      '@type': 'ItemList',
      name: 'Proyectos',
      itemListElement: data.projects.map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'CreativeWork',
          name: p.title,
          description: p.description,
          keywords: p.tags.join(', '),
          ...(p.demoUrl ? { url: p.demoUrl } : siteUrl ? { url: `${siteUrl}/mision/proyectos/${p.slug ?? slugify(p.title)}` } : {}),
          ...(p.repoUrl ? { sameAs: p.repoUrl } : {}),
          inLanguage: 'es',
          author,
        },
      })),
    },
  ]
  // "<" escapado: el JSON va dentro de un <script> y no puede cerrarlo
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')
}

/** sha256 en base64 de cada <script> en línea ejecutable (los JSON-LD no se ejecutan: no cuentan). */
function inlineScriptHashes(html: string) {
  const hashes: string[] = []
  for (const match of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
    const attrs = match[1] ?? ''
    if (/\ssrc=/.test(attrs) || /application\/ld\+json/.test(attrs)) continue
    hashes.push(`'sha256-${createHash('sha256').update(match[2], 'utf8').digest('base64')}'`)
  }
  return hashes
}

export function contentSecurityPolicy(scriptHashes: string[]) {
  return [
    "default-src 'self'",
    `script-src 'self' ${scriptHashes.join(' ')}`.trim(),
    // Estilos en línea: los ponen React (style=…), GSAP y MapLibre
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "media-src 'self'",
    "connect-src 'self' data: blob:",
    // MapLibre: worker propio (archivo del build) y, en algunos navegadores, blob:
    "worker-src 'self' blob:",
    "child-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

function headersFile(csp: string) {
  return [
    '# Generado por vite/seo.ts en cada build (Netlify lee este archivo; `vite preview` también).',
    '/*',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    '  X-Frame-Options: DENY',
    '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',
    `  Content-Security-Policy: ${csp}`,
    '/assets/*',
    '  Cache-Control: public, max-age=31536000, immutable',
    '/map/*',
    '  Cache-Control: public, max-age=86400',
    '',
  ].join('\n')
}

/** Lee un _headers sencillo (ruta con * final y líneas "Nombre: valor"). */
export function parseHeadersFile(text: string): { pattern: string; headers: [string, string][] }[] {
  const rules: { pattern: string; headers: [string, string][] }[] = []
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    if (!line.startsWith(' ')) rules.push({ pattern: line.trim(), headers: [] })
    else {
      const at = line.indexOf(':')
      rules[rules.length - 1]?.headers.push([line.slice(0, at).trim(), line.slice(at + 1).trim()])
    }
  }
  return rules
}

const matches = (pattern: string, path: string) => (pattern.endsWith('*') ? path.startsWith(pattern.slice(0, -1)) : path === pattern)

export function seo(): Plugin {
  let root = process.cwd()
  let outDir = 'dist'
  let siteUrl = ''
  let data: SiteData | null = null
  let html = ''
  let building = false
  return {
    name: 'seo',
    configResolved(config) {
      root = config.root
      building = config.command === 'build'
      outDir = resolve(config.root, config.build.outDir)
      siteUrl = (loadEnv(config.mode, config.root, '').SITE_URL ?? '').replace(/\/+$/, '')
    },
    async buildStart() {
      if (building && !data) data = await loadSiteData(root)
    },
    transformIndexHtml: {
      order: 'post',
      handler(source, ctx) {
        if (!ctx.bundle || !data) return source
        let out = source.replace(/<noscript>[\s\S]*?<\/noscript>/, noscriptHtml(data))
        const head: string[] = [`<script type="application/ld+json">${jsonLd(data, siteUrl)}</script>`]
        if (siteUrl) {
          head.unshift(`<link rel="canonical" href="${siteUrl}/">`, `<meta property="og:url" content="${siteUrl}/">`)
          out = out.replace(/(<meta (?:property|name)="(?:og|twitter):image" content=")https?:\/\/[^/"]+(\/og-image\.jpg")/g, `$1${siteUrl}$2`)
        }
        out = out.replace('</head>', `${head.join('\n')}\n</head>`)
        html = out
        return out
      },
    },
    closeBundle() {
      if (!data || !html) return
      writeFileSync(resolve(outDir, '_headers'), headersFile(contentSecurityPolicy(inlineScriptHashes(html))))
      const robots = ['User-agent: *', 'Allow: /', ...(siteUrl ? ['', `Sitemap: ${siteUrl}/sitemap.xml`] : [])].join('\n') + '\n'
      writeFileSync(resolve(outDir, 'robots.txt'), robots)
      if (siteUrl) {
        const urls = [...INDEXABLE, ...data.projects.map((p) => `/mision/proyectos/${p.slug ?? slugify(p.title)}`)]
        const sitemap = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...urls.map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`),
          '</urlset>',
          '',
        ].join('\n')
        writeFileSync(resolve(outDir, 'sitemap.xml'), sitemap)
      } else {
        this.warn('SITE_URL sin definir: sin canonical, og:url ni sitemap.xml (docs/pendientes.md).')
      }
    },
    configurePreviewServer(server) {
      // Las mismas cabeceras que en Netlify (dist/_headers), para probar la CSP en local
      const file = resolve(server.config.root, server.config.build.outDir, '_headers')
      server.middlewares.use((req, res, next) => {
        // Se lee en cada petición: tras otro build, los hashes de la CSP cambian sin reiniciar
        if (!existsSync(file)) return next()
        const rules = parseHeadersFile(readFileSync(file, 'utf8'))
        const path = (req.url ?? '/').split('?')[0]
        for (const rule of rules) if (matches(rule.pattern, path)) for (const [name, value] of rule.headers) res.setHeader(name, value)
        next()
      })
    },
  }
}
