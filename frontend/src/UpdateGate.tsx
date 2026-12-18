import { useEffect, useRef, useState } from 'react'
import { Check, RefreshCw, ShieldCheck } from 'lucide-react'

type UpdateState = 'ready' | 'applying' | 'error'

/** Updates are activated after an explicit click, including in other open tabs. */
export function UpdateGate() {
  const [state, setState] = useState<UpdateState | null>(null)
  const [requiresReload, setRequiresReload] = useState(false)
  const [message, setMessage] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null)
  const workerRef = useRef<ServiceWorker | null>(null)
  const applyingRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const serviceWorker = navigator.serviceWorker
    let disposed = false
    let hadController = Boolean(serviceWorker.controller)
    const removeListeners: (() => void)[] = []

    const offerUpdate = (worker: ServiceWorker) => {
      workerRef.current = worker
      if (!disposed) setState(current => current === 'applying' ? current : 'ready')
    }

    const observeInstallation = (registration: ServiceWorkerRegistration) => {
      const worker = registration.installing
      if (!worker) return
      const changed = () => {
        if (worker.state === 'installed' && serviceWorker.controller) offerUpdate(worker)
      }
      worker.addEventListener('statechange', changed)
      removeListeners.push(() => worker.removeEventListener('statechange', changed))
      changed()
    }

    const controllerChanged = () => {
      if (!hadController) {
        hadController = true
        return
      }
      if (applyingRef.current) {
        if (timerRef.current) clearTimeout(timerRef.current)
        window.location.reload()
        return
      }
      if (!disposed) {
        workerRef.current = null
        setRequiresReload(true)
        setState('ready')
      }
    }
    serviceWorker.addEventListener('controllerchange', controllerChanged)

    const check = async () => {
      const registration = registrationRef.current
      if (!registration || document.visibilityState === 'hidden' || !navigator.onLine) return
      try {
        await registration.update()
        if (registration.waiting) offerUpdate(registration.waiting)
      } catch {
        // A failed discovery must leave the current offline application usable.
      }
    }

    serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
      scope: import.meta.env.BASE_URL,
      updateViaCache: 'none',
    }).then(registration => {
      if (disposed) return
      registrationRef.current = registration
      if (registration.waiting) offerUpdate(registration.waiting)
      observeInstallation(registration)
      const found = () => observeInstallation(registration)
      registration.addEventListener('updatefound', found)
      removeListeners.push(() => registration.removeEventListener('updatefound', found))
      void check()
    }).catch(() => {
      // Browsers that restrict service workers can still use the online interface.
    })

    const onVisible = () => { void check() }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    window.addEventListener('online', onVisible)
    const interval = setInterval(onVisible, 60_000)
    return () => {
      disposed = true
      clearInterval(interval)
      if (timerRef.current) clearTimeout(timerRef.current)
      removeListeners.forEach(remove => remove())
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      window.removeEventListener('online', onVisible)
      serviceWorker.removeEventListener('controllerchange', controllerChanged)
    }
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (state && dialog && !dialog.open) dialog.showModal()
  }, [state])

  const applyUpdate = () => {
    if (requiresReload) {
      window.location.reload()
      return
    }
    const worker = registrationRef.current?.waiting ?? workerRef.current
    if (!worker || worker.state === 'redundant') {
      setRequiresReload(true)
      setState('error')
      setMessage('La version a déjà changé. Rechargez cet espace pour continuer.')
      return
    }
    applyingRef.current = true
    setState('applying')
    setMessage('')
    timerRef.current = setTimeout(() => {
      applyingRef.current = false
      setState('error')
      setMessage('L’activation prend plus de temps que prévu. Réessayez la mise à jour.')
    }, 15_000)
    try {
      worker.postMessage({ type: 'ACTIVATE_UPDATE' })
    } catch {
      if (timerRef.current) clearTimeout(timerRef.current)
      applyingRef.current = false
      setState('error')
      setMessage('La mise à jour n’a pas pu être activée. Réessayez.')
    }
  }

  if (!state) return null
  return (
    <dialog ref={dialogRef} className="install-dialog update-dialog"
      aria-labelledby="update-title" aria-describedby="update-description"
      onCancel={event => event.preventDefault()}>
      <div className="install-content update-content">
        <div className="update-seal"><img src={`${import.meta.env.BASE_URL}assets/drc-government-emblem.png`} alt="Emblème de la RDC"/></div>
        <div className="update-eyebrow"><ShieldCheck size={15}/> Mise à jour requise</div>
        <h2 id="update-title">Une nouvelle version est prête</h2>
        <p id="update-description">{requiresReload
          ? 'La mise à jour a été activée dans un autre onglet. Rechargez cet espace pour continuer avec la version actuelle.'
          : 'La nouvelle version de PHP-SHIELD RDC est téléchargée. Installez-la pour continuer et bénéficier des dernières améliorations.'}</p>
        <ul className="update-checks">
          <li><Check size={16}/> Version téléchargée avant activation</li>
          <li><Check size={16}/> Préférences de cet appareil conservées</li>
        </ul>
        <button type="button" className="login-submit" onClick={applyUpdate}
          disabled={state === 'applying'} aria-busy={state === 'applying'}>
          <RefreshCw size={18} className={state === 'applying' ? 'update-spinner' : undefined}/>
          {state === 'applying' ? 'Installation en cours…' : requiresReload ? 'Recharger l’application' : 'Mettre à jour maintenant'}
        </button>
        <div className="update-feedback" role="status" aria-live="polite">
          {message || (state === 'applying' ? 'Activation de la nouvelle version. L’application va se recharger.' : 'Cette étape est nécessaire pour poursuivre.')}
        </div>
      </div>
    </dialog>
  )
}
