/* Motore comune dei prototipi: dati di esempio, navigazione, foglio trascinabile, toast, molle.
   Ogni direzione definisce window.DIR (markup + linguaggio di movimento) e chiama RK.boot(). */
{
const RK = window.RK = {}
const D = RK.data = {
  bike: { make: 'Honda', model: 'Africa Twin', year: 2021, plate: 'FX 48213' },
  km: 18240, oilAt: 13000, oilEvery: 6000,
  items: [
    { id: 'olio', label: 'Olio motore e filtro', every: 'ogni 6.000 km o 12 mesi' },
    { id: 'freni', label: 'Liquido freni', every: 'ogni 24 mesi', left: -12, unit: 'giorni', progress: 1, status: 'overdue', note: 'Era da fare entro il 19 novembre' },
    { id: 'catena', label: 'Catena: pulizia e grasso', every: 'ogni 1.000 km', left: 420, unit: 'km', progress: 0.58, status: 'ok' },
    { id: 'pastiglie', label: 'Pastiglie freno anteriori', every: 'ogni 12.000 km', left: 2900, unit: 'km', progress: 0.76, status: 'ok' },
    { id: 'gomme', label: 'Pressione e usura gomme', every: 'ogni 3 mesi', left: 41, unit: 'giorni', progress: 0.55, status: 'ok' },
    { id: 'candele', label: 'Candele', every: 'ogni 16.000 km', left: 9800, unit: 'km', progress: 0.39, status: 'ok' },
  ],
  docs: [
    { k: 'Revisione', due: '20 dic 2026', days: 19, status: 'warn' },
    { k: 'Bollo', due: '31 gen 2027', days: 61, status: 'ok' },
    { k: 'Assicurazione', due: '14 mar 2027', days: 103, status: 'ok' },
  ],
  spent: 642, year: 2026,
}
RK.fmt = (n) => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
RK.label = { ok: 'In regola', warn: 'In scadenza', overdue: 'Scaduta' }
// L'olio dipende dai km: è la voce che si muove quando aggiorni il contachilometri
const sync = () => {
  const o = D.items[0], used = D.km - D.oilAt
  Object.assign(o, { left: D.oilEvery - used, unit: 'km', progress: Math.min(1, Math.max(0, used / D.oilEvery)) })
  o.status = o.left < 0 ? 'overdue' : o.left <= 1000 ? 'warn' : 'ok'
  o.note = o.left < 0 ? `Era da fare a ${RK.fmt(D.oilAt + D.oilEvery)} km` : `Previsto verso il ${o.left < 400 ? '18 dic' : '9 gen'}`
}
sync()
RK.hero = () => D.items[0]
RK.overdue = () => D.items.filter((i) => i.status === 'overdue' && i.id !== 'olio')
RK.leftText = (i) => i.left < 0 ? (i.unit === 'km' ? 'km oltre' : (Math.abs(i.left) === 1 ? 'giorno di ritardo' : 'giorni di ritardo')) : i.unit === 'km' ? 'km mancanti' : i.left === 1 ? 'giorno' : 'giorni'
RK.sorted = () => [...D.items].sort((a, b) => ({ overdue: 0, warn: 1, ok: 2 }[a.status] - { overdue: 0, warn: 1, ok: 2 }[b.status]) || b.progress - a.progress)

// Molla fisica campionata in un easing CSS linear(): gira sul compositor come una curva normale
RK.spring = (k = 300, c = 26, m = 1) => {
  const w0 = Math.sqrt(k / m), z = c / (2 * Math.sqrt(k * m)), wd = w0 * Math.sqrt(Math.max(0, 1 - z * z))
  const f = (t) => z < 1 ? 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t)) : 1 - Math.exp(-w0 * t) * (1 + w0 * t)
  let T = 0.1
  while (T < 2.4 && !(Math.abs(f(T) - 1) < 0.002 && Math.abs(f(T + 0.05) - 1) < 0.002)) T += 1 / 60
  const n = Math.min(80, Math.max(16, Math.round(T * 50)))
  const pts = Array.from({ length: n + 1 }, (_, i) => +f((i / n) * T).toFixed(4))
  pts[n] = 1
  return { easing: `linear(${pts.join(',')})`, duration: Math.round(T * 1000) }
}

