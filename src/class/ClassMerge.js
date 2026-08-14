// Fusion locale + distante des élèves d'une classe.
// La source locale fait foi ; les fiches distantes manquantes sont ajoutées.

export function mergeStudents(local = [], remote) {
  const remoteMap = remote instanceof Map ? remote : new Map()
  const byId = new Map(local.map((s) => [s.id, s]))
  for (const [id, s] of remoteMap) {
    if (s && !byId.has(id)) byId.set(id, s)
  }
  return [...byId.values()].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
}
