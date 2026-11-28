import { BarChart3, Cloud, Mail, Download, LogOut, Monitor, Moon, RefreshCw, Sun, Trash2, TriangleAlert } from 'lucide-react'
import { AdminStats } from './AdminStats'
import { EMAIL, OWNER, mailto } from './contact'
import { generatedAt as catalogDate } from './data/catalog/_brands.json'
import { LegalLinks } from './Legal'
import { useEffect, useState, type ReactNode } from 'react'
import { getMeta } from './db'
import { GoogleButton } from './GoogleButton'
import { downloadBlob, localBackup } from './localExport'
import { Notifications } from './Notifications'
import { deleteAccount, deleteGuestCopy, downloadAccountExport, logout, logoutAll, syncNow, unsynced } from './sync'
import { readTheme, setTheme, type ThemePref } from './theme'
import { toast } from './toast'
import { PageHead, Screen, Segmented, Sheet, btn, card, link } from './ui'

const ago = (ms?: number) => (ms ? new Date(ms).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) : 'mai')

const Section = ({ title, children, id }: { title: string; children: ReactNode; id: string }) => (
  <section aria-labelledby={id} className="grid gap-3">
    <h2 id={id} className="t-label m-0 px-1 text-ink-3">{title}</h2>
    <div className={`${card} grid gap-4 p-4`}>{children}</div>
  </section>
)

