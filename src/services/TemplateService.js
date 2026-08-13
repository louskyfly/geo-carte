import { createMapDoc } from '../models/mapModel.js'
import { createLayer } from '../models/layerModel.js'

export const TEMPLATES = [
  { id: 'france', label: 'France', icon: '\u{1F1EB}\u{1F1F7}', view: { center: [2.4, 46.8], zoom: 5.9 } },
  { id: 'france-metro', label: 'France métropolitaine', icon: '\u{1F5FC}', view: { center: [2.4, 46.8], zoom: 6.4 } },
  { id: 'europe', label: 'Europe', icon: '\u{1F1EA}\u{1F1FA}', view: { center: [13, 52], zoom: 3.8 } },
  { id: 'ue', label: 'Union européenne', icon: '\u2B50', view: { center: [13, 51], zoom: 3.6 } },
  { id: 'mediterranee', label: 'Méditerranée', icon: '\u{1F30A}', view: { center: [14, 37], zoom: 4.2 } },
  { id: 'monde', label: 'Monde', icon: '\u{1F30D}', view: { center: [0, 20], zoom: 1.8 } },
]

export function createFromTemplate(tpl, name) {
  const doc = createMapDoc({
    name: name || tpl.label,
    view: { ...tpl.view, rotation: 0 },
    basemap: { id: 'political' },
    layers: [createLayer({ name: 'Figurés' })],
  })
  return doc
}
