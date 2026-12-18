import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react'
import { Activity, AlertTriangle, AppWindow, ArrowRight, ArrowUpRight, Bell, BookOpen, Check, ChevronDown, CircleHelp, Download, FileBarChart, FileSpreadsheet, FileText, Gauge, Globe2, HardDrive, LockKeyhole, LogOut, Menu, Moon, Search, Settings, Shield, ShieldCheck, Smartphone, Sun, Users, X, Eye, EyeOff } from 'lucide-react'
import { downloadPostureExcel, downloadPosturePdf, type ReportData } from './reportExports'

const nav = [
  { title: 'PILOTAGE', links: [['Vue d’ensemble', Gauge], ['Applications', AppWindow], ['Infrastructure', HardDrive]] },
  { title: 'SÉCURITÉ', links: [['Vulnérabilités', Shield], ['Audits PHP', Activity], ['Audits web', Globe2], ['Remédiation', ShieldCheck]] },
  { title: 'GOUVERNANCE', links: [['Rapports', FileBarChart], ['Utilisateurs & rôles', Users], ['Paramètres', Settings]] },
] as const
const navItems = nav.flatMap(group=>group.links.map(([name,Icon])=>({name,Icon})))
const searchKey = (value:string)=>value.trim().toLocaleLowerCase('fr').normalize('NFD').replace(/\p{Diacritic}/gu,'')
const emblemUrl = `${import.meta.env.BASE_URL}assets/drc-government-emblem.png`
const quickLinks = [
  { name: 'Infrastructure', description: 'Serveurs et environnements', Icon: HardDrive },
  { name: 'Vulnérabilités', description: 'Constats et niveaux de sévérité', Icon: Shield },
  { name: 'Rapports', description: 'Synthèses et exports PDF ou Excel', Icon: FileBarChart },
] as const
type User = { id:string; email:string; roles:string[] }
type Dashboard = { applications:number; servers:number; audited_applications:number; awaiting_audit:number; vulnerabilities:{critical:number;high:number;moderate:number;low:number}; open_remediations:number; resolved:number; unsupported_php:number; notice:string }
type InstallPromptEvent = Event & { prompt:()=>Promise<void>; userChoice:Promise<{outcome:'accepted'|'dismissed';platform:string}> }
const empty: Dashboard={applications:0,servers:0,audited_applications:0,awaiting_audit:0,vulnerabilities:{critical:0,high:0,moderate:0,low:0},open_remediations:0,resolved:0,unsupported_php:0,notice:'Aucune donnée inventoriée.'}
const demoDashboard:Dashboard={applications:128,servers:24,audited_applications:96,awaiting_audit:32,vulnerabilities:{critical:2,high:9,moderate:23,low:41},open_remediations:11,resolved:64,unsupported_php:6,notice:'Données de démonstration — indicateurs simulés.'}
const demoTrend=[{month:'Juin',audits:8},{month:'Juil.',audits:11},{month:'Août',audits:15},{month:'Sept.',audits:17},{month:'Oct.',audits:20},{month:'Nov.',audits:25}]
const vulnerabilitiesTotal=(value:Dashboard)=>value.vulnerabilities.critical+value.vulnerabilities.high+value.vulnerabilities.moderate+value.vulnerabilities.low
const descriptions:Record<string,string>={
  'Applications':'Le registre des actifs applicatifs sera disponible après raccordement du module applications à l’API.',
  'Infrastructure':'L’inventaire des serveurs et environnements n’est pas encore activé dans cette version.',
  'Vulnérabilités':'Aucun registre de constats n’est encore raccordé. Aucun résultat fictif ne sera affiché.',
  'Audits PHP':'Les contrôles du runtime PHP seront accessibles après installation du moteur d’audit autorisé.',
  'Audits web':'Les audits web restent désactivés tant que les cibles autorisées et leur périmètre ne sont pas configurés.',
  'Remédiation':'Le suivi des corrections sera activé avec le module de remédiation.',
  'Rapports':'Les exports et rapports seront proposés lorsque les données réelles seront disponibles.',
  'Utilisateurs & rôles':'La gestion des comptes se fait actuellement par le processus de bootstrap administrateur côté serveur.',
  'Paramètres':'Les réglages gouvernés seront ajoutés dans une prochaine phase.'
}
const moduleViews:Record<string,{eyebrow:string;summary:string;facts:[string,string,string][];detailTitle:string;detail:string;action:string}>={
  'Applications':{eyebrow:'REGISTRE DES ACTIFS',summary:'Référentiel des applications PHP autorisées et de leur niveau de suivi.',facts:[['INVENTAIRE','Aucune donnée','À raccorder à l’API'],['CONFORMITÉ PHP','Non évaluée','En attente du premier audit'],['PROPRIÉTAIRES','Non renseignés','Aucun responsable déclaré']],detailTitle:'Registre applicatif',detail:'Les applications enregistrées apparaîtront ici avec leur environnement, leur propriétaire et leur niveau de conformité.',action:'Ajouter une application'},
  'Infrastructure':{eyebrow:'ENVIRONNEMENTS & SERVEURS',summary:'Vue des environnements techniques qui hébergent les applications suivies.',facts:[['SERVEURS','Aucune donnée','Inventaire non connecté'],['ENVIRONNEMENTS','Non renseignés','Aucun environnement déclaré'],['SUIVI','Inactif','Aucune télémétrie reçue']],detailTitle:'Carte de l’infrastructure',detail:'Les serveurs, leurs environnements et leurs applications associées seront présentés dans cette vue après connexion de l’inventaire.',action:'Connecter l’inventaire'},
  'Vulnérabilités':{eyebrow:'REGISTRE DES CONSTATS',summary:'Constats issus des audits, classés par criticité et état de traitement.',facts:[['CRITIQUES','—','Aucun résultat chargé'],['ÉLEVÉES','—','Aucun résultat chargé'],['EN TRAITEMENT','—','Aucun résultat chargé']],detailTitle:'Registre des vulnérabilités',detail:'Aucun constat n’est affiché avant réception des résultats réels d’un audit autorisé.',action:'Actualiser le registre'},
  'Audits PHP':{eyebrow:'CONTRÔLES DU RUNTIME',summary:'État des vérifications de configuration et de version PHP.',facts:[['VERSIONS','Non évaluées','Aucun runtime inventorié'],['CONTRÔLES','En attente','Moteur d’audit à raccorder'],['DERNIER AUDIT','—','Aucune exécution']],detailTitle:'Préparation des contrôles PHP',detail:'Les vérifications seront disponibles après raccordement du moteur et définition des environnements autorisés.',action:'Voir les prérequis'},
  'Audits web':{eyebrow:'PÉRIMÈTRES AUTORISÉS',summary:'Préparation des évaluations web dans un périmètre explicitement autorisé.',facts:[['CIBLES','Aucune','Aucune cible autorisée'],['PÉRIMÈTRES','Non définis','Aucune règle configurée'],['DERNIÈRE CAMPAGNE','—','Aucune exécution']],detailTitle:'Périmètre d’audit',detail:'Aucun contrôle web ne démarre automatiquement. Une cible et une autorisation devront être configurées avant l’activation.',action:'Définir un périmètre'},
  'Remédiation':{eyebrow:'SUIVI DES CORRECTIONS',summary:'Pilotage des actions correctives, responsables et échéances.',facts:[['À TRAITER','—','Aucune action chargée'],['EN COURS','—','Aucun responsable assigné'],['RÉSOLUES','—','Aucune clôture enregistrée']],detailTitle:'Plan de remédiation',detail:'Les actions de correction seront créées à partir de constats confirmés et attribuées aux équipes responsables.',action:'Consulter les actions'},
  'Rapports':{eyebrow:'SYNTHÈSES & EXPORTS',summary:'Rapports de posture et historiques prêts à partager avec les équipes habilitées.',facts:[['RAPPORTS','Aucun','Aucune synthèse disponible'],['DERNIÈRE ÉDITION','—','Aucune donnée source'],['EXPORTS','Inactifs','En attente de l’inventaire']],detailTitle:'Bibliothèque des rapports',detail:'Les rapports seront générés à partir des données validées de la plateforme. Aucun document fictif n’est proposé.',action:'Préparer un rapport'},
  'Utilisateurs & rôles':{eyebrow:'CONTRÔLE DES ACCÈS',summary:'Gestion des comptes, rôles et autorisations de la plateforme.',facts:[['COMPTES','Gérés côté serveur','Création contrôlée'],['RÔLES','Configurés','Attribution par administrateur'],['INSCRIPTIONS PUBLIQUES','Désactivées','Accès sur invitation']],detailTitle:'Gouvernance des identités',detail:'Le premier administrateur est créé par le processus sécurisé de bootstrap. Les comptes ne peuvent pas s’inscrire publiquement.',action:'Voir le guide administrateur'},
  'Paramètres':{eyebrow:'CONFIGURATION GOUVERNÉE',summary:'Préférences d’interface et état des services connectés.',facts:[['API','À connecter','Adresse fournie par déploiement'],['SESSION','HTTP-only','Gérée par le serveur'],['THÈME','Enregistré','Préférence conservée sur cet appareil']],detailTitle:'Paramètres de la plateforme',detail:'Les réglages d’authentification et d’infrastructure sont administrés côté serveur. Les options sensibles ne sont pas modifiables depuis cet aperçu.',action:'Vérifier la connexion'}
}