const ic = (d, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
RK.icon = {
  gauge: (s) => ic('<path d="M4.9 18a8.5 8.5 0 1 1 14.2 0"/><path d="m12 13 4-4"/><circle cx="12" cy="13" r="1.4"/>', s),
  wrench: (s) => ic('<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.5 17.2a1.8 1.8 0 0 0 2.6 2.6l5.8-5.8a4 4 0 0 0 5.1-5.4l-2.5 2.5-2.3-.6-.6-2.3z"/>', s),
  list: (s) => ic('<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>', s),
  file: (s) => ic('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>', s),
  plus: (s) => ic('<path d="M12 5v14M5 12h14"/>', s),
  check: (s) => ic('<path d="m5 12.5 4.5 4.5L19 7.5"/>', s),
  share: (s) => ic('<path d="M12 15V3M7.5 7.5 12 3l4.5 4.5"/><path d="M6 11H5v10h14V11h-1"/>', s),
  more: (s) => ic('<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>', s),
  down: (s) => ic('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>', s),
  alert: (s) => ic('<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>', s),
  garage: (s) => ic('<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-8h10v8M7 17h10"/>', s),
  user: (s) => ic('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', s),
  minus: (s) => ic('<path d="M5 12h14"/>', s),
}

RK.steps = (os) => os === 'ios'
  ? ['Apri revkeeper.pages.dev in Safari', 'Tocca Condividi nella barra in basso', 'Scegli «Aggiungi alla schermata Home»', 'Apri Revkeeper dalla Home: parte a tutto schermo']
  : ['Apri revkeeper.pages.dev in Chrome', 'Tocca il menu ⋮ in alto a destra', 'Scegli «Installa app» e conferma', 'Trovi Revkeeper tra le app, anche offline']
// Dimostrazione animata dell'installazione (solo transform e opacity). Con movimento ridotto resta ferma sul passo chiave.
RK.demo = (os) => `<div class="demo" data-os="${os}" aria-hidden="true"><div class="d-scr">
  <div class="d-url"><span>revkeeper.pages.dev</span>${os === 'android' ? `<i class="d-menu">${RK.icon.more(16)}</i>` : ''}</div>
  <div class="d-pg"><i style="width:62%"></i><i></i><i style="width:80%"></i><i style="width:45%"></i></div>
  ${os === 'ios' ? `<div class="d-tool"><i class="d-share">${RK.icon.share(16)}</i></div>` : ''}
  <div class="d-sh">${os === 'ios' ? '<p>Copia</p><p>Aggiungi ai Preferiti</p><p class="d-hit">Aggiungi alla schermata Home</p>' : '<p>Nuova scheda</p><p>Cronologia</p><p class="d-hit">Installa app</p>'}</div>
  <div class="d-home"><span class="d-app">R</span><small>Revkeeper</small></div>
  <i class="d-tap"></i></div></div>`

// QR finto (solo forma): nel prodotto resta /qr.svg vero
RK.qr = (px = 112) => {
  let seed = 7
  const r = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const n = 25, cells = []
  const finder = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (finder(x, y)) continue
    if (r() > 0.52) cells.push(`M${x} ${y}h1v1h-1z`)
  }
  const f = (x, y) => `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`
  return `<svg width="${px}" height="${px}" viewBox="-2 -2 29 29" role="img" aria-label="Codice QR di esempio per aprire Revkeeper sul telefono"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/><path fill="#000" fill-rule="evenodd" d="${f(0, 0)}${f(n - 7, 0)}${f(0, n - 7)}${cells.join('')}"/></svg>`
}

