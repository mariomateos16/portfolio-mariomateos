import type { PersistStorage, StorageValue } from 'zustand/middleware'

/*
 * Almacenamiento a prueba de fallos: localStorage puede no existir, estar bloqueado
 * (modo privado, cookies desactivadas), lleno o contener JSON corrupto. En cualquiera de esos
 * casos la app sigue funcionando con una copia en memoria.
 */
const memory = new Map<string, string>()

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
      const raw = read(name)
      if (!raw) return null
      try {
        const parsed: unknown = JSON.parse(raw)
        if (parsed && typeof parsed === 'object' && 'state' in parsed) return parsed as StorageValue<S>
      } catch {
        // JSON corrupto: se ignora y se empieza limpio
      }
      return null
    },
    setItem: (name, value) => write(name, JSON.stringify(value)),
    removeItem: (name) => remove(name),
  }
}
