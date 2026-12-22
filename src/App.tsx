import { Suspense, lazy, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { installAudio } from './audio/sfx'
import RequireSession from './components/game/RequireSession'
import { useReducedMotion } from './hooks/useReducedMotion'

// Los avisos usan GSAP: en chunk aparte para que el chunk inicial no cargue la librería.
const ToastHost = lazy(() => import('./components/game/ToastHost'))

// Una pantalla = un chunk (React.lazy).
const BootScreen = lazy(() => import('./screens/BootScreen'))
const SlotsScreen = lazy(() => import('./screens/SlotsScreen'))
const SettingsScreen = lazy(() => import('./screens/SettingsScreen'))
const PrologueScreen = lazy(() => import('./screens/PrologueScreen'))
const MapScreen = lazy(() => import('./screens/MapScreen'))
const AboutMission = lazy(() => import('./screens/missions/AboutMission'))
const SkillsMission = lazy(() => import('./screens/missions/SkillsMission'))
const ProjectsMission = lazy(() => import('./screens/missions/ProjectsMission'))
const ProjectDetailMission = lazy(() => import('./screens/missions/ProjectDetailMission'))
const ContactMission = lazy(() => import('./screens/missions/ContactMission'))
const CompletedScreen = lazy(() => import('./screens/CompletedScreen'))
const QuickMode = lazy(() => import('./screens/QuickMode'))
const NotFoundScreen = lazy(() => import('./screens/NotFoundScreen'))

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
      <Suspense fallback={null}>
        <ToastHost />
      </Suspense>
    </BrowserRouter>
  )
}

export default App