const s = RK.state = { screen: 'dash', theme: matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light', w: innerWidth < 900 ? '375' : '1440', reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, os: /Android/i.test(navigator.userAgent) ? 'android' : 'ios' }
const order = { install: 0, dash: 1, maint: 2 }
let stage, app, busy = false
const $ = (q, r = document) => r.querySelector(q)
const ctx = () => ({ desk: stage.clientWidth >= 900, os: s.os, reduce: s.reduce, d: D })
RK.ctx = ctx
const M = () => DIR.motion
const anim = (el, kf, o) => el.animate(kf, { fill: 'both', ...o })

const toolbar = () => {
  const g = (label, key, opts) => `<div class="grp" role="group" aria-label="${label}"><span>${label}</span>${opts.map(([v, t]) => `<button type="button" data-${key}="${v}" aria-pressed="${String(s[key === 'scr' ? 'screen' : key] === v)}">${t}</button>`).join('')}</div>`
  return `<header class="pt"><a href="./">← Tutte le direzioni</a><b>${DIR.name}</b>
    ${g('Schermata', 'scr', [['install', 'Installa'], ['dash', 'Cruscotto'], ['maint', 'Manutenzione']])}
    <div class="grp"><button type="button" data-act="sheet">Apri foglio km</button></div>
    ${g('Tema', 'theme', [['light', 'Chiaro'], ['dark', 'Scuro']])}
    ${g('Larghezza', 'w', [['375', '375'], ['1440', '1440']])}
    ${g('Movimento', 'reduce', [['false', 'Pieno'], ['true', 'Ridotto']])}</header>
    <p class="note">${DIR.tagline}</p>`
}
const syncBar = () => document.querySelectorAll('.pt [aria-pressed]').forEach((b) => {
  const [k, v] = Object.entries(b.dataset)[0]
  b.setAttribute('aria-pressed', String(String(k === 'scr' ? s.screen : s[k]) === v))
})

const paint = (el, screen) => {
  const c = ctx()
  if (screen === 'install') el.innerHTML = DIR.install(c)
  else {
    el.innerHTML = DIR.shell(c, screen)
    $('.view', el).innerHTML = DIR[screen](c)
    el.querySelectorAll('[data-go]').forEach((b) => b.dataset.go === screen ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))
    placePill(el, screen, false)
  }
  DIR.mount?.(screen, el, c, {})
}
const render = () => {
  stage.className = `stage w${s.w}`
  stage.dataset.t = s.theme
  stage.toggleAttribute('data-reduce', s.reduce)
  paint(app, s.screen)
  syncBar()
}

// Indicatore della scheda attiva: si sposta solo con transform
const placePill = (root, screen, animate = true) => root.querySelectorAll('nav').forEach((nav) => {
  const pill = $('[data-pill]', nav), btn = $(`[data-go="${screen}"]`, nav)
  if (!pill) return
  if (!btn || !btn.offsetParent) { pill.style.opacity = btn ? '' : '0'; return }
  pill.style.opacity = ''
  const vert = getComputedStyle(nav).flexDirection.startsWith('column')
  const to = vert ? `translate(0,${btn.offsetTop}px)` : `translate(${btn.offsetLeft}px,0)`
  const from = pill.style.transform || to
  pill.style.transform = to
  // data-pill="fit": la pillola prende la larghezza della voce; durante il viaggio si stira con scaleX
  let sx = 1
  if (pill.dataset.pill === 'fit') { const w0 = pill.offsetWidth; pill.style.width = btn.offsetWidth + 'px'; sx = w0 / btn.offsetWidth || 1 }
  if (animate && !s.reduce && from !== to) pill.animate([{ transform: `${from} scaleX(${sx})`, transformOrigin: '0 0' }, { transform: `${to} scaleX(1)`, transformOrigin: '0 0' }], RK.spring(...(M().pill || [420, 34])))
})

const swap = async (outEl, inEl, dir, level) => {
  if (s.reduce) {
    anim(inEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'linear' })
    await anim(outEl, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'linear' }).finished
    return
  }
  const m = M()[level] || M().view
  const sp = RK.spring(...m.spring)
  anim(inEl, m.in(dir), { duration: sp.duration, easing: sp.easing, delay: m.delay || 0 })
  await anim(outEl, m.out(dir), { duration: m.outDur || 180, easing: m.outEase || 'cubic-bezier(.4,0,1,1)' }).finished
}