export default function App(){
  const [active,setActive]=useState('Vue d’ensemble'),[data,setData]=useState(empty),[online,setOnline]=useState(false),[mobile,setMobile]=useState(false)
  const [theme,setTheme]=useState<'dark'|'light'>(()=>localStorage.getItem('php-shield-theme')==='light'?'light':'dark')
  const [collapsed,setCollapsed]=useState(()=>localStorage.getItem('php-shield-sidebar')==='collapsed')
  const [user,setUser]=useState<User|null>(null),[authReady,setAuthReady]=useState(false),[preview,setPreview]=useState(false)
  const [installEvent,setInstallEvent]=useState<InstallPromptEvent|null>(null),[installHelp,setInstallHelp]=useState(false)
  const [helpOpen,setHelpOpen]=useState(false),[notificationsOpen,setNotificationsOpen]=useState(false),[profileOpen,setProfileOpen]=useState(false)
  const [query,setQuery]=useState(''),[searchOpen,setSearchOpen]=useState(false)
  const dashboard=preview?demoDashboard:data
  const auditCoverage=dashboard.applications?Math.round(dashboard.audited_applications/dashboard.applications*100):0
  const remediationRate=(dashboard.resolved+dashboard.open_remediations)?Math.round(dashboard.resolved/(dashboard.resolved+dashboard.open_remediations)*100):0
  const [installed,setInstalled]=useState(()=>window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator&{standalone?:boolean}).standalone===true)
  const searchRef=useRef<HTMLInputElement>(null)
  const apiRoot=`${import.meta.env.BASE_URL}api/v1`

  useEffect(()=>{document.documentElement.dataset.theme=theme;document.querySelector<HTMLMetaElement>('#theme-color')?.setAttribute('content',theme==='light'?'#e9e4d9':'#141617');localStorage.setItem('php-shield-theme',theme)},[theme])
  useEffect(()=>{localStorage.setItem('php-shield-sidebar',collapsed?'collapsed':'expanded')},[collapsed])
  useEffect(()=>{
    fetch(`${apiRoot}/auth/me`,{credentials:'include'}).then(async r=>{if(r.ok){setOnline(true);setUser(await r.json())}else if(r.status===401){setOnline(true)}else throw new Error('API indisponible')}).catch(()=>setOnline(false)).finally(()=>setAuthReady(true))
    fetch(`${apiRoot}/dashboard`,{credentials:'include'}).then(r=>r.ok?r.json():Promise.reject()).then(setData).catch(()=>setData({...empty,notice:'API indisponible. La vue d’aperçu ne contient aucune donnée réelle.'}))
  },[apiRoot])
  useEffect(()=>{const beforeInstall=(event:Event)=>{event.preventDefault();setInstallEvent(event as InstallPromptEvent)};const appInstalled=()=>{setInstalled(true);setInstallEvent(null)};window.addEventListener('beforeinstallprompt',beforeInstall);window.addEventListener('appinstalled',appInstalled);return()=>{window.removeEventListener('beforeinstallprompt',beforeInstall);window.removeEventListener('appinstalled',appInstalled)}},[])
  useEffect(()=>{const shortcut=(event:KeyboardEvent)=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setSearchOpen(true);requestAnimationFrame(()=>searchRef.current?.focus())}if(event.key==='Escape'){setSearchOpen(false);setNotificationsOpen(false);setProfileOpen(false);setHelpOpen(false);setInstallHelp(false);setMobile(false)}};window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut)},[])
  useEffect(()=>{if(!searchOpen)return;const closeOnOutside=(event:PointerEvent)=>{const target=event.target;if(target instanceof Node&&!searchRef.current?.closest('.search')?.contains(target)){setSearchOpen(false)}};document.addEventListener('pointerdown',closeOnOutside);return()=>document.removeEventListener('pointerdown',closeOnOutside)},[searchOpen])

  const installApp=async()=>{if(!installEvent){setInstallHelp(true);return}await installEvent.prompt();const result=await installEvent.userChoice;if(result.outcome==='accepted')setInstalled(true);setInstallEvent(null)}
  const selectPage=(name:string)=>{setActive(name);setSearchOpen(false);setQuery('');setMobile(false);window.scrollTo(0,0)}
  const normalizedQuery=searchKey(query)
  const matches=navItems.filter(item=>searchKey(item.name).includes(normalizedQuery))
  const logout=async()=>{try{if(user)await fetch(`${apiRoot}/auth/logout`,{method:'POST',credentials:'include'})}catch{/* Return to the sign-in screen even when the API is unreachable. */}finally{setUser(null);setPreview(false);setProfileOpen(false);setActive('Vue d’ensemble')}}

  if(!authReady)return <div className="boot-screen"><img src={`${import.meta.env.BASE_URL}assets/drc-government-emblem.png`} alt=""/><span>Vérification de la session sécurisée…</span></div>
  if(!user&&!preview)return <>
    <LoginPage apiRoot={apiRoot} online={online} theme={theme} onToggleTheme={()=>setTheme(theme==='dark'?'light':'dark')} onLogin={setUser} onPreview={()=>setPreview(true)} onInstall={installApp} installed={installed}/>
    {installHelp&&<InstallDialog onClose={()=>setInstallHelp(false)}/>}
  </>

  return <div className={`shell ${collapsed?'collapsed':''}`}>
    <a className="skip-link" href="#workspace-content">Aller au contenu</a>
    {mobile&&<button className="scrim" onClick={()=>setMobile(false)} aria-label="Fermer le menu"/>}
    <aside id="workspace-sidebar" className={`sidebar ${mobile?'show':''}`}>
      <div className="brand"><img src={emblemUrl} alt="Emblème de la RDC"/><div><strong>PHP-SHIELD <span>RDC</span></strong><small>Sécurité applicative</small></div><button className="close" onClick={()=>setMobile(false)} aria-label="Fermer le menu"><X size={18}/></button></div>
      <div className="scope"><span className="dot"/> {preview?'Aperçu public':'Espace de travail'}</div>
      <nav aria-label="Navigation principale">{nav.map(group=><section key={group.title} aria-label={group.title}><h2 className="nav-group-title">{group.title}</h2>{group.links.map(([name,Icon])=><button key={name} title={name} aria-label={name} aria-current={active===name?'page':undefined} className={active===name?'selected':''} onClick={()=>selectPage(name)}><Icon size={17} aria-hidden="true"/><span>{name}</span></button>)}</section>)}</nav>
      <div className="sidebar-bottom"><div className="profile"><div className="avatar">{user?.email?.slice(0,2).toUpperCase()||'AP'}</div><div><b>{user?.email||'Aperçu public'}</b><small>{user?.roles?.[0]||'Lecture seule · données simulées'}</small></div></div><button className="sidebar-logout" onClick={logout} title="Déconnexion" aria-label="Déconnexion"><LogOut size={15}/><span>Déconnexion</span></button><small className="version">VERSION 0.2.0 · APERÇU TECHNIQUE</small></div>
    </aside>
    <main className="workspace"><header className="app-topbar">
      <button className="sidebar-toggle" onClick={()=>{if(window.innerWidth<=700)setMobile(true);else setCollapsed(!collapsed)}} aria-label={window.innerWidth<=700?'Ouvrir le menu':collapsed?'Développer le menu latéral':'Replier le menu latéral'} title={collapsed?'Développer le menu':'Replier le menu'}><Menu size={18}/></button>
      <div className="crumb">ESPACE DE SÉCURITÉ <span>/</span> <b>{active.toUpperCase()}</b></div>
      <div className="head-actions"><div className={`search ${searchOpen?'search-active':''}`}><Search size={16} className="search-desktop-icon"/><button type="button" className="search-trigger" aria-label={searchOpen?'Fermer la recherche':'Ouvrir la recherche'} aria-expanded={searchOpen} onClick={()=>{if(searchOpen){setSearchOpen(false);setQuery('');searchRef.current?.blur()}else{setSearchOpen(true);requestAnimationFrame(()=>searchRef.current?.focus())}}}><Search size={17}/></button><input ref={searchRef} aria-label="Rechercher une section" placeholder="Rechercher une section…" value={query} onFocus={()=>setSearchOpen(true)} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&matches[0])selectPage(matches[0].name);if(e.key==='Escape'){setSearchOpen(false);setQuery('')}}}/><kbd>Ctrl K</kbd>{searchOpen&&<><button type="button" className="search-close" aria-label="Fermer la recherche" onClick={()=>{setSearchOpen(false);setQuery('');searchRef.current?.blur()}}><X size={16}/></button><div className="search-results">{matches.length?matches.map(({name,Icon})=><button key={name} onMouseDown={e=>e.preventDefault()} onClick={()=>selectPage(name)}><Icon size={15}/><span>{name}</span><small>Ouvrir</small></button>):<p>Aucune section correspondante.</p>}</div></>}</div>
        <button className="icon-btn theme-toggle" onClick={()=>setTheme(theme==='dark'?'light':'dark')} aria-label={theme==='dark'?'Activer le mode clair':'Activer le mode sombre'} title={theme==='dark'?'Mode clair':'Mode sombre'}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button>
        <div className="popover-anchor"><button className="icon-btn" aria-label="Ouvrir les notifications" title="Notifications" onClick={()=>{setNotificationsOpen(!notificationsOpen);setProfileOpen(false)}}><Bell size={18}/></button>{notificationsOpen&&<div className="popover notification-popover"><div className="popover-head"><b>Notifications</b><button onClick={()=>setNotificationsOpen(false)} aria-label="Fermer"><X size={15}/></button></div><div className="popover-empty"><Bell size={19}/><b>Aucune alerte récente</b><span>Les alertes apparaîtront ici dès que la surveillance sera activée.</span></div></div>}</div>
        <div className="popover-anchor"><button className="user user-trigger" onClick={()=>{setProfileOpen(!profileOpen);setNotificationsOpen(false)}} aria-expanded={profileOpen}><div className="avatar">{user?.email?.slice(0,2).toUpperCase()||'AP'}</div><span>{user?.email||'Aperçu public'}<small>{user?.roles?.[0]||'Lecture seule'}</small></span><ChevronDown size={14}/></button>{profileOpen&&<div className="popover profile-popover"><div className="profile-identity"><b>{user?.email||'Mode aperçu public'}</b><small>{user?.roles?.join(', ')||'Aucune donnée accessible'}</small></div>{user&&<button className="logout-button" onClick={logout}><LogOut size={15}/> Déconnexion</button>}{!user&&<button className="logout-button" onClick={()=>{setPreview(false);setProfileOpen(false)}}><LockKeyhole size={15}/> Ouvrir la connexion</button>}</div>}</div>
      </div></header>
      <div className="content" id="workspace-content" tabIndex={-1}>
        {active==='Vue d’ensemble'?<>
          <section className="page-hero welcome" aria-labelledby="overview-title">
            <div className="hero-copy">
              <div className="eyebrow"><span/> PILOTAGE DE LA SÉCURITÉ APPLICATIVE</div>
              <h1 id="overview-title">Vue d’ensemble</h1>
              <p>Consultez la couverture des audits, les vulnérabilités et l’avancement des corrections.</p>
              <div className="welcome-actions">
                <span className={`source-chip ${online&&!preview?'is-live':''}`}><i/>{preview?'Données de démonstration':online?'API connectée':'Service indisponible'}</span>
                <button className="install-button" onClick={installApp} disabled={installed}>
                  {installed?<Check size={16}/>:<Download size={16}/>}
                  {installed?'Application installée':'Installer l’app'}
                </button>
              </div>
            </div>
          </section>
          <div className={`notice ${preview?'demo-notice':''}`}><div className="notice-icon"><AlertTriangle size={17}/></div><div><b>{preview?'Jeu de démonstration · données simulées':'Plateforme en construction'}</b><p>{preview?'Indicateurs illustratifs uniquement : aucun actif ni résultat réel n’est représenté.':data.notice}</p></div><button aria-label="Aide sur la plateforme" title="Aide" onClick={()=>setHelpOpen(true)}><CircleHelp size={17}/></button></div>
          <div className="section-title"><div><h2>Vue de la posture</h2><p>Inventaire et activité de sécurité</p></div><span className="section-meta">{preview?'Simulation':'Données disponibles'}</span></div>
          <div className="stats">
            {[
              {title:'Applications', value:dashboard.applications, detail:preview?'Inventaire simulé':'Applications inventoriées'},
              {title:'Serveurs', value:dashboard.servers, detail:preview?'Environnements simulés':'Serveurs inventoriés'},
              {title:'Couverture des audits', value:`${auditCoverage} %`, detail:`${dashboard.audited_applications} / ${dashboard.applications} applications`, progress:auditCoverage},
              {title:'Corrections clôturées', value:`${remediationRate} %`, detail:`${dashboard.resolved} / ${dashboard.resolved+dashboard.open_remediations} actions`, progress:remediationRate},
            ].map(({title,value,detail,progress},index)=>(
              <article className="stat" key={title}>
                <div className="stat-top"><div className={`stat-icon ic${index}`}><IconFor i={index}/></div><h3>{title}</h3></div>
                <strong>{value}</strong>
                <small>{detail}</small>
                {progress!==undefined&&<div className="mini-line" aria-hidden="true"><span style={{width:`${progress}%`}}/></div>}
              </article>
            ))}
          </div>
          <div className="section-title vuln-title"><div><h2>Vulnérabilités ouvertes</h2><p>Constats suivis par niveau de sévérité</p></div><button className="text-link" onClick={()=>selectPage('Vulnérabilités')}>Voir le registre <span>→</span></button></div>
          <div className="severity">{[['Critique',dashboard.vulnerabilities.critical,'red'],['Élevée',dashboard.vulnerabilities.high,'orange'],['Modérée',dashboard.vulnerabilities.moderate,'gold'],['Faible',dashboard.vulnerabilities.low,'blue']].map(([n,v,c])=><div className="sev" key={n}><div className="sev-label"><span className={`sev-dot ${c}`}/>{n}<b>{v}</b></div><div className="bar"><span className={String(c)} style={{width:`${vulnerabilitiesTotal(dashboard)?Math.round(Number(v)/vulnerabilitiesTotal(dashboard)*100):0}%`}}/></div></div>)}</div>
          <div className="lower analytics-grid"><div className="panel chart-panel"><div className="panel-head"><div><h3>Évolution des audits</h3><p>Audits clôturés par mois · période de 6 mois</p></div><span className="chart-unit">AUDITS / MOIS</span></div>{preview?<AuditTrendChart/>:<div className="chart-empty"><Activity size={22}/><b>Historique non disponible</b><span>L’API doit fournir les séries temporelles pour tracer une tendance fiable.</span></div>}<div className="panel-foot"><span><i className={preview?'':'green-bg'}/>{preview?'SÉRIE DE DÉMONSTRATION':'HISTORIQUE API'}</span><span>{preview?'96 audits simulés':`${dashboard.audited_applications} audits réalisés`}</span></div></div><div className="panel chart-panel"><div className="panel-head"><div><h3>Répartition des constats</h3><p>Part de chaque niveau de sévérité</p></div><span className="chart-unit">{vulnerabilitiesTotal(dashboard)} CONSTATS</span></div><SeverityChart data={dashboard.vulnerabilities}/><div className="panel-foot"><span><i className={preview?'':'green-bg'}/>{preview?'JEU DE DONNÉES SIMULÉ':'DONNÉES API'}</span><span>Critique → faible</span></div></div></div>
          <section className="quick-access" aria-labelledby="quick-access-title">
            <div className="section-title"><div><h2 id="quick-access-title">Accès directs</h2><p>Poursuivre depuis la vue d’ensemble</p></div></div>
            <div className="quick-grid">
              {quickLinks.map(({name,description,Icon})=>(
                <button className="quick-card" key={name} onClick={()=>selectPage(name)}>
                  <span className="quick-icon"><Icon size={20} aria-hidden="true"/></span>
                  <span><strong>{name}</strong><small>{description}</small></span>
                  <ArrowUpRight size={17} aria-hidden="true"/>
                </button>
              ))}
            </div>
          </section>
        </>:active==='Rapports'?<ReportsPage data={dashboard} demo={preview}/>:<ModulePage name={active} description={descriptions[active]||'Cette section sera disponible dans une prochaine phase.'} onBack={()=>selectPage('Vue d’ensemble')}/>}
        <footer className="app-footer"><span className="footer-project"><strong>PHP-SHIELD RDC</strong><small>Projet proposé pour évaluation technique</small></span><span className="founder-signature"><small>CONCEPTION, FONDATION &amp; PROPRIÉTÉ DU PROJET</small><b>LOKALA LOMBOTO Jonathan</b></span><span><Shield size={13}/> ENVIRONNEMENT NON PRODUCTION</span></footer>
      </div>
    </main>
    {installHelp&&<InstallDialog onClose={()=>setInstallHelp(false)}/>}
    {helpOpen&&<InfoDialog title="Centre d’aide" onClose={()=>setHelpOpen(false)}><p>PHP-SHIELD RDC est une plateforme proposée pour l’évaluation technique. Les données de sécurité nécessitent une API active et un compte créé par l’administrateur.</p><p>Sur GitHub Pages, seul l’aperçu statique est disponible. Pour créer le premier compte dans l’environnement serveur, exécutez le processus sécurisé de bootstrap administrateur.</p><div className="install-note"><ShieldCheck size={16}/><span>Aucun scan n’est lancé depuis cette page. Les chiffres de l’aperçu sont simulés.</span></div></InfoDialog>}
  </div>
}

