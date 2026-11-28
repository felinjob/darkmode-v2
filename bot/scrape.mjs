import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT_DIR, 'references');

const TARGETS = [
  { slug: '01-telemyr', url: 'https://telemyr.com/' },
  { slug: '02-adamperlis', url: 'https://adamperlis.com/' },
  { slug: '03-adamperlis-build-log', url: 'https://adamperlis.com/how-i-built-this/' },
  { slug: '04-bonanza-studios', url: 'https://www.bonanza-studios.com/' },
  { slug: '05-stay22', url: 'https://www.stay22.com/' },
  { slug: '06-stay22-redesign', url: 'https://blog.stay22.com/new-brand-more-stay22' },
  { slug: '07-aonnoy-sengupta', url: 'https://aonnoysengupta.com/' },
  { slug: '08-genomines', url: 'https://www.genomines.com/' },
  { slug: '09-luis-bizarro', url: 'https://bizar.ro/' },
  { slug: '10-shopify-editions-fall2026', url: 'https://www.shopify.com/editions/fall2026' },
  { slug: '11-apekon', url: 'https://apekon.com/' },
  { slug: '12-team-cafeteria', url: 'https://www.teamcafeteria.com/' },
  { slug: '13-macmillan-studio', url: 'https://macmillan.studio/' },
  { slug: '14-futurist-iq', url: 'https://www.futurist-iq.com/' },
  { slug: '15-slx-management', url: 'https://slxmanagement.com/' },
];

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9,pt-BR;q=0.8',
};

const TIMEOUT_MS = 20000;
const MAX_ASSETS_PER_SITE = 80;

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...options,
      headers: { ...HEADERS, ...(options.headers || {}) },
      redirect: 'follow',
      signal: controller.signal,
    });
    return res;
  } finally {
    clearTimeout(timer);
  }
}

function sanitizeFileName(rawUrl, fallbackExt = '.txt') {
  try {
    const u = new URL(rawUrl);
    let pathname = u.pathname.replace(/^\/+/, '');
    if (!pathname || pathname.endsWith('/')) pathname += 'index' + fallbackExt;
    pathname = pathname.replace(/[^a-zA-Z0-9._/-]/g, '_');
    // Avoid overly long paths on Windows
    const parts = pathname.split('/').map((seg) => (seg.length > 80 ? seg.slice(0, 80) : seg));
    let safe = parts.join('/');
    if (safe.length > 160) {
      const ext = path.extname(safe) || fallbackExt;
      safe = safe.slice(0, 120) + '_' + Buffer.from(rawUrl).toString('hex').slice(0, 8) + ext;
    }
    return safe;
  } catch {
    return 'asset_' + Buffer.from(rawUrl).toString('hex').slice(0, 12) + fallbackExt;
  }
}

function resolveUrl(ref, baseUrl) {
  if (!ref || ref.startsWith('data:') || ref.startsWith('blob:') || ref.startsWith('javascript:')) {
    return null;
  }
  try {
    return new URL(ref, baseUrl).href;
  } catch {
    return null;
  }
}

function extractUrlsFromHtml(html, baseUrl) {
  const scripts = new Set();
  const styles = new Set();
  const preloads = new Set();

  // <base href="...">
  const baseMatch = html.match(/<base\s+[^>]*href=["']([^"']+)["']/i);
  const effectiveBase = baseMatch ? resolveUrl(baseMatch[1], baseUrl) || baseUrl : baseUrl;

  // <script ... src="...">
  for (const m of html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)) {
    const u = resolveUrl(m[1], effectiveBase);
    if (u) scripts.add(u);
  }

  // <link ... rel="stylesheet" ... href="..."> (any attribute order)
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    const hrefMatch = tag.match(/\bhref=["']([^"']+)["']/i);
    if (!hrefMatch) continue;
    const relMatch = tag.match(/\brel=["']([^"']+)["']/i);
    const rel = relMatch ? relMatch[1].toLowerCase() : '';
    const u = resolveUrl(hrefMatch[1], effectiveBase);
    if (!u) continue;
    if (rel.includes('stylesheet')) {
      styles.add(u);
    } else if (rel.includes('modulepreload') || (rel.includes('preload') && /\.(js|mjs|css)(\?|$)/i.test(u))) {
      if (/\.css(\?|$)/i.test(u)) styles.add(u);
      else preloads.add(u);
    }
  }

  // Next.js / Nuxt / Vite chunk hints inside inline JSON or script text
  for (const m of html.matchAll(/["'](\/_next\/static\/[^"']+\.(?:js|css)|\/_nuxt\/[^"']+\.(?:js|css)|\/assets\/[^"']+\.(?:js|css))["']/g)) {
    const u = resolveUrl(m[1], effectiveBase);
    if (u) {
      if (u.endsWith('.css')) styles.add(u);
      else scripts.add(u);
    }
  }

  return {
    scripts: [...scripts],
    styles: [...styles],
    preloads: [...preloads],
  };
}

function extractInlineBlocks(html) {
  const inlineScripts = [];
  const inlineStyles = [];

  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    const body = m[2].trim();
    if (!body || /\bsrc=/i.test(attrs)) continue;
    const typeMatch = attrs.match(/\btype=["']([^"']+)["']/i);
    inlineScripts.push({ type: typeMatch ? typeMatch[1] : 'text/javascript', content: body });
  }

  for (const m of html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi)) {
    const body = m[2].trim();
    if (body) inlineStyles.push(body);
  }

  return { inlineScripts, inlineStyles };
}

