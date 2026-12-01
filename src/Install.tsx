import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { Mark } from './Mark'
import { guideLayout, shareChromeSide, type SafeArea, type ViewportBox } from './domain/installGuide'
import type { Platform } from './domain/platform'
import { promptInstall, useInstallState } from './installPrompt'
import { LegalLinks } from './Legal'
import { btn } from './ui'

// Pagina mostrata sui telefoni fuori dall'app installata: porta a installare Revkeeper sulla schermata Home.
// Prototipo approvato: issues/402-prototipo-installazione-e-benvenuto.md
// Su iPhone la guida è una scheda fissata nel visualViewport, dal lato opposto a Condividi/···, così resta
// leggibile anche quando Safari apre il foglio di condivisione o la barra copre il fondo.

const URL = 'https://revkeeper.pages.dev/'
const big = `${btn.primary} h-14 w-full text-[17px]`
const second = `${btn.secondary} h-13 w-full text-[16px]`
const GUIDE_HIDE = 'revkeeper.installGuideHide'

const Icon = ({ d, className = '' }: { d: ReactNode; className?: string }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    {d}
  </svg>
)
const Dots = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
)
const ShareIcon = <Icon d={<><path d="M12 3v12M8 7l4-4 4 4" /><path d="M8 11H6v10h12V11h-2" /></>} />
const AddIcon = <Icon d={<><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></>} />
const Toggle = () => (
  <span aria-hidden="true" className="relative block h-7 w-[46px] rounded-full bg-[#34c759]"><i className="absolute right-0.5 top-0.5 size-6 rounded-full bg-white" /></span>
)
const B = ({ children }: { children: ReactNode }) => <b className="font-semibold">{children}</b>

const Shell = ({ children }: { children: ReactNode }) => (
  <main className="mx-auto flex min-h-dvh max-w-sm flex-col px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(28px,env(safe-area-inset-top))]">
    <header className="flex items-center gap-2.5">
      <Mark size={36} />
      <span className="t-display text-[22px]">revkeeper</span>
    </header>
    {children}
    <p className="m-0 mt-3 text-[13px] text-ink-3">Già installata? Aprila dall'icona sulla schermata Home.</p>
    <LegalLinks className="mt-2" />
  </main>
)

const CopyLink = () => {
  const [copied, setCopied] = useState(false)
  if (copied)
    return (
      <>
        <p role="status" className="m-0 flex h-13 items-center justify-center gap-2.5 rounded-full bg-lime-soft text-[16px] font-semibold text-lime-ink animate-[pop_260ms_var(--ease-out)]">
          <Icon d={<path d="M5 12.5l4.5 4.5L19 7.5" className="animate-[draw_420ms_ease-out_120ms_both] [stroke-dasharray:24]" />} />
          Link copiato
        </p>
        <p className="m-0 text-sm text-ink-2">Ora apri il browser e incolla il link nella barra degli indirizzi.</p>
      </>
    )
  return (
    <button className={second} onClick={() => void navigator.clipboard?.writeText(URL).then(() => setCopied(true), () => setCopied(true))}>
      <Icon d={<><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></>} />
      Copia link
    </button>
  )
}

// Browser interno di un'app (Instagram, Facebook…) o browser che non sa installare: si passa a Safari o Chrome
const OpenElsewhere = ({ p }: { p: Platform }) => {
  const ios = p.os === 'ios'
  const target = ios ? 'Safari' : 'Chrome'
  // x-safari-https: non documentato da Apple ma funziona da iOS 17; intent:// apre Chrome su Android. Se falliscono resta "Copia link"
  const href = ios ? `x-safari-${URL}` : `intent://${URL.slice(8)}#Intent;scheme=https;package=com.android.chrome;end`
  return (
    <>
      <div className="mx-auto mb-5 mt-8 flex items-center gap-4" aria-hidden="true">
        <span className="grid size-14 place-items-center rounded-[14px] bg-surface text-ink-3 shadow-1 ring-1 ring-line"><Dots /></span>
        <svg width="34" height="16" viewBox="0 0 26 16" fill="none" stroke="var(--rk-lime-ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="animate-[nudge_1.8s_ease-in-out_infinite]"><path d="M2 8h20M16 2l6 6-6 6" /></svg>
        <Mark size={56} />
      </div>
      <h1 className="m-0 t-display text-[32px]">Aprila in {target} per installarla</h1>
      <p className="m-0 mt-2.5 text-[15px] leading-normal text-ink-2">
        {p.inApp ? `Stai usando il browser interno di ${p.inApp}, che non può aggiungere app alla schermata Home.` : `Questo browser non può aggiungere app alla schermata Home.`}
      </p>
      <div className="mt-auto grid gap-2.5 pt-6">
        <a href={href} className={big}>
          <Icon d={<><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></>} />
          Apri in {target}
        </a>
        <CopyLink />
        {p.inApp && (
          <p className="m-0 text-[13px] leading-normal text-ink-3">
            Il pulsante non funziona? Tocca <span className="text-ink-2">···</span> in alto a destra e scegli <span className="text-ink-2">Apri nel browser</span>.
          </p>
        )}
      </div>
    </>
  )
}