export const Account = ({ onClose, onAccount }: { onClose: () => void; onAccount?: (email?: string) => void }) => {
  const [email, setEmail] = useState<string>()
  const [guest, setGuest] = useState(false)
  const [lastSync, setLastSync] = useState<number>()
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState<'out' | 'del' | 'stats' | 'delGuest'>()
  const [admin, setAdmin] = useState(false)
  const [theme, pickTheme] = useState<ThemePref>(readTheme)

  const refresh = async () => {
    const e = await getMeta<string>('account')
    setEmail(e)
    setGuest(!e && !!(await getMeta<boolean>('guest')))
    onAccount?.(e)
    setLastSync(await getMeta<number>('lastSync'))
  }
  useEffect(() => void refresh(), []) // eslint-disable-line react-hooks/exhaustive-deps
  // Il server decide chi è admin (ADMIN_EMAILS su Cloudflare): qui serve solo a mostrare il pulsante
  useEffect(() => {
    if (!email) return setAdmin(false)
    fetch('/api/me')
      .then((r) => (r.ok ? (r.json() as Promise<{ admin?: boolean } | null>) : null))
      .then((me) => setAdmin(me?.admin === true), () => undefined)
  }, [email])

  const changeTheme = (t: ThemePref) => {
    pickTheme(t)
    setTheme(t)
  }

  const sync = async () => {
    setBusy(true)
    try {
      await syncNow()
      setMsg('')
      toast('Sincronizzato', { kind: 'success', body: 'Garage aggiornato su tutti i dispositivi' })
    } catch (e) {
      setMsg(e instanceof Error ? `Sync non riuscito: ${e.message}` : 'Sync non riuscito')
    } finally {
      setBusy(false)
      void refresh()
    }
  }

  // Uscita o eliminazione: prima prova a salvare online le ultime modifiche; se ne restano, chiede conferma in un foglio
  const [lose, setLose] = useState<{ n: number; go: () => void }>()
  const leave = async (go: () => Promise<void>, failMsg: string, force = false) => {
    setBusy(true)
    try {
      if (!force) {
        await syncNow().catch(() => undefined)
        const n = await unsynced()
        if (n) {
          setAsk(undefined)
          setLose({ n, go: () => void leave(go, failMsg, true) })
          return
        }
      }
      await go()
      location.reload() // l'app riparte vuota
    } catch (e) {
      setMsg(e instanceof Error ? e.message : failMsg)
    } finally {
      setBusy(false)
    }
  }
  const exit = () => leave(logout, 'Uscita non riuscita')
  const exitAll = () => leave(logoutAll, 'Uscita non riuscita')

  const download = async () => {
    setBusy(true)
    try {
      await syncNow()
      await downloadAccountExport()
      toast('Copia scaricata', { body: 'Moto, interventi, documenti e file' })
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Download non riuscito')
    } finally {
      setBusy(false)
      void refresh()
    }
  }

  const copyLocal = async () => {
    setBusy(true)
    try {
      const data = await localBackup()
      downloadBlob('revkeeper-copia.json', new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
      toast('Copia scaricata', { body: 'Il file resta su questo dispositivo' })
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Download non riuscito')
    } finally {
      setBusy(false)
    }
  }

  const wipe = () => leave(deleteAccount, 'Eliminazione non riuscita')


  const wipeGuest = async () => {
    setBusy(true)
    try {
      await deleteGuestCopy()
      setAsk(undefined)
      toast('Copia online eliminata', { body: 'I dati restano su questo telefono; le notifiche sono spente' })
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Eliminazione non riuscita')
    } finally {
      setBusy(false)
      void refresh()
    }
  }

  return (
    <Screen>
      <PageHead title="Account" sub="Accesso, promemoria, aspetto e dati." onBack={onClose} />

      <Section title="Aspetto" id="h-look">
        <Segmented
          id="theme"
          label="Tema"
          value={theme}
          onChange={changeTheme}
          options={[
            { value: 'light', label: 'Chiaro', icon: <Sun size={16} /> },
            { value: 'dark', label: 'Notte', icon: <Moon size={16} /> },
            { value: 'system', label: 'Sistema', icon: <Monitor size={16} /> },
          ]}
        />
        <p className="m-0 text-[13px] text-ink-3">Notte scurisce tutta l'app per guidare di sera; Sistema segue il telefono.</p>
      </Section>

      {email ? (
        <Section title="Sincronizzazione" id="h-sync">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-lime-soft text-lime-ink"><Cloud size={20} /></span>
            <span className="grid min-w-0"><b className="truncate text-[15px] font-semibold">{email}</b><span className="text-[13px] text-ink-3">Ultima sincronizzazione: {ago(lastSync)}</span></span>
          </div>
          <button type="button" onClick={() => void sync()} disabled={busy} className={`${btn.primary} w-full`}><RefreshCw size={17} className={busy ? 'animate-spin' : ''} />Sincronizza ora</button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => void exit()} disabled={busy} className={btn.secondary}><LogOut size={16} />Esci</button>
            <button type="button" onClick={() => setAsk('out')} disabled={busy} className={btn.secondary}>Esci ovunque</button>
          </div>
          <p className="m-0 text-[12px] text-ink-3">Uscendo, i dati restano online ma vengono tolti da questo telefono e le notifiche si spengono.</p>
        </Section>
      ) : (
        <Section title="Accesso" id="h-login">
          <p className="m-0 text-[15px]">Accedi per salvare il garage online e usarlo su più telefoni. Senza accesso l'app funziona lo stesso, solo su questo dispositivo.</p>
          <GoogleButton
            onBusy={setBusy}
            onDone={(err) => {
              if (err) setMsg(err)
              else toast('Dati sincronizzati', { body: 'Accesso eseguito' })
              void refresh()
            }}
          />
          <button type="button" onClick={() => void copyLocal()} disabled={busy} className={`${btn.secondary} justify-self-start`}><Download size={16} />Scarica una copia</button>
          <p className="m-0 text-[12px] text-ink-3">Senza account i dati stanno su questo telefono (con le notifiche attive, una copia anonima serve al server per i promemoria). La copia è un file che resta qui.</p>
        </Section>
      )}

      <section aria-labelledby="h-push" className="grid gap-3">
        <h2 id="h-push" className="t-label m-0 px-1 text-ink-3">Promemoria</h2>
        <Notifications />
      </section>

      {admin && (
        <Section title="Statistiche · solo per te" id="h-stats">
          <p className="m-0 text-[14px] text-ink-2">Utenti, moto e interventi registrati, in numeri aggregati.</p>
          <button type="button" onClick={() => setAsk('stats')} className={`${btn.secondary} w-full`}><BarChart3 size={16} />Apri statistiche</button>
        </Section>
      )}

      {email && (
        <Section title="I tuoi dati" id="h-data">
          <p className="m-0 text-[14px] text-ink-2">Scarica una copia di moto, interventi, documenti e file salvati online, oppure elimina l'account.</p>
          <button type="button" onClick={() => void download()} disabled={busy} className={`${btn.secondary} w-full`}><Download size={16} />Scarica i miei dati</button>
          <button type="button" onClick={() => setAsk('del')} disabled={busy} className={`${btn.ghost} justify-self-start text-red-ink hover:bg-red-soft`}><Trash2 size={16} />Elimina account</button>
        </Section>
      )}

      {guest && (
        <Section title="Copia per le notifiche" id="h-guest">
          <p className="m-0 text-[14px] text-ink-2">Con le notifiche attive una copia anonima di moto, km e scadenze sta sul server per calcolare i promemoria. Foto e PDF restano solo qui.</p>
          <button type="button" onClick={() => void download()} disabled={busy} className={`${btn.secondary} w-full`}><Download size={16} />Scarica la copia online</button>
          <button type="button" onClick={() => setAsk('delGuest')} disabled={busy} className={`${btn.ghost} justify-self-start text-red-ink hover:bg-red-soft`}><Trash2 size={16} />Elimina la copia online</button>
        </Section>
      )}

      {msg && !busy && <p role="alert" className="m-0 rounded-md bg-red-soft px-4 py-3 text-[14px] font-medium text-red-ink">{msg}</p>}
      <p className="m-0 px-1 text-[12px] leading-relaxed text-ink-3">
        Elenco dei modelli e dati tecnici elaborati da{' '}
        <a href="https://vpic.nhtsa.dot.gov/" target="_blank" rel="noopener noreferrer" className="underline decoration-ink-3 underline-offset-2 hover:text-ink">NHTSA vPIC</a>,{' '}
        <a href="https://avoindata.suomi.fi/data/en/dataset/ajoneuvojen-avoin-data" target="_blank" rel="noopener noreferrer" className="underline decoration-ink-3 underline-offset-2 hover:text-ink">Traficom</a>{' '}
        (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className="underline decoration-ink-3 underline-offset-2 hover:text-ink">CC BY 4.0</a>),{' '}
        <a href="https://www.dgt.es/menusecundario/dgt-en-cifras/dgt-en-cifras-resultados/dgt-en-cifras-detalle/Microdatos-de-Matriculaciones-de-Vehiculos-mensual/" target="_blank" rel="noopener noreferrer" className="underline decoration-ink-3 underline-offset-2 hover:text-ink">DGT</a>,{' '}
        <a href="https://opendata.astra.admin.ch/ivzod/4000-Typengenehmigungen_TAS/4300-Datensaetze/TAS_Motorrad.csv" target="_blank" rel="noopener noreferrer" className="underline decoration-ink-3 underline-offset-2 hover:text-ink">Ufficio federale delle strade (USTRA/ASTRA)</a>,{' '}
        schede tecniche e libretti ufficiali dei costruttori. Fonti: Dirección General de Tráfico (Spagna), Traficom (Agenzia finlandese dei trasporti e delle comunicazioni).
        Dati elaborati e aggregati per modello, aggiornati al {new Date(catalogDate).toLocaleDateString('it-IT')}, senza garanzia di esattezza; nessuna fonte partecipa a Revkeeper né lo sostiene.
        Marchi e nomi dei modelli appartengono ai rispettivi proprietari.
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1">
        {EMAIL && <a href={mailto('Revkeeper: assistenza')} className={link}><Mail size={15} />Scrivici</a>}
        <LegalLinks />
      </div>
      <p className="m-0 px-1 text-[12px] text-ink-3">
        © 2026 {OWNER}. Tutti i diritti riservati: codice, design e nome non si possono copiare né riusare.{' '}
        <a href="https://github.com/zsurann/Revkeeper/blob/main/LICENSE" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">Licenza</a>
      </p>

      <Sheet open={ask === 'stats'} onClose={() => setAsk(undefined)} title="Statistiche">
        {ask === 'stats' && <AdminStats />}
      </Sheet>
      <Sheet open={ask === 'del'} onClose={() => setAsk(undefined)} title="Eliminare l'account?">
        <div className="grid gap-4 pb-1">
          <div className="flex gap-3 rounded-md bg-red-soft p-4 text-[14px] text-ink">
            <TriangleAlert size={20} className="mt-0.5 shrink-0 text-red-ink" />
            <span>Verranno cancellati l'account, i dati online e i file. Su questo telefono sparisce tutto. Non si può annullare.</span>
          </div>
          <button type="button" onClick={() => void wipe()} disabled={busy} className={`${btn.danger} w-full`}><Trash2 size={17} />Elimina definitivamente</button>
          <button type="button" onClick={() => setAsk(undefined)} disabled={busy} className={`${btn.secondary} w-full`}>Annulla</button>
        </div>
      </Sheet>
      <Sheet open={!!lose} onClose={() => setLose(undefined)} title="Modifiche non ancora online">
        <div className="grid gap-4 pb-1">
          <div className="flex gap-3 rounded-md bg-red-soft p-4 text-[14px] text-ink">
            <TriangleAlert size={20} className="mt-0.5 shrink-0 text-red-ink" />
            <span>{lose?.n} {lose?.n === 1 ? 'modifica non è ancora online e andrà persa' : 'modifiche non sono ancora online e andranno perse'}. Riprova quando c'è rete, oppure continua lo stesso.</span>
          </div>
          <button type="button" onClick={() => { const go = lose?.go; setLose(undefined); go?.() }} disabled={busy} className={`${btn.danger} w-full`}>Continua lo stesso</button>
          <button type="button" onClick={() => setLose(undefined)} disabled={busy} className={`${btn.secondary} w-full`}>Annulla</button>
        </div>
      </Sheet>
      <Sheet open={ask === 'delGuest'} onClose={() => setAsk(undefined)} title="Eliminare la copia online?">
        <div className="grid gap-4 pb-1">
          <p className="m-0 text-[14px] text-ink-2">Il server cancella la copia anonima e smette di mandare i promemoria. Su questo telefono non cambia niente; puoi riattivare le notifiche quando vuoi.</p>
          <button type="button" onClick={() => void wipeGuest()} disabled={busy} className={`${btn.danger} w-full`}><Trash2 size={17} />Elimina la copia online</button>
          <button type="button" onClick={() => setAsk(undefined)} disabled={busy} className={`${btn.secondary} w-full`}>Annulla</button>
        </div>
      </Sheet>
      <Sheet open={ask === 'out'} onClose={() => setAsk(undefined)} title="Uscire da tutti i dispositivi?">
        <div className="grid gap-4 pb-1">
          <p className="m-0 text-[14px] text-ink-2">Chiude l'accesso su tutti i telefoni. I dati online restano; su questo vengono tolti. Si spengono anche le notifiche su tutti i dispositivi.</p>
          <button type="button" onClick={() => void exitAll()} disabled={busy} className={`${btn.danger} w-full`}><LogOut size={17} />Esci ovunque</button>
          <button type="button" onClick={() => setAsk(undefined)} disabled={busy} className={`${btn.secondary} w-full`}>Annulla</button>
        </div>
      </Sheet>
    </Screen>
  )
}
