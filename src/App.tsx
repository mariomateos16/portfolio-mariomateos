import { Suspense, lazy, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { installAudio } from './audio/sfx'
import AppErrorBoundary, { QuietBoundary } from './components/game/AppErrorBoundary'
import RequireSession from './components/game/RequireSession'
import { onStorageIssue } from './game/storage'
import { useUi } from './game/ui'
import { useReducedMotion } from './hooks/useReducedMotion'
import {
  AboutMission,
  BootScreen,
  CompletedScreen,
  ContactMission,
  MapScreen,
  NotFoundScreen,
  PrologueScreen,
  ProjectDetailMission,
  ProjectsMission,
  QuickMode,
  SettingsScreen,
  SkillsMission,
  SlotsScreen,
} from './screens/screens'

// Los avisos usan GSAP: en chunk aparte para que el chunk inicial no cargue la librería.
const ToastHost = lazy(() => import('./components/game/ToastHost'))

// Una pantalla = un chunk (React.lazy, precargable: screens/screens.ts).

const inGame = (node: ReactNode) => <RequireSession>{node}</RequireSession>

/** Sube al inicio en cada cambio de pantalla. */
function ScrollReset() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** Refleja "Reducir movimiento" (sistema o ajuste) en <html> para el CSS. */
function MotionFlag() {
  const reduced = useReducedMotion()
  useEffect(() => {
    document.documentElement.toggleAttribute('data-reduce-motion', reduced)
  }, [reduced])
  return null
}

/** Red de seguridad por pantalla: se reinicia al cambiar de ruta. */
function ScreenBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  return <AppErrorBoundary resetKey={pathname}>{children}</AppErrorBoundary>
}

/** Aviso sobre el guardado (datos ilegibles, o sin poder guardar): uno por visita. */
function StorageNotice() {
  useEffect(
    () =>
      onStorageIssue((issue) =>
        useUi.getState().pushToast(
          issue === 'corrupt'
            ? { title: 'Partida guardada ilegible', text: 'No se pudo leer y se empieza de cero. Se ha guardado una copia por si hace falta recuperarla.', icon: 'save', tone: 'info' }
            : { title: 'No se puede guardar', text: 'Este navegador no deja guardar (modo privado o almacenamiento lleno): la partida dura mientras no cierres la pestaña.', icon: 'save', tone: 'info' },
        ),
      ),
    [],
  )
  return null
}

function ScreenLoader() {
  return (
    <div className="screen-loader" role="status">
      <span className="sr-only">Cargando…</span>
    </div>
  )
}

function App() {
  useEffect(() => installAudio(), [])

  return (
    <BrowserRouter>
      <ScrollReset />
      <MotionFlag />
      <ScreenBoundary>
        <Suspense fallback={<ScreenLoader />}>
          <Routes>
            <Route path="/" element={<BootScreen />} />
            <Route path="/cargar" element={<SlotsScreen />} />
            <Route path="/ajustes" element={<SettingsScreen />} />
            <Route path="/prologo" element={inGame(<PrologueScreen />)} />
            <Route path="/mapa" element={inGame(<MapScreen />)} />
            <Route path="/mision/sobre-mi" element={inGame(<AboutMission />)} />
            <Route path="/mision/habilidades" element={inGame(<SkillsMission />)} />
            <Route path="/mision/proyectos" element={inGame(<ProjectsMission />)} />
            <Route path="/mision/proyectos/:slug" element={inGame(<ProjectDetailMission />)} />
            <Route path="/mision/contacto" element={inGame(<ContactMission />)} />
            <Route path="/completado" element={inGame(<CompletedScreen />)} />
            <Route path="/rapido" element={<QuickMode />} />
            <Route path="*" element={<NotFoundScreen />} />
          </Routes>
        </Suspense>
      </ScreenBoundary>
      <StorageNotice />
      {/* Los avisos son un extra: si su chunk no llega, no deben tumbar la pantalla */}
      <QuietBoundary>
        <Suspense fallback={null}>
          <ToastHost />
        </Suspense>
      </QuietBoundary>
    </BrowserRouter>
  )
}

export default App
