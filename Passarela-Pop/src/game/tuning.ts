import { CONFIG, DEFAULT_CONFIG } from './config'

type Mode = 'LIVE' | 'NEXT_ACTION' | 'NEXT_RUN'
type Boundary = 'jump' | 'dash' | 'run'
type Control = { id: string; type: 'number'; category: string; label: string; description: string; unit: string; default: number; min: number; max: number; step: number; applyMode: Mode; integrity: 'COSMETIC' | 'GAMEPLAY' }
type Binding = { control: Control; boundary?: Boundary; read(): number; write(value: number): void }

const bindings: Binding[] = []
function number<S extends keyof typeof CONFIG>(section: S, key: keyof typeof CONFIG[S] & string, label: string, min: number, max: number, step: number, unit: string, boundary?: Boundary): void {
  const values = CONFIG[section] as Record<string, number>
  const defaults = DEFAULT_CONFIG[section] as Record<string, number>
  bindings.push({ control: Object.freeze({ id: `${section}.${key}`, type: 'number', category: section === 'player' ? 'Movimento' : section === 'camera' ? 'Câmera' : 'Rodada', label, description: boundary === 'jump' ? 'Aplica no próximo salto.' : boundary === 'dash' ? 'Aplica na próxima arrancada.' : boundary === 'run' ? 'Aplica na próxima rodada.' : 'Atualiza imediatamente.', unit, default: defaults[key], min, max, step, applyMode: boundary === 'run' ? 'NEXT_RUN' : boundary ? 'NEXT_ACTION' : 'LIVE', integrity: section === 'camera' ? 'COSMETIC' : 'GAMEPLAY' }), boundary, read: () => values[key], write: value => { values[key] = value } })
}
number('player', 'walkSpeed', 'Velocidade ao caminhar', 1, 14, 0.5, 'm/s')
number('player', 'sprintSpeed', 'Velocidade de corrida', 1, 20, 0.5, 'm/s')
number('player', 'acceleration', 'Aceleração', 12, 120, 1, '')
number('player', 'airControl', 'Controle no ar', 0, 1, 0.05, '')
number('player', 'jumpSpeed', 'Força do salto', 4, 16, 0.5, 'm/s', 'jump')
number('player', 'dashSpeed', 'Velocidade da arrancada', 8, 30, 1, 'm/s', 'dash')
number('player', 'dashTime', 'Duração da arrancada', 0.08, 0.4, 0.02, 's', 'dash')
number('camera', 'fov', 'Campo de visão', 40, 100, 1, '°')
number('camera', 'distance', 'Distância da câmera', 3, 12, 0.1, 'm')
number('camera', 'follow', 'Acompanhamento da câmera', 2, 20, 1, '')
number('run', 'seconds', 'Tempo da rodada', 30, 300, 10, 's', 'run')
number('run', 'lives', 'Vidas iniciais', 1, 10, 1, '', 'run')

let runwaySpeed = 1.45
let orbitSpeed = 0.12
const cosmeticControls: Control[] = [
  { id: 'runway.speed', type: 'number', category: 'Passarela', label: 'Ritmo do desfile', description: 'Velocidade do avatar na próxima rodada.', unit: 'm/s', default: 1.45, min: 0.7, max: 2.6, step: 0.05, applyMode: 'NEXT_RUN', integrity: 'COSMETIC' },
  { id: 'camera.orbit', type: 'number', category: 'Câmera', label: 'Giro de apresentação', description: 'Velocidade do movimento suave da câmera.', unit: 'rad/s', default: 0.12, min: 0, max: 0.45, step: 0.01, applyMode: 'LIVE', integrity: 'COSMETIC' },
]
const fashionBindings = cosmeticControls.map((control): Binding => ({ control: Object.freeze(control), read: () => control.id === 'runway.speed' ? runwaySpeed : orbitSpeed, write: value => { if (control.id === 'runway.speed') runwaySpeed = value; else orbitSpeed = value } }))
bindings.push(...fashionBindings)
const byId = new Map(bindings.map(binding => [binding.control.id, binding]))
let requested = Object.fromEntries(bindings.map(({ control }) => [control.id, control.default])) as Record<string, number>
const valid = (values: Record<string, number>) => values['player.walkSpeed'] <= values['player.sprintSpeed']
let unranked = false
const gameplayModified = () => bindings.some(binding => binding.control.integrity === 'GAMEPLAY' && binding.read() !== binding.control.default)

export const tuning = {
  get unranked(): boolean { return unranked },
  controls: Object.freeze(bindings.map(binding => binding.control)),
  read() { return { requested: { ...requested }, active: Object.fromEntries(bindings.map(binding => [binding.control.id, binding.read()])) } },
  apply(patch: unknown): void {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw new Error('Ajuste inválido')
    const entries = Object.entries(patch)
    if (entries.length > bindings.length) throw new Error('Ajuste inválido')
    for (const [id, value] of entries) {
      const control = byId.get(id)?.control
      if (!control || typeof value !== 'number' || !Number.isFinite(value) || value < control.min || value > control.max) throw new Error('Valor inválido')
      const steps = (value - control.min) / control.step
      if (value !== control.default && Math.abs(steps - Math.round(steps)) > 1e-7) throw new Error('Incremento inválido')
    }
    const candidate = { ...requested, ...patch } as Record<string, number>
    const nextActive = this.read().active
    for (const [id, value] of entries) if (byId.get(id)!.control.applyMode === 'LIVE') nextActive[id] = value
    if (!valid(candidate) || !valid(nextActive)) throw new Error('Velocidade ao caminhar não pode superar a corrida')
    requested = candidate
    for (const [id, value] of entries) {
      const binding = byId.get(id)!
      if (binding.control.applyMode === 'LIVE') binding.write(value)
    }
    unranked ||= gameplayModified()
  },
  activate(boundary: Boundary): void {
    for (const binding of bindings) if (binding.boundary === boundary) binding.write(requested[binding.control.id])
    unranked = boundary === 'run' ? gameplayModified() : unranked || gameplayModified()
  },
  get runwaySpeed(): number { return runwaySpeed },
  get orbitSpeed(): number { return orbitSpeed },
}
