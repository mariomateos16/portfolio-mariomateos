/**
 * Datos DERIVADOS de src/data: no añaden información nueva, solo la reorganizan o la cuentan.
 */
import { certificates } from './certificates'
import { experiences } from './experience'
import type { DefaultCertificate, Language } from './types'

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const PERIOD_RE = /^([a-záéíóú]+) (\d{4}) - (?:([a-záéíóú]+) (\d{4})|actualidad)$/i

interface MonthStamp {
  year: number
  month: number // 0-11
}

export interface ParsedPeriod {
  start: MonthStamp
  /** null = "Actualidad" */
  end: MonthStamp | null
}

/** Interpreta "Marzo 2023 - Junio 2023" o "Mayo 2024 - Actualidad". */
export function parsePeriod(text: string): ParsedPeriod | null {
  const match = PERIOD_RE.exec(text.trim())
  if (!match) return null
  const month = (name: string) => MONTHS.indexOf(name.toLowerCase())
  const start = { year: Number(match[2]), month: month(match[1]) }
  const end = match[3] ? { year: Number(match[4]), month: month(match[3]) } : null
  if (start.month < 0 || (end && end.month < 0)) return null
  return { start, end }
}

// ---------- Trayectoria (lista fechada) ----------

export interface TimelineItem {
  kind: 'experience' | 'education'
  /** Texto de la columna de fecha (tal cual en los datos). */
  date: string
  title: string
  subtitle?: string
  lines: string[]
  /** Para ordenar: año*12+mes de inicio; sin fecha = al final. */
  sortKey: number
}

const certificatePeriod = (certificate: DefaultCertificate) =>
  certificate.lines.find((line) => parsePeriod(line) !== null)

export const timeline: TimelineItem[] = [
  ...experiences.map((experience): TimelineItem => {
    const period = parsePeriod(experience.period)
    return {
      kind: 'experience',
      date: experience.period,
      title: experience.job,
      subtitle: experience.company,
      lines: experience.description,
      sortKey: period ? period.start.year * 12 + period.start.month : -1,
    }
  }),
  ...certificates
    .filter((certificate): certificate is DefaultCertificate => certificate.kind === 'default')
    .map((certificate): TimelineItem => {
      const periodText = certificatePeriod(certificate)
      const period = periodText ? parsePeriod(periodText) : null
      return {
        kind: 'education',
        // TODO: las certificaciones sin fecha en los datos muestran "Certificado".
        date: periodText ?? 'Certificado',
        title: certificate.title,
        lines: certificate.lines.filter((line) => line !== periodText),
        sortKey: period ? period.start.year * 12 + period.start.month : -1,
      }
    }),
].sort((a, b) => b.sortKey - a.sortKey)

export const languages: Language[] = certificates.flatMap((certificate) =>
  certificate.kind === 'languages' ? certificate.languages : [],
)