function detectTechStack(html, allCodeText) {
  const combined = html + '\n' + allCodeText;
  const signatures = [
    ['Next.js', /__NEXT_DATA__|_next\/static/i],
    ['Nuxt', /__NUXT__|_nuxt\//i],
    ['Astro', /astro-island|astro-slot/i],
    ['Webflow', /data-wf-domain|webflow\.com|assets\.website-files\.com/i],
    ['Framer', /framerusercontent\.com|__framer/i],
    ['Three.js', /three(?:\.module)?(?:\.min)?\.js|WebGLRenderer|ShaderMaterial/i],
    ['React Three Fiber', /@react-three\/fiber|r3f/i],
    ['GSAP', /gsap|ScrollTrigger/i],
    ['Lenis', /lenis/i],
    ['Locomotive Scroll', /locomotive-scroll/i],
    ['Tailwind CSS', /tailwindcss|--tw-/i],
    ['GLSL Shaders', /gl_FragColor|gl_Position|void\s+main\s*\(\s*\)|uniform\s+float/i],
    ['SVG Filters / feTurbulence', /feTurbulence/i],
  ];
  return signatures.filter(([, rx]) => rx.test(combined)).map(([name]) => name);
}

async function tryUnpackSourceMap(mapUrl, siteDir) {
  try {
    const res = await fetchWithTimeout(mapUrl, { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const text = await res.text();
    const mapJson = JSON.parse(text);
    if (!Array.isArray(mapJson.sources) || !Array.isArray(mapJson.sourcesContent)) {
      return { url: mapUrl, unpackedFiles: 0 };
    }
    let count = 0;
    const unpackDir = path.join(siteDir, 'src-unpacked');
    for (let i = 0; i < mapJson.sources.length; i++) {
      const srcPath = mapJson.sources[i];
      const content = mapJson.sourcesContent[i];
      if (!srcPath || typeof content !== 'string') continue;
      // Clean webpack:/// or file:/// prefixes
      const cleaned = srcPath
        .replace(/^webpack:\/\/[^/]*\//, '')
        .replace(/^turbopack:\/\/\[project\]\//, '')
        .replace(/^file:\/+/, '')
        .replace(/\.\.\//g, '_up_/')
        .replace(/^\/+/, '')
        .replace(/[^a-zA-Z0-9._/-]/g, '_');
      const target = path.join(unpackDir, cleaned);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, content, 'utf8');
      count++;
    }
    return { url: mapUrl, unpackedFiles: count };
  } catch {
    return null;
  }
}

async function scrapeSite(target) {
  const siteDir = path.join(OUT_DIR, target.slug);
  await fs.mkdir(siteDir, { recursive: true });

  const result = {
    slug: target.slug,
    url: target.url,
    finalUrl: null,
    status: null,
    error: null,
    scriptsDownloaded: 0,
    stylesDownloaded: 0,
    inlineScripts: 0,
    inlineStyles: 0,
    sourceMapsUnpacked: [],
    githubLinks: [],
    techStack: [],
  };

  try {
    const res = await fetchWithTimeout(target.url);
    result.status = res.status;
    result.finalUrl = res.url;

    const html = await res.text();
    await fs.writeFile(path.join(siteDir, 'index.html'), html, 'utf8');

    if (!res.ok) {
      result.error = `HTTP ${res.status}`;
      return result;
    }

    const { scripts, styles, preloads } = extractUrlsFromHtml(html, res.url);
    const { inlineScripts, inlineStyles } = extractInlineBlocks(html);
    result.inlineScripts = inlineScripts.length;
    result.inlineStyles = inlineStyles.length;

    if (inlineScripts.length > 0) {
      const inlineDir = path.join(siteDir, 'inline');
      await fs.mkdir(inlineDir, { recursive: true });
      for (let i = 0; i < inlineScripts.length; i++) {
        const ext = inlineScripts[i].type.includes('json') ? '.json' : '.js';
        await fs.writeFile(
          path.join(inlineDir, `script_${String(i + 1).padStart(2, '0')}${ext}`),
          inlineScripts[i].content,
          'utf8'
        );
      }
    }

    if (inlineStyles.length > 0) {
      const inlineDir = path.join(siteDir, 'inline');
      await fs.mkdir(inlineDir, { recursive: true });
      for (let i = 0; i < inlineStyles.length; i++) {
        await fs.writeFile(
          path.join(inlineDir, `style_${String(i + 1).padStart(2, '0')}.css`),
          inlineStyles[i],
          'utf8'
        );
      }
    }

    const allScripts = [...new Set([...scripts, ...preloads])].slice(0, MAX_ASSETS_PER_SITE);
    const allStyles = [...new Set(styles)].slice(0, MAX_ASSETS_PER_SITE);

    let sampleCodeText = '';
    const githubSet = new Set();
    for (const m of html.matchAll(/https?:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+/g)) {
      githubSet.add(m[0]);
    }

    const downloadAsset = async (assetUrl, subdir, fallbackExt) => {
      try {
        const assetRes = await fetchWithTimeout(assetUrl, {
          headers: { Accept: '*/*' },
        });
        if (!assetRes.ok) return null;
        const text = await assetRes.text();
        const relPath = sanitizeFileName(assetUrl, fallbackExt);
        const dest = path.join(siteDir, subdir, relPath);
        await fs.mkdir(path.dirname(dest), { recursive: true });
        await fs.writeFile(dest, text, 'utf8');

        if (sampleCodeText.length < 300000) {
          sampleCodeText += '\n' + text.slice(0, 50000);
        }

        // Check for sourceMappingURL
        const mapMatch = text.match(/[#@]\s*sourceMappingURL=([^\s*]+)/);
        if (mapMatch && !mapMatch[1].startsWith('data:')) {
          const mapUrl = resolveUrl(mapMatch[1], assetUrl);
          if (mapUrl) {
            const unpacked = await tryUnpackSourceMap(mapUrl, siteDir);
            if (unpacked && unpacked.unpackedFiles > 0) {
              result.sourceMapsUnpacked.push(unpacked);
            }
          }
        }
        return true;
      } catch {
        return false;
      }
    };

    // Download CSS & JS in small batches
    for (let i = 0; i < allStyles.length; i += 5) {
      const batch = allStyles.slice(i, i + 5);
      const outcomes = await Promise.all(batch.map((u) => downloadAsset(u, 'css', '.css')));
      result.stylesDownloaded += outcomes.filter(Boolean).length;
    }

    for (let i = 0; i < allScripts.length; i += 5) {
      const batch = allScripts.slice(i, i + 5);
      const outcomes = await Promise.all(batch.map((u) => downloadAsset(u, 'js', '.js')));
      result.scriptsDownloaded += outcomes.filter(Boolean).length;
    }

    result.githubLinks = [...githubSet];
    result.techStack = detectTechStack(html, sampleCodeText);
  } catch (err) {
    result.error = err?.name === 'AbortError' ? 'Timeout' : String(err?.message || err);
  }

  await fs.writeFile(path.join(siteDir, 'meta.json'), JSON.stringify(result, null, 2), 'utf8');
  return result;
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  console.log(`Iniciando raspagem de ${TARGETS.length} URLs para: ${OUT_DIR}\n`);

  const results = [];
  for (let i = 0; i < TARGETS.length; i += 3) {
    const batch = TARGETS.slice(i, i + 3);
    const batchRes = await Promise.all(batch.map(scrapeSite));
    for (const r of batchRes) {
      const statusStr = r.error ? `ERRO (${r.error})` : `OK (${r.status})`;
      console.log(
        `[${r.slug}] ${statusStr} | JS: ${r.scriptsDownloaded} | CSS: ${r.stylesDownloaded} | Inline: ${r.inlineScripts}js/${r.inlineStyles}css | SourceMaps: ${r.sourceMapsUnpacked.length} | Stack: ${r.techStack.join(', ') || '-'}`
      );
      results.push(r);
    }
  }

  await fs.writeFile(path.join(OUT_DIR, 'report.json'), JSON.stringify(results, null, 2), 'utf8');

  const mdLines = [
    '# Relatório de Raspagem das Referências (`darkmode.id v3.0`)',
    '',
    '| Slug | URL | Status | JS | CSS | Inline | Source Maps | Stack Detectada |',
    '| :--- | :--- | :--- | ---: | ---: | ---: | ---: | :--- |',
    ...results.map((r) => {
      const st = r.error ? `ERRO: ${r.error}` : `${r.status}`;
      const sm = r.sourceMapsUnpacked.reduce((acc, m) => acc + m.unpackedFiles, 0);
      return `| \`${r.slug}\` | ${r.url} | ${st} | ${r.scriptsDownloaded} | ${r.stylesDownloaded} | ${r.inlineScripts}/${r.inlineStyles} | ${sm} files | ${r.techStack.join(', ') || '-'} |`;
    }),
  ];

  await fs.writeFile(path.join(OUT_DIR, 'REPORT.md'), mdLines.join('\n'), 'utf8');
  console.log('\nConcluído! Relatório salvo em references/REPORT.md e references/report.json');
}

main();
