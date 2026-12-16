import { ref } from 'vue'

// Instalar la tienda como app: en Android/Chrome el navegador avisa cuando se puede (beforeinstallprompt);
// en iPhone no hay aviso y se explica el paso a mano desde Safari.
let evento = null
export const puedeInstalar = ref(false)
export const yaInstalada = ref(false)
export const esIOS = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent) && !/crios|fxios/i.test(navigator.userAgent)

const enModoApp = () => typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true)
yaInstalada.value = enModoApp()

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); evento = e; puedeInstalar.value = true })
  window.addEventListener('appinstalled', () => { evento = null; puedeInstalar.value = false; yaInstalada.value = true })
}

export async function instalar() {
  if (!evento) return false
  evento.prompt()
  const r = await evento.userChoice.catch(() => null)
  evento = null; puedeInstalar.value = false
  return r?.outcome === 'accepted'
}
