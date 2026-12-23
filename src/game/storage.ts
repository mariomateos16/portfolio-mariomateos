import type { PersistStorage, StorageValue } from 'zustand/middleware'

/*
 * Almacenamiento a prueba de fallos: localStorage puede no existir, estar bloqueado
 * (modo privado, cookies desactivadas), lleno o contener JSON corrupto. En cualquiera de esos
 * casos la app sigue funcionando con una copia en memoria.
 */
const memory = new Map<string, string>()

/**
 * Problema con el guardado que conviene contar al jugador (una vez):
 * - 'corrupt': lo guardado no se podía leer; se empieza limpio y se deja una copia en `<clave>-ilegible`;
 * - 'unavailable': no se puede escribir (modo privado, cookies bloqueadas o cuota llena).
 */
export type StorageIssue = 'corrupt' | 'unavailable'
let pendingIssue: StorageIssue | null = null
let reported = false
let issueListener: ((issue: StorageIssue) => void) | null = null

function report(issue: StorageIssue) {
  if (reported) return
  reported = true
  if (issueListener) issueListener(issue)
  else pendingIssue = issue
}

/** Escucha el problema de guardado (si ya pasó, se avisa en el acto). Devuelve la baja. */
export function onStorageIssue(listener: (issue: StorageIssue) => void) {
  issueListener = listener
  if (pendingIssue) {
    listener(pendingIssue)
    pendingIssue = null
  }
  return () => {
    if (issueListener === listener) issueListener = null
  }
}

/** ¿Se puede escribir? (Safari privado antiguo y cuotas llenas lanzan al escribir, no al leer.) */
function probeWritable() {
  try {
    window.localStorage.setItem('mm-prueba', '1')
    window.localStorage.removeItem('mm-prueba')
  } catch {
    report('unavailable')
  }
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return memory.get(key) ?? null
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    memory.set(key, value)
    report('unavailable')
  }
}

/** Copia de lo que no se pudo leer, por si hay que recuperarlo a mano. */
function keepUnreadable(key: string, raw: string) {
  try {
    window.localStorage.setItem(`${key}-ilegible`, raw)
  } catch {
    // sin sitio: no se puede guardar la copia
  }
}

function remove(key: string) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // sin almacenamiento: nada que borrar
  }
  memory.delete(key)
}

export function createSafeStorage<S>(): PersistStorage<S> {
  return {
    getItem: (name) => {
      probeWritable()
      const raw = read(name)
      if (!raw) return null
      try {
        const parsed: unknown = JSON.parse(raw)
        if (parsed && typeof parsed === 'object' && 'state' in parsed) return parsed as StorageValue<S>
      } catch {
        // JSON corrupto: se empieza limpio (abajo)
      }
      // Ilegible o con otra forma: se empieza limpio, con copia y aviso (nunca pantalla en blanco)
      keepUnreadable(name, raw)
      report('corrupt')
      return null
    },
    setItem: (name, value) => write(name, JSON.stringify(value)),
    removeItem: (name) => remove(name),
  }
}
