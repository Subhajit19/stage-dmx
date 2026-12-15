// Stable fixture IDs for the preview. DMX addresses and personalities are intentionally unset.
export const initialFixtures = [
  ...Array.from({ length: 4 }, (_, i) => ({ id: `W${i + 1}`, name: `Floor Wash ${String(i + 1).padStart(2, '0')}`, type: 'wash', zone: i < 2 ? 'STAGE LEFT' : 'STAGE RIGHT', intensity: [54, 42, 42, 54][i], color: ['#324dbe', '#7663b8', '#7663b8', '#324dbe'][i], white: 0, amber: 0 })),
  { id: 'F1', name: 'Vocal Focus', type: 'focus', zone: 'FRONT OF HOUSE', target: 'VOCAL', intensity: 56, color: '#ffe4bb' },
  { id: 'F2', name: 'Center Focus', type: 'focus', zone: 'FRONT OF HOUSE', target: 'CENTER', intensity: 28, color: '#ffe4bb' }
]

// Two washes per side. The front focuses sit beyond the stage lip.
export const WASH_ORIGINS = [[-5.1, 0.28, -2.5], [-5.1, 0.28, 1.1], [5.1, 0.28, 1.1], [5.1, 0.28, -2.5]]
export const WASH_TARGETS = [[-2.7, 2.0, 0], [-1.5, 2.0, 2], [1.5, 2.0, 2], [2.7, 2.0, 0]]
export const FOCUS_ORIGINS = [[-3.2, 5.3, 5.2], [3.2, 5.3, 5.2]]
export const FOCUS_TARGETS = [[-1.35, 1.55, 1.55], [0.45, 1.3, 1.95]]

export function look(name) {
  return initialFixtures.map((f, i) => {
    if (f.type === 'focus') return { ...f, intensity: name === 'Blue hour' ? (i === 4 ? 30 : 12) : name === 'Amber / indigo' ? (i === 4 ? 65 : 36) : (i === 4 ? 20 : 48) }
    if (name === 'Blue hour') return { ...f, intensity: i % 3 === 0 ? 70 : 52, color: i % 2 ? '#344bc4' : '#225bd6', white: 0, amber: 0 }
    if (name === 'Amber / indigo') return { ...f, intensity: 58, color: i % 2 ? '#252d8f' : '#c45e25', white: 0, amber: i % 2 ? 0 : 24 }
    return { ...f, intensity: i % 2 ? 35 : 62, color: i % 2 ? '#6a308f' : '#af3163', white: 0, amber: 0 }
  })
}