RK.go = async (next) => {
  if (busy || next === s.screen) return
  busy = true
  const dir = order[next] > order[s.screen] ? 1 : -1
  const cross = next === 'install' || s.screen === 'install'
  const prev = s.screen
  s.screen = next
  syncBar()
  if (cross) {
    const fresh = document.createElement('div')
    fresh.className = 'app'
    stage.append(fresh)
    paint(fresh, next)
    await swap(app, fresh, dir, 'app')
    app.remove()
    app = fresh
  } else {
    const vp = $('.viewport', app), old = $('.view', vp)
    const nv = document.createElement('div')
    nv.className = 'view'
    nv.innerHTML = DIR[next](ctx())
    old.classList.add('leaving')
    vp.append(nv)
    app.querySelectorAll('[data-go]').forEach((b) => b.dataset.go === next ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'))
    placePill(app, next)
    DIR.mount?.(next, app, ctx(), { from: prev })
    await swap(old, nv, dir, 'view')
    old.remove()
  }
  $('h1', app)?.focus({ preventScroll: true })
  busy = false
}

// Ridisegna la schermata corrente senza transizione e lascia alla direzione il feedback
const refresh = (extra) => {
  const v = $('.view', app)
  if (!v) return
  const top = v.scrollTop
  v.innerHTML = DIR[s.screen](ctx())
  v.scrollTop = top
  DIR.mount?.(s.screen, app, ctx(), extra)
}

RK.toast = (title, body = '') => {
  let box = $('.toasts', stage)
  if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('aria-live', 'polite'); stage.append(box) }
  const t = document.createElement('div')
  t.className = 'toast'
  t.setAttribute('role', 'status')
  t.innerHTML = DIR.toast ? DIR.toast(title, body) : `<b>${title}</b>${body ? `<span>${body}</span>` : ''}`
  box.append(t)
  const sp = RK.spring(...(M().toast || [520, 30]))
  if (!s.reduce) anim(t, [{ transform: 'translateY(-130%) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], sp)
  const bye = () => anim(t, [{ opacity: 1 }, { opacity: 0, transform: s.reduce ? 'none' : 'translateY(-40%) scale(.97)' }], { duration: s.reduce ? 120 : 200, easing: 'cubic-bezier(.4,0,1,1)' }).finished.then(() => t.remove())
  t.addEventListener('click', bye, { once: true })
  setTimeout(bye, 3600)
}

// Foglio dal basso: molla in entrata, trascinamento con elastico verso l'alto, chiusura per distanza o velocità
let sheet
RK.openSheet = () => {
  if (sheet) return
  const c = ctx(), back = document.activeElement
  const scrim = document.createElement('div'), el = document.createElement('div')
  scrim.className = 'scrim'
  el.className = 'sheet'
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-modal', 'true')
  el.setAttribute('aria-labelledby', 'sh-t')
  el.innerHTML = `<div class="grab" data-grab aria-hidden="true"></div><div class="sb">${DIR.sheet(c)}</div>`
  stage.append(scrim, el)
  sheet = { el, scrim, back, desk: c.desk }
  const sp = RK.spring(...M().sheet)
  anim(scrim, [{ opacity: 0 }, { opacity: 1 }], { duration: s.reduce ? 120 : 240, easing: 'ease-out' })
  if (s.reduce) anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 })
  else if (c.desk) anim(el, [{ opacity: 0, transform: 'scale(.94) translateY(12px)' }, { opacity: 1, transform: 'none' }], sp)
  else anim(el, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], sp)
  DIR.mountSheet?.(el, c)
  setTimeout(() => $('input', el)?.focus({ preventScroll: true }), s.reduce ? 60 : 280)
  scrim.addEventListener('click', () => RK.closeSheet())
  drag(el, scrim)
}
RK.closeSheet = async (vy = 0) => {
  if (!sheet) return
  const { el, scrim, back, desk } = sheet
  sheet = undefined
  el.getAnimations().forEach((a) => { a.commitStyles?.(); a.cancel() })
  const cur = el.style.transform || 'translateY(0)'
  const fast = vy > 0.6 ? 160 : 230
  anim(scrim, [{ opacity: getComputedStyle(scrim).opacity }, { opacity: 0 }], { duration: fast })
  const out = s.reduce || desk ? [{ opacity: 1, transform: cur }, { opacity: 0, transform: s.reduce ? cur : 'scale(.96)' }] : [{ transform: cur }, { transform: 'translateY(105%)' }]
  await anim(el, out, { duration: s.reduce ? 120 : fast, easing: 'cubic-bezier(.4,0,1,1)' }).finished
  el.remove(); scrim.remove()
  back?.focus?.({ preventScroll: true })
}
const drag = (el, scrim) => {
  let st
  el.addEventListener('pointerdown', (e) => {
    if (sheet?.desk || e.target.closest('input,button,a,select,textarea')) return
    st = { y: e.clientY, t: performance.now(), vy: 0, dy: 0, h: el.offsetHeight }
    el.getAnimations().forEach((a) => { a.commitStyles?.(); a.cancel() })
    el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove', (e) => {
    if (!st) return
    const now = performance.now(), dy = e.clientY - st.y
    st.vy = st.vy * 0.4 + ((dy - st.dy) / Math.max(1, now - st.t)) * 0.6
    st.dy = dy; st.t = now
    const y = dy < 0 ? -Math.sqrt(-dy) * 2.2 : dy // elastico verso l'alto
    el.style.transform = `translateY(${y}px)`
    scrim.style.opacity = String(Math.max(0, 1 - dy / st.h))
  })
  const end = () => {
    if (!st) return
    const { dy, vy } = st
    st = undefined
    if (dy > 110 || vy > 0.6) return RK.closeSheet(vy)
    const sp = RK.spring(...M().sheet)
    anim(el, [{ transform: el.style.transform || 'none' }, { transform: 'translateY(0)' }], sp)
    anim(scrim, [{ opacity: scrim.style.opacity || 1 }, { opacity: 1 }], { duration: 200 })
    el.style.transform = ''; scrim.style.opacity = ''
  }
  el.addEventListener('pointerup', end)
  el.addEventListener('pointercancel', end)
}