function ReportsPage({data,demo}:{data:ReportData;demo:boolean}){
  const [busy,setBusy]=useState<'pdf'|'excel'|null>(null),[message,setMessage]=useState('')
  const findings=data.vulnerabilities.critical+data.vulnerabilities.high+data.vulnerabilities.moderate+data.vulnerabilities.low
  const coverage=data.applications?Math.round(data.audited_applications/data.applications*100):0
  const completion=data.resolved+data.open_remediations?Math.round(data.resolved/(data.resolved+data.open_remediations)*100):0
  const exportFile=async(format:'pdf'|'excel')=>{setBusy(format);setMessage('');try{if(format==='pdf')await downloadPosturePdf(data,demo);else await downloadPostureExcel(data,demo);setMessage(`Le rapport ${format.toUpperCase()} a été généré et téléchargé.`)}catch(error){setMessage(error instanceof Error?error.message:'La génération du rapport a échoué.')}finally{setBusy(null)}}
  return <section className="report-center">
    <div className="page-hero report-heading"><div className="hero-copy"><div className="eyebrow"><span/> GOUVERNANCE · EXPORTS INSTITUTIONNELS</div><h1>Rapports de posture</h1><p>Produisez une synthèse structurée des indicateurs disponibles, prête à partager ou à archiver.</p><span className={`report-source ${demo?'is-demo':''}`}><i/>{demo?'JEU DE DÉMONSTRATION':'SOURCE API'}</span></div></div>
    {demo&&<div className="report-disclaimer"><Shield size={16}/><span><b>Rapport de démonstration</b> — les valeurs ci-dessous sont synthétiques et ne décrivent aucun actif ni résultat d’audit réel.</span></div>}
    <div className="report-kpis">{[['Applications',data.applications],['Serveurs',data.servers],['Couverture audit',`${coverage}%`],['Constats',findings],['Corrections clôturées',`${completion}%`]].map(([label,value])=><article key={String(label)}><small>{label}</small><b>{value}</b></article>)}</div>
    <div className="report-export-grid">
      <button className="report-export-card pdf-export" onClick={()=>void exportFile('pdf')} disabled={busy!==null}>
        <span className="report-export-icon"><FileText size={22}/></span><span className="report-export-copy"><b>Rapport PDF institutionnel</b><small>Emblème RDC en en-tête et filigrane · synthèse exécutive · tableaux de sévérité · méthodologie</small></span><span className="report-export-action">{busy==='pdf'?'Génération…':'Télécharger le PDF'} <Download size={15}/></span>
      </button>
      <button className="report-export-card excel-export" onClick={()=>void exportFile('excel')} disabled={busy!==null}>
        <span className="report-export-icon"><FileSpreadsheet size={22}/></span><span className="report-export-copy"><b>Classeur Excel professionnel</b><small>Onglets Synthèse, Sévérité et Notes · cellules formatées · filtres · indicateurs calculés</small></span><span className="report-export-action">{busy==='excel'?'Génération…':'Télécharger le classeur'} <Download size={15}/></span>
      </button>
    </div>
    {message&&<div className={`report-feedback ${message.includes('échoué')||message.includes('impossible')?'has-error':''}`} role="status">{message}</div>}
    <div className="report-preview"><div className="report-preview-head"><div><span>APERÇU DU CONTENU</span><h2>Vue de synthèse incluse dans les exports</h2></div><span>{new Date().toLocaleDateString('fr-CD',{day:'2-digit',month:'long',year:'numeric'})}</span></div><div className="report-preview-table"><div className="report-preview-row report-preview-labels"><span>INDICATEUR</span><span>VALEUR</span><span>SOURCE</span></div>{[['Applications auditées',`${data.audited_applications} / ${data.applications}`,demo?'Simulation':'API'],['Constats critiques',data.vulnerabilities.critical,demo?'Simulation':'API'],['Constats élevés',data.vulnerabilities.high,demo?'Simulation':'API'],['Remédiations ouvertes',data.open_remediations,demo?'Simulation':'API'],['Environnements PHP à vérifier',data.unsupported_php,demo?'Simulation':'API']].map(([label,value,source])=><div className="report-preview-row" key={String(label)}><b>{label}</b><span>{value}</span><small>{source}</small></div>)}</div></div>
    <p className="report-note"><ShieldCheck size={14}/> Le PDF et le classeur reprennent les valeurs accessibles au moment du clic. Aucune série historique ni donnée absente n’est inventée.</p>
  </section>
}

