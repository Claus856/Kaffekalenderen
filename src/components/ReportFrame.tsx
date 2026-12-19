import { useCallback, useEffect, useRef, useState } from 'react'
import { REPORT_SANDBOX } from '../lib/reports'

/**
 * Viser en evaluering (HTML fra databasen) i en iframe med sandbox uden scripts. Teksten får sin egen typografi
 * og kan hverken ændre appen eller nå dens login. Rammen vokser til tekstens højde, så der kun scrolles på siden.
 */
export function ReportFrame({ html, title }: { html: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [height, setHeight] = useState(640)

  const measure = useCallback(() => {
    // body, ikke documentElement: sidstnævnte er aldrig mindre end rammen selv, så højden kunne ikke skrumpe igen
    const body = ref.current?.contentDocument?.body
    if (!body) return
    const h = Math.ceil(body.getBoundingClientRect().height)
    if (h > 0) setHeight((old) => (Math.abs(old - h) > 1 ? h : old))
  }, [])

  // Højden ændrer sig, når bredden gør (drejer telefonen, åbner en smal rude)
  useEffect(() => {
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  return (
    <iframe
      ref={ref}
      title={title}
      srcDoc={html}
      sandbox={REPORT_SANDBOX}
      scrolling="no"
      style={{ height }}
      className="block w-full border-0"
      onLoad={() => {
        measure()
        // skrifttyper og billeder kan komme bagefter og ændre højden
        void ref.current?.contentDocument?.fonts?.ready.then(measure)
        window.setTimeout(measure, 400)
      }}
    />
  )
}