const kmSubmit = (form) => {
  const input = $('input', form), err = $('[data-err]', form)
  const v = Number(String(input.value).replace(/\D/g, ''))
  if (!v || v < D.km) {
    err.textContent = !v ? 'Scrivi i km che leggi sul contachilometri.' : `Non può essere meno dell'ultima lettura: ${RK.fmt(D.km)} km.`
    input.setAttribute('aria-invalid', 'true')
    if (!s.reduce) anim(input.parentElement, [0, -8, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 360, easing: 'ease-out' })
    return
  }
  const from = D.km
  D.km = v
  sync()
  RK.closeSheet()
  setTimeout(() => { refresh({ fromKm: from }); RK.toast('Km aggiornati', `${RK.fmt(from)} → ${RK.fmt(v)} km`) }, s.reduce ? 140 : 200)
}

RK.boot = () => {
  document.body.insertAdjacentHTML('afterbegin', `${toolbar()}<div class="wrap"><div class="stage" id="stage"><div class="app"></div></div></div>`)
  stage = $('#stage'); app = $('.app', stage)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button,[data-go]')
    if (!b) return
    const k = b.dataset
    if (k.scr) return RK.go(k.scr)
    if (k.go) return RK.go(k.go)
    if (k.act === 'sheet') return RK.openSheet()
    if (k.theme) { s.theme = k.theme; stage.dataset.t = s.theme; return syncBar() }
    if (k.w) { s.w = k.w; return render() }
    if (k.reduce) { s.reduce = k.reduce === 'true'; return render() }
    if (k.os) { s.os = k.os; return render() }
    if (k.soon !== undefined) return RK.toast('Non in questo prototipo', 'Qui ci sono Installa, Cruscotto, Manutenzione e il foglio km.')
    if (k.step) {
      const input = $('.sheet input'); if (!input) return
      input.value = RK.fmt(Math.max(0, Number(input.value.replace(/\D/g, '')) + Number(k.step)))
      $('[data-err]').textContent = ''
      DIR.onStep?.(input, Number(k.step), s.reduce)
    }
    if (k.done) {
      const i = D.items.find((x) => x.id === k.done)
      if (i.id === 'olio') { D.oilAt = D.km; sync() } else Object.assign(i, { left: i.unit === 'km' ? 1000 : 90, progress: 0, status: 'ok', note: 'Fatto oggi' })
      refresh({ done: i.id })
      RK.toast('Segnata come fatta', i.label)
    }
    if (k.enter !== undefined) return RK.go('dash')
  })
  document.addEventListener('submit', (e) => { if (e.target.matches('[data-km]')) { e.preventDefault(); kmSubmit(e.target) } })
  document.addEventListener('keydown', (e) => {
    if (!sheet) return
    if (e.key === 'Escape') return RK.closeSheet()
    if (e.key === 'Tab') {
      const f = [...sheet.el.querySelectorAll('button,input,a[href]')]
      const first = f[0], last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
  })
  new ResizeObserver(() => { const d = stage.clientWidth >= 900; if (d !== stage._d) { stage._d = d; render() } }).observe(stage)
  render()
}
}
