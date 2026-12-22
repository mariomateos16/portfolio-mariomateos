import { useCallback, useEffect, useRef, useState } from 'react'
import '../styles/splash.css'
import { markIntroSeen } from '../lib/intro'
import BrandLogo from './BrandLogo'

const DURATION = 3200 // ms, debe coincidir con --splash-duration en splash.css
const HANDOFF = 2650 // ms: momento en que empieza el fundido y entra el hero

interface SplashIntroProps {
  /** Se llama cuando la intro empieza a desvanecerse: el hero arranca su entrada. */
  onDone: () => void
}

export default function SplashIntro({ onDone }: SplashIntroProps) {
  const [show, setShow] = useState(true)
  const doneRef = useRef(false)

  const handOff = useCallback(() => {
    if (doneRef.current) return
    doneRef.current = true
    onDone()
  }, [onDone])

  const finish = useCallback(() => {
    markIntroSeen()
    handOff()
    setShow(false)
  }, [handOff])

  useEffect(() => {
    if (!show) return
    document.body.style.overflow = 'hidden'
    const handOffTimer = setTimeout(handOff, HANDOFF)
    const endTimer = setTimeout(finish, DURATION)
    const skip = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') finish()
    }
    document.addEventListener('keydown', skip)
    return () => {
      clearTimeout(handOffTimer)
      clearTimeout(endTimer)
      document.removeEventListener('keydown', skip)
      document.body.style.overflow = ''
    }
  }, [show, handOff, finish])

  if (!show) return null

  return (
    <div className="splash" onClick={finish} aria-hidden="true">
      <div className="splash__glow" />
      <div className="splash__logo">
        <BrandLogo className="splash__logo-svg" />
        <span className="splash__shine" />
      </div>
    </div>
  )
}
