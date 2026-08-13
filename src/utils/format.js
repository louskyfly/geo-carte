export function formatRelative(ts) {
  if (!ts) return ''
  const diff = Date.now() - ts
  const sec = Math.floor(diff / 1000)
  if (sec < 5) return "Enregistré à l'instant"
  if (sec < 60) return `Enregistré il y a ${sec} s`
  const min = Math.floor(sec / 60)
  if (min < 60) return `Enregistré il y a ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `Enregistré il y a ${h} h`
  const d = Math.floor(h / 24)
  return `Enregistré il y a ${d} j`
}

export function formatDate(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} à ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formatKm(meters) {
  if (!Number.isFinite(meters)) return ''
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} km`
}