// Presentazione comune a telefono e computer: l'interfaccia vera al posto di un secondo logo (revisione con taste-skill)
const TITLE = 'Il libretto di manutenzione della tua moto.'
const LEAD = 'Scrivi i km del cruscotto: Revkeeper ti dice quando tocca olio, catena, gomme e revisione, e ti avvisa prima di assicurazione e bollo.'
const FACT = 'Oltre 6.000 modelli in elenco · gratis, senza pubblicità · funziona anche senza rete'
const POINTS = [
  'Scegli marca, modello e anno: gli intervalli si compilano da soli',
  'Aggiorni i km con un tocco e le scadenze si ricalcolano',
  'Ti avvisa 30 giorni, 7 giorni e il giorno stesso',
]
const Points = () => (
  <ol className="m-0 mt-5 grid list-none gap-3 p-0 text-[15px] text-ink">
    {POINTS.map((t, i) => (
      <li key={i} className="flex items-center gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-lime t-num text-[14px] text-black">{i + 1}</span>
        {t}
      </li>
    ))}
  </ol>
)
// Telefono: il riquadro del prossimo intervento, ritagliato dalla schermata vera del cruscotto
const Pitch = () => (
  <div data-stagger className="contents">
    <div className="mt-6 h-[140px] overflow-hidden rounded-[20px] bg-bg shadow-2 ring-1 ring-line" aria-hidden="true">
      <img src="/landing/cruscotto.webp" alt="" width={680} height={1472} className="-mt-[17%] w-full" />
    </div>
    <h1 className="m-0 mt-5 t-display text-[28px]">{TITLE}</h1>
    <Points />
  </div>
)

const ANDROID_HELP: Partial<Record<Platform['browser'], ReactNode>> = {
  chrome: <>In Chrome tocca <B>⋮</B> in alto a destra, poi <B>Installa e crea scorciatoia</B> e <B>Installa</B>.</>,
  samsung: <>Tocca <B>≡</B> in basso a destra, poi <B>Aggiungi pagina a</B> e <B>Schermata Home</B>.</>,
}

const Android = ({ p }: { p: Platform }) => {
  const state = useInstallState()
  const [help, setHelp] = useState(false)
  const canSelf = p.browser === 'chrome' || p.browser === 'samsung' || p.browser === 'opera'
  const install = async () => {
    if (await promptInstall()) return
    // Niente popup (prima visita troppo breve o rifiutato da poco): passi del menu, o Chrome per gli altri browser
    if (canSelf) setHelp(true)
    else location.href = `intent://${URL.slice(8)}#Intent;scheme=https;package=com.android.chrome;end`
  }
  return (
    <>
      <Pitch />
      <div className="mt-auto grid gap-3 pt-6">
        {state === 'installed' ? (
          <p role="status" className="m-0 flex items-center gap-3 rounded-lg bg-surface px-4 py-3.5 shadow-1 ring-1 ring-line animate-[pop_520ms_var(--ease-out)]">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lime text-black"><Icon d={<path d="M5 12.5l4.5 4.5L19 7.5" />} /></span>
            <span className="grid gap-0.5"><b className="font-semibold">Installata</b><span className="text-[13px] text-ink-3">Aprila dall'icona Revkeeper sulla schermata Home.</span></span>
          </p>
        ) : (
          <button onClick={() => void install()} className={big}>
            <Icon d={<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />} />
            Installa sul telefono
          </button>
        )}
        {canSelf && state !== 'installed' && (
          <details open={help} onToggle={(e) => setHelp(e.currentTarget.open)} className="text-[13px] text-ink-3">
            <summary className="flex min-h-8 cursor-pointer items-center">Il pulsante non apre niente?</summary>
            <p className="m-0 mt-1.5 leading-normal [&_b]:text-ink">{ANDROID_HELP[p.browser] ?? ANDROID_HELP.chrome}</p>
          </details>
        )}
      </div>
    </>
  )
}