const projectDocuments = [
  {
    filename: 'PHP-SHIELD-RDC-Presentation-du-projet.pdf',
    title: 'Présentation du projet',
    description: 'Vision, architecture et feuille de route',
    Icon: FileText,
  },
  {
    filename: 'PHP-SHIELD-RDC-Manuel-d-utilisation.pdf',
    title: 'Manuel d’utilisation',
    description: 'Guide illustré de quatre captures d’écran',
    Icon: BookOpen,
  },
]

function LoginDocuments() {
  return (
    <section className="login-documents" aria-labelledby="login-documents-title">
      <div className="login-documents-heading">
        <h2 id="login-documents-title">Documentation du projet</h2>
        <span>2 PDF</span>
      </div>
      <ul className="login-document-list">
        {projectDocuments.map(({ filename, title, description, Icon }) => (
          <li key={filename}>
            <a href={`${import.meta.env.BASE_URL}documents/${filename}`} download={filename}>
              <span className="document-icon" aria-hidden="true"><Icon size={19}/></span>
              <span className="document-copy"><strong>{title}</strong><small>{description}</small></span>
              <span className="document-download" aria-hidden="true"><Download size={17}/></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

function LoginPage({apiRoot,online,theme,onToggleTheme,onLogin,onPreview,onInstall,installed}:{apiRoot:string;online:boolean;theme:'dark'|'light';onToggleTheme:()=>void;onLogin:(user:User)=>void;onPreview:()=>void;onInstall:()=>void;installed:boolean}){
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[showPassword,setShowPassword]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const submit=async(e:FormEvent)=>{e.preventDefault();setError('');const normalizedEmail=email.trim().toLowerCase(),normalizedPassword=password.trim().toUpperCase();if(normalizedEmail==='demo@php-shield.cd'&&normalizedPassword==='RDC-DEMO-2026'){onPreview();return}if(!online){if(normalizedEmail&&normalizedPassword){onPreview();return}setError('Saisissez un identifiant et un mot de passe pour ouvrir l’aperçu public en lecture seule.');return}setBusy(true);try{const response=await fetch(`${apiRoot}/auth/login`,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:normalizedEmail,password})});if(!response.ok){const result=await response.json().catch(()=>({}));throw new Error(response.status===401?'Adresse ou mot de passe incorrect.':result.detail||'Connexion impossible.')}onLogin(await response.json())}catch(err){setError(err instanceof Error?err.message:'Service de connexion indisponible.');}finally{setBusy(false)}}
  return (
    <div className="login-page">
      <section className="login-identity" aria-labelledby="portal-title">
        <div className="login-brand">
          <img src={emblemUrl} alt="Emblème de la RDC"/>
          <div><span>République démocratique du Congo</span><b>PHP-SHIELD <i>RDC</i></b></div>
        </div>
        <div className="identity-content">
          <p className="identity-rule"><span/> Sécurité applicative</p>
          <h1 id="portal-title"><span>Protéger.</span>{' '}<em>Anticiper.</em>{' '}<span>Renforcer.</span></h1>
          <p>Une vue commune des applications PHP, des constats de sécurité et des actions de remédiation.</p>
          <div className="identity-domains" aria-label="Domaines de la plateforme">
            <span><AppWindow size={15}/> Inventaire</span>
            <span><Shield size={15}/> Audits</span>
            <span><FileBarChart size={15}/> Rapports</span>
          </div>
        </div>
        <div className="login-footer"><span>Projet proposé pour évaluation technique</span><span>Conception · LOKALA LOMBOTO Jonathan</span></div>
      </section>

      <section className="login-panel" aria-labelledby="login-title">
        <div className="login-panel-top">
          <span className={`connection ${online?'online':''}`}><i/>{online?'Authentification disponible':'API non connectée'}</span>
          <div className="login-panel-actions">
            <button className="icon-btn theme-toggle" onClick={onToggleTheme} aria-label={theme==='dark'?'Activer le mode clair':'Activer le mode sombre'}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>}</button>
            <button className="install-button login-install" onClick={onInstall} disabled={installed}>
              {installed?<Check size={16}/>:<Download size={16}/>}<span>{installed?'Installée':'Installer la PWA'}</span>
            </button>
          </div>
        </div>

        <div className="login-stack">
          <div className="login-card">
            <div className="login-kicker"><LockKeyhole size={15}/> Espace réservé</div>
            <h2 id="login-title">Connexion</h2>
            <p className="login-intro">Accédez à votre espace de supervision.</p>
            <form onSubmit={submit} noValidate>
              <label htmlFor="login-email">Adresse professionnelle</label>
              <div className="login-input">
                <Users size={17} aria-hidden="true"/>
                <input id="login-email" type="email" autoComplete="username" required value={email} onChange={event=>setEmail(event.target.value)} placeholder="nom@institution.cd"/>
              </div>
              <div className="password-label">
                <label htmlFor="login-password">Mot de passe</label>
                <button type="button" className="forgot-link" onClick={()=>setError('Pour réinitialiser un accès, contactez votre administrateur. Aucun lien de réinitialisation n’est configuré.')}>Accès oublié ?</button>
              </div>
              <div className="login-input">
                <LockKeyhole size={17} aria-hidden="true"/>
                <input id="login-password" type={showPassword?'text':'password'} autoComplete="current-password" required value={password} onChange={event=>setPassword(event.target.value)} placeholder="Votre mot de passe"/>
                <button type="button" className="reveal-password" aria-label={showPassword?'Masquer le mot de passe':'Afficher le mot de passe'} onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button>
              </div>
              {error&&<div className="login-error" role="alert"><AlertTriangle size={17}/><span>{error}</span></div>}
              <button className="login-submit" type="submit" disabled={busy}>
                {busy?'Vérification sécurisée…':'Ouvrir ma session'}<ArrowRight size={18} aria-hidden="true"/>
              </button>
            </form>
          </div>

          <section className="demo-credentials" aria-labelledby="demo-title">
            <div className="demo-heading"><span className="quick-icon"><Gauge size={19}/></span><div><h2 id="demo-title">Découvrir la plateforme</h2><p>Lecture seule · Données simulées</p></div></div>
            <button className="preview-link" onClick={onPreview}>Ouvrir l’aperçu public <ArrowUpRight size={17}/></button>
            <details className="demo-details">
              <summary>Identifiants de démonstration</summary>
              <div><span>Identifiant</span><code>demo@php-shield.cd</code></div>
              <div><span>Mot de passe</span><code>RDC-DEMO-2026</code></div>
            </details>
          </section>

          <LoginDocuments/>
        </div>

        <div className="login-bottom">
          <div><ShieldCheck size={15}/><span>Accès institutionnel réservé au personnel autorisé</span></div>
          <strong className="login-credit">Conception · LOKALA LOMBOTO Jonathan</strong>
        </div>
      </section>
    </div>
  )
}

function AuditTrendChart(){
  const points=demoTrend.map((point,index)=>({x:48+index*108,y:166-(point.audits/30)*126,...point}))
  const line=points.map((point,index)=>`${index?'L':'M'} ${point.x} ${point.y}`).join(' ')
  const area=`${line} L ${points.at(-1)?.x} 174 L ${points[0].x} 174 Z`
  return <div className="trend-chart"><svg viewBox="0 0 640 218" role="img" aria-label="Graphique de démonstration des audits mensuels, de 8 à 25 sur six mois">
    <defs><linearGradient id="auditFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#c4a245" stopOpacity=".34"/><stop offset="1" stopColor="#c4a245" stopOpacity="0"/></linearGradient></defs>
    {[40,82,124,166].map((y,index)=><g key={y}><line x1="44" x2="604" y1={y} y2={y} className="chart-gridline"/><text x="31" y={y+3} textAnchor="end" className="chart-axis">{30-index*10}</text></g>)}
    <path d={area} fill="url(#auditFill)"/><path d={line} fill="none" className="chart-trendline"/>
    {points.map(point=><g key={point.month}><circle cx={point.x} cy={point.y} r="4" className="chart-point"><title>{point.month}: {point.audits} audits (simulation)</title></circle><text x={point.x} y="195" textAnchor="middle" className="chart-axis">{point.month}</text></g>)}
  </svg><div className="chart-summary"><span>+{demoTrend[5].audits-demoTrend[0].audits} audits entre juin et novembre</span><b>+{Math.round((demoTrend[5].audits/demoTrend[0].audits-1)*100)} %</b></div></div>
}

function SeverityChart({data}:{data:Dashboard['vulnerabilities']}){
  const parts=[['Critique',data.critical,'#c84753'],['Élevée',data.high,'#d88745'],['Modérée',data.moderate,'#c4a644'],['Faible',data.low,'#648eac']] as const
  const total=parts.reduce((sum,part)=>sum+part[1],0),circumference=2*Math.PI* sixtyEight
  let offset=0
  return <div className="severity-chart">{total?<><div className="donut-wrap"><svg viewBox="0 0 180 180" role="img" aria-label={`Répartition de ${total} constats par sévérité`}><circle cx="90" cy="90" r={sixtyEight} className="donut-track"/>{parts.map(([label,value,color])=>{const length=value/total*circumference,currentOffset=offset;offset+=length;return value?<circle key={label} cx="90" cy="90" r={sixtyEight} fill="none" stroke={color} strokeWidth="17" strokeDasharray={`${length} ${circumference-length}`} strokeDashoffset={-currentOffset} className="donut-segment"><title>{label}: {value} ({Math.round(value/total*100)} %)</title></circle>:null})}</svg><div className="donut-center"><b>{total}</b><span>CONSTATS</span></div></div><div className="donut-legend">{parts.map(([label,value,color])=><div key={label}><i style={{background:color}}/><span>{label}</span><b>{value}</b><small>{Math.round(value/total*100)}%</small></div>)}</div></>:<div className="chart-empty"><ShieldCheck size={22}/><b>Aucun constat disponible</b><span>La répartition apparaîtra lorsque l’API fournira des constats.</span></div>}</div>
}
const sixtyEight=68

function ModulePage({name,description,onBack}:{name:string;description:string;onBack:()=>void}){
  const view=moduleViews[name]
  const ModuleIcon=navItems.find(item=>item.name===name)?.Icon??Shield
  return <section className={`module-view module-view-${name.toLocaleLowerCase('fr').replaceAll(/[^a-z0-9]+/g,'-')}`}>
    <div className="page-hero module-heading"><div className="hero-copy"><div className="eyebrow"><span/> {view?.eyebrow||'MODULE DE LA PLATEFORME'}</div><h1>{name}</h1><p>{view?.summary||description}</p><span className="source-chip"><i/> Raccordement en attente</span></div></div>
    <div className="module-facts">{(view?.facts||[]).map(([label,value,note],index)=><article className="module-fact" key={label}><small>{label}</small><b>{value}</b><span>{note}</span><i className={`module-accent accent-${index}`}/></article>)}</div>
    <div className="module-detail"><div className="module-detail-head"><div className="module-mark"><ModuleIcon size={22}/></div><div><span>ESPACE DE TRAVAIL</span><h2>{view?.detailTitle||name}</h2></div><span className="module-status"><i/> EN ATTENTE DE DONNÉES</span></div><div className="module-empty"><div className="module-empty-icon"><HardDrive size={23}/></div><h3>{view?.detailTitle||name}</h3><p>{view?.detail||description}</p><small className="module-guidance">{view?.action||'Consultez le tableau de bord'}</small></div></div>
    <div className="module-bottom"><span>PHP-SHIELD RDC <i>·</i> {view?.eyebrow||'MODULE'}</span><button className="text-link" onClick={onBack}>← Vue d’ensemble</button></div>
  </section>
}

function InstallDialog({onClose}:{onClose:()=>void}){
  return <InfoDialog title="PHP-SHIELD, à portée de main." onClose={onClose} installation><p>Ajoutez l’espace de sécurité à l’écran d’accueil pour l’ouvrir dans sa propre fenêtre, comme une application.</p><ol><li><b>Ouvrez le menu de votre navigateur</b><span>Sur iPhone ou iPad, touchez plutôt le bouton Partager dans Safari.</span></li><li><b>Choisissez « Installer » ou « Ajouter à l’écran d’accueil »</b><span>Le libellé varie selon le navigateur et l’appareil.</span></li><li><b>Confirmez l’ajout</b><span>L’icône PHP-SHIELD RDC apparaîtra sur votre écran d’accueil.</span></li></ol><div className="install-note"><ShieldCheck size={16}/><span>L’interface déjà visitée peut s’ouvrir hors connexion. Les inventaires et audits nécessitent une connexion au service.</span></div></InfoDialog>
}

function InfoDialog({title,children,onClose,installation=false}:{title:string;children:ReactNode;onClose:()=>void;installation?:boolean}){
  const dialogRef=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=dialogRef.current
    dialog?.showModal()
    return ()=>dialog?.close()
  },[])
  return (
    <dialog ref={dialogRef} className="install-dialog" aria-label={title}
      onCancel={event=>{event.preventDefault();onClose()}}
      onClick={event=>{if(event.target===event.currentTarget)onClose()}}>
      <div className="install-content">
        <button className="install-close" onClick={onClose} aria-label="Fermer"><X size={18}/></button>
        <div className="install-emblem"><img src={emblemUrl} alt="Emblème de la RDC"/></div>
        <div className="install-eyebrow">{installation?<Smartphone size={14}/>:<CircleHelp size={14}/>} {installation?'APPLICATION WEB INSTALLABLE':'PHP-SHIELD RDC · INFORMATION'}</div>
        <h2>{title}</h2>
        {children}
        <button className="install-done" onClick={onClose}>Compris</button>
      </div>
    </dialog>
  )
}

function IconFor({i}:{i:number}){const icons=[AppWindow,HardDrive,ShieldCheck,Activity],I=icons[i];return <I size={17}/>}