type Step = { text: ReactNode; chip: ReactNode }
const common: Step[] = [
  { text: <>Scorri e tocca <B>Aggiungi alla schermata Home</B></>, chip: AddIcon },
  { text: <>Lascia attivo <B>Apri come app web</B>, se c'è, e tocca <B>Aggiungi</B></>, chip: <Toggle /> },
]
const iosSteps = (p: Platform): Step[] => {
  if (p.browser === 'chrome') return [{ text: <>Tocca <B>Condividi</B> in alto a destra, nella barra dell'indirizzo</>, chip: ShareIcon }, ...common]
  if (p.browser === 'edge') return [{ text: <>Tocca <B>···</B> in basso, poi <B>Condividi</B></>, chip: <Dots /> }, ...common]
  if (p.browser === 'firefox') return [{ text: <>Tocca <B>≡</B> in basso a destra, poi <B>Condividi</B></>, chip: <Icon d={<path d="M4 7h16M4 12h16M4 17h16" />} /> }, ...common]
  if ((p.safariVersion ?? 26) < 26) return [{ text: <>Tocca <B>Condividi</B> nella barra in basso</>, chip: ShareIcon }, ...common]
  // Safari 26: ··· → Condividi → Visualizza altro → Aggiungi alla schermata Home
  return [
    { text: <>Tocca <B>···</B> in basso a destra</>, chip: <Dots /> },
    { text: <>Tocca <B>Condividi</B></>, chip: ShareIcon },
    { text: <>Tocca <B>Visualizza altro</B></>, chip: <Icon d={<path d="M6 9l6 6 6-6" />} /> },
    { text: <>Tocca <B>Aggiungi alla schermata Home</B></>, chip: AddIcon },
  ]
}

const readViewport = (): ViewportBox & { layoutHeight: number } => {
  const vv = window.visualViewport
  return {
    offsetTop: vv?.offsetTop ?? 0,
    offsetLeft: vv?.offsetLeft ?? 0,
    height: vv?.height ?? window.innerHeight,
    width: vv?.width ?? window.innerWidth,
    layoutHeight: window.innerHeight,
  }
}

const useVisualViewport = () => {
  const [box, setBox] = useState(readViewport)
  useEffect(() => {
    const on = () => setBox(readViewport())
    const vv = window.visualViewport
    vv?.addEventListener('resize', on)
    vv?.addEventListener('scroll', on)
    window.addEventListener('resize', on)
    on()
    return () => {
      vv?.removeEventListener('resize', on)
      vv?.removeEventListener('scroll', on)
      window.removeEventListener('resize', on)
    }
  }, [])
  return box
}

const useSafeArea = (): SafeArea => {
  const [safe, setSafe] = useState<SafeArea>({ top: 0, right: 0, bottom: 0, left: 0 })
  useEffect(() => {
    const el = document.createElement('div')
    el.style.cssText = 'position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'
    document.body.appendChild(el)
    const read = () => {
      const s = getComputedStyle(el)
      setSafe({
        top: parseFloat(s.paddingTop) || 0,
        right: parseFloat(s.paddingRight) || 0,
        bottom: parseFloat(s.paddingBottom) || 0,
        left: parseFloat(s.paddingLeft) || 0,
      })
    }
    read()
    window.addEventListener('resize', read)
    window.visualViewport?.addEventListener('resize', read)
    return () => {
      el.remove()
      window.removeEventListener('resize', read)
      window.visualViewport?.removeEventListener('resize', read)
    }
  }, [])
  return safe
}

const hiddenGuide = () => {
  try {
    return sessionStorage.getItem(GUIDE_HIDE) === '1'
  } catch {
    return false
  }
}

const Iphone = ({ p }: { p: Platform }) => {
  const steps = iosSteps(p)
  const [active, setActive] = useState(0)
  const [hidden, setHidden] = useState(hiddenGuide)
  const vv = useVisualViewport()
  const safe = useSafeArea()
  const chrome = shareChromeSide(p)
  const layout = guideLayout({ chrome, visual: vv, layoutHeight: vv.layoutHeight, safe })
  // I passi si accendono uno dopo l'altro; con "riduci movimento" restano tutti fermi
  useEffect(() => {
    if (hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setActive((a) => (a + 1) % steps.length), 2600)
    return () => clearInterval(id)
  }, [steps.length, hidden])

  const compact = layout.sheetOpen || layout.card.maxHeight < 300
  const boxStyle = (maxH?: number): CSSProperties => ({
    top: layout.card.top,
    bottom: layout.card.bottom,
    left: layout.card.left,
    width: layout.card.width,
    ...(maxH !== undefined ? { maxHeight: maxH } : {}),
  })

  useEffect(() => {
    const el = document.querySelector<HTMLElement>('[data-testid="install-guide-steps"]')
    if (!el) return
    if (compact) el.scrollTop = 0
    else document.querySelectorAll<HTMLElement>('[data-testid="install-guide-step"]')[active]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [compact, active, layout.card.maxHeight])

  const dismiss = () => {
    try {
      sessionStorage.setItem(GUIDE_HIDE, '1')
    } catch { /* private mode */ }
    setHidden(true)
  }
  const show = () => {
    try {
      sessionStorage.removeItem(GUIDE_HIDE)
    } catch { /* private mode */ }
    setHidden(false)
  }

  if (hidden) {
    return (
      <div className="min-h-dvh bg-bg">
        <button
          type="button"
          data-testid="install-guide-show"
          onClick={show}
          className="fixed z-20 max-w-[min(100%,24rem)] rounded-full bg-ink px-5 py-3 text-[15px] font-semibold text-bg shadow-2"
          style={boxStyle()}
        >
          Mostra i passaggi
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-bg">
      <section
        data-testid="install-guide"
        role="region"
        aria-labelledby="install-guide-title"
        className="fixed z-20 flex flex-col overflow-hidden rounded-[28px] bg-surface shadow-2 ring-1 ring-line"
        style={boxStyle(layout.card.maxHeight)}
      >
        <header className="flex shrink-0 items-center gap-2.5 px-4 pt-3">
          <Mark size={32} />
          <span className="t-display flex-1 text-[20px]">revkeeper</span>
          <button
            type="button"
            data-testid="install-guide-dismiss"
            aria-label="Nascondi le istruzioni"
            onClick={dismiss}
            className="grid size-11 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-sunken hover:text-ink"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>
        <div data-testid="install-guide-steps" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-2 [-webkit-overflow-scrolling:touch]">
          <h1 id="install-guide-title" className={compact ? 'sr-only' : 'm-0 t-display text-[28px] leading-tight'}>Aggiungila alla schermata Home</h1>
          {!compact && <p className="m-0 mt-2 text-[15px] leading-normal text-ink-2">Revkeeper si usa come app. Bastano pochi tocchi, poi si apre dall'icona.</p>}
          <ol className={`-mx-1 grid list-none gap-1.5 p-0 ${compact ? 'mt-2' : 'mt-3'}`}>
            {steps.map((s, i) => (
              <li
                key={i}
                data-testid="install-guide-step"
                className={`flex items-center gap-3 rounded-2xl transition-[background-color,box-shadow] duration-300 ${compact ? 'p-2' : 'p-3'} ${i === active ? 'bg-bg shadow-[0_0_0_2px_var(--rk-ink)] dark:shadow-[0_0_0_2px_var(--rk-lime)]' : ''}`}
              >
                <span className={`grid size-[30px] shrink-0 place-items-center rounded-full t-num text-[17px] transition-colors duration-300 ${i === active ? 'bg-lime text-black' : 'bg-sunken text-ink-3'}`}>{i + 1}</span>
                <span className="flex-1 text-[15px] leading-snug">{s.text}</span>
                {!compact && (
                  <span aria-hidden="true" className="relative grid size-10 shrink-0 place-items-center rounded-full bg-ink text-bg">
                    {s.chip}
                    {i === active && <i key={active} className="absolute -inset-1.5 rounded-full border-2 border-lime-ink motion-safe:animate-[tap_1.2s_ease-out_300ms_both]" />}
                  </span>
                )}
              </li>
            ))}
          </ol>
          {!compact && (
            <>
              <p className="m-0 mt-3 text-[13px] leading-normal text-ink-3">
                Non trovi <span className="text-ink-2">Aggiungi alla schermata Home</span>? Tocca <span className="text-ink-2">Modifica azioni</span> in fondo all'elenco. Se ancora non c'è, apri il sito direttamente in Safari.
              </p>
              <p className="m-0 mt-3 text-[13px] text-ink-3">Già installata? Aprila dall'icona sulla schermata Home.</p>
            </>
          )}
        </div>
      </section>
      {layout.arrow && (
        <div
          data-testid="install-guide-arrow"
          className="pointer-events-none fixed z-20"
          style={{ top: layout.arrow.top, left: layout.arrow.left }}
          aria-hidden="true"
        >
          <svg width="26" height="30" viewBox="0 0 26 30" fill="none" stroke="var(--rk-lime-ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="motion-safe:animate-[bob_1.2s_ease-in-out_infinite]">
            {layout.arrow.direction === 'down' ? <path d="M13 2v24M4 17l9 9 9-9" /> : <path d="M13 28V4M4 13l9-9 9 9" />}
          </svg>
        </div>
      )}
    </div>
  )
}

const STARTED = 'revkeeper.installStarted'
const IphoneStart = ({ p }: { p: Platform }) => {
  const [started, setStarted] = useState(() => {
    try { return sessionStorage.getItem(STARTED) === '1' } catch { return false }
  })
  if (started) return <Iphone p={p} />
  const start = () => {
    try { sessionStorage.setItem(STARTED, '1') } catch { /* private mode */ }
    setStarted(true)
  }
  return (
    <Shell>
      <Pitch />
      <div className="mt-auto grid gap-3 pt-6">
        <button type="button" onClick={start} className={big}>
          <Icon d={<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />} />
          Installa sul telefono
        </button>
      </div>
    </Shell>
  )
}

export const Install = ({ platform: p }: { platform: Platform }) => {
  if (p.os === 'android') return <Shell>{p.inApp ? <OpenElsewhere p={p} /> : <Android p={p} />}</Shell>
  if (p.inApp || p.browser === 'opera' || p.browser === 'other') return <Shell><OpenElsewhere p={p} /></Shell>
  return <IphoneStart p={p} />
}

// Computer, prima volta: presentazione con QR per il telefono, oppure si entra subito.
// Una sola schermata: barra, presentazione con l'interfaccia vera accanto, piè di pagina; margini uguali (.wrap)
export const Landing = ({ onEnter }: { onEnter: () => void }) => (
  <>
    <header className="nav absolute inset-x-0 top-0 z-10">
      <div className="wrap flex h-16 items-center gap-2.5">
        <Mark size={32} />
        <span className="t-display text-[20px]">revkeeper</span>
      </div>
    </header>
    <main>
      <section data-enter className="hero flex min-h-svh items-center pb-10 pt-24 lg:h-svh lg:pb-0 lg:pt-16">
        <div className="wrap grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,340px)] lg:gap-24">
          <div className="hero-text flex min-w-0 flex-col">
            <h1 className="m-0 t-display text-[40px] lg:text-[60px]">{TITLE}</h1>
            <p className="m-0 mt-4 max-w-[56ch] text-[17px] leading-normal text-ink-2">{LEAD}</p>
            <p className="m-0 mt-4 text-[14px] font-semibold text-ink">{FACT}</p>
            <div className="mt-8 flex max-w-[560px] flex-wrap items-center gap-5 rounded-lg bg-surface p-4 shadow-1 ring-1 ring-line sm:flex-nowrap">
              <img src="/qr.svg" alt="Codice QR per aprire revkeeper.pages.dev sul telefono" width={112} height={112} className="shrink-0 rounded-md bg-white p-1" />
              <div className="grid min-w-0 gap-2.5">
                <b className="text-[17px] font-semibold">È fatta per il telefono</b>
                <p className="m-0 text-[15px] leading-normal text-ink-2">Inquadra il codice con la fotocamera per aprirla e installarla.</p>
                <button type="button" onClick={onEnter} className={`${btn.secondary} h-11 justify-self-start px-5 text-[15px]`}>Usala dal computer</button>
              </div>
            </div>
          </div>
          <img data-enter-late src="/landing/cruscotto.webp" alt="Il cruscotto di Revkeeper con il prossimo intervento e le scadenze" width={680} height={1472} className="w-full max-w-[260px] justify-self-center rounded-[32px] shadow-3 ring-1 ring-line lg:max-h-[calc(100svh-9rem)] lg:w-auto lg:max-w-full" />
        </div>
      </section>
    </main>
    <footer className="closing border-t border-line">
      <div className="wrap flex flex-wrap items-center justify-between gap-3 py-6">
        <p className="m-0 text-[15px] text-ink-2">Gratis e senza account: la apri, aggiungi la moto e sei pronto.</p>
        <LegalLinks />
      </div>
    </footer>
  </>
)
