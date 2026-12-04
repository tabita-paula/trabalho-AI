import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Quality } from '../engine/save'
import type { Renderer } from '../engine/renderer'
import { itemById, type FashionTheme, type OutfitSelection, type WardrobeItem } from './fashionData'
import { tuning } from './tuning'

const MODEL_HEIGHT = 1.82

/** A self-contained fashion stage. The avatar mesh stays pinned to this gameplay root. */
export class FashionScene {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  readonly avatarRoot = new THREE.Group()
  private readonly renderer: Renderer
  private runwayAccent!: THREE.MeshStandardMaterial
  private spotlight!: THREE.SpotLight
  private readonly modelRoot = new THREE.Group()
  private readonly outfitRoot = new THREE.Group()
  private mixer?: THREE.AnimationMixer
  private actions = new Map<'idle' | 'walk', THREE.AnimationAction>()
  private currentAction?: THREE.AnimationAction
  private readonly lookAt = new THREE.Vector3(0, 0.96, -0.8)
  private time = 0
  private dragging = false
  private pointerX = 0
  private runway?: { from: THREE.Vector3; to: THREE.Vector3; elapsed: number; duration: number; finish: () => void }
  private loaded = false
  private reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(renderer: Renderer, canvas: HTMLCanvasElement) {
    this.renderer = renderer
    this.createStage()
    this.scene.add(this.avatarRoot)
    this.avatarRoot.position.set(0.55, 0, -2.5)
    this.avatarRoot.add(this.modelRoot, this.outfitRoot)
    this.camera.position.set(2.9, 2.75, 7.4)
    this.camera.lookAt(this.lookAt)
    this.camera.updateProjectionMatrix()
    this.setupDrag(canvas)
  }

  async loadAvatar(url: string, onProgress: (ratio: number) => void = () => undefined): Promise<void> {
    const loader = new GLTFLoader()
    const gltf = await new Promise<Awaited<ReturnType<typeof loader.loadAsync>>>((resolve, reject) => {
      loader.load(url, resolve, event => {
        if (event.lengthComputable && event.total > 0) onProgress(Math.min(1, event.loaded / event.total))
      }, reject)
    })
    const box = new THREE.Box3().setFromObject(gltf.scene)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    if (!Number.isFinite(size.y) || size.y <= 0) throw new Error('O modelo do avatar não possui altura válida.')
    const scale = MODEL_HEIGHT / size.y
    this.modelRoot.scale.setScalar(scale)
    this.modelRoot.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale)
    this.modelRoot.add(gltf.scene)
    gltf.scene.traverse(object => {
      if (object instanceof THREE.Mesh) {
        object.castShadow = true
        object.receiveShadow = true
      }
    })
    this.mixer = new THREE.AnimationMixer(gltf.scene)
    for (const clip of gltf.animations) {
      const name = clip.name.toLowerCase()
      const mode = name.includes('walk') || name.includes('run') ? 'walk' : name.includes('idle') || name.includes('standing') ? 'idle' : undefined
      if (mode && !this.actions.has(mode)) this.actions.set(mode, this.mixer.clipAction(makeInPlaceClip(clip)))
    }
    if (!this.actions.has('idle') && gltf.animations[0]) this.actions.set('idle', this.mixer.clipAction(makeInPlaceClip(gltf.animations[0])))
    if (!this.actions.has('walk') && gltf.animations[1]) this.actions.set('walk', this.mixer.clipAction(makeInPlaceClip(gltf.animations[1])))
    this.play('idle', 0.12)
    this.loaded = true
    onProgress(1)
  }

  get isLoaded(): boolean { return this.loaded }

  setTheme(theme: FashionTheme): void {
    this.runwayAccent.color.set(theme.color)
    this.runwayAccent.emissive.set(theme.color)
    this.spotlight.color.set(theme.color)
    this.scene.background = new THREE.Color('#eee6f2').lerp(new THREE.Color(theme.color), 0.12)
  }

  setOutfit(selection: OutfitSelection): void {
    disposeGroup(this.outfitRoot)
    const look = itemById(selection.look)
    const shoes = itemById(selection.sapatos)
    const accessory = itemById(selection.acessorio)
    const hair = itemById(selection.cabelo)
    this.addGarment(look)
    this.addShoes(shoes)
    this.addAccessory(accessory)
    this.addHair(hair)
  }

  startRunway(finish: () => void): void {
    if (!this.loaded || this.runway) return
    tuning.activate('run')
    const from = new THREE.Vector3(0.55, 0, -2.5)
    const to = new THREE.Vector3(0.55, 0, 1.1)
    this.avatarRoot.position.copy(from)
    this.avatarRoot.rotation.y = 0
    const duration = Math.max(2.8, from.distanceTo(to) / Math.max(0.7, tuning.runwaySpeed))
    this.runway = { from, to, elapsed: 0, duration, finish }
    this.play('walk', 0.25)
  }

  returnToSalon(): void {
    this.runway = undefined
    this.avatarRoot.position.set(0.55, 0, -2.5)
    this.avatarRoot.rotation.y = 0
    this.play('idle', 0.25)
  }

  render(dt: number): void {
    const safeDt = Math.min(0.05, Math.max(0, dt))
    this.time += safeDt
    this.mixer?.update(safeDt)
    if (this.runway) {
      const run = this.runway
      run.elapsed += safeDt
      const p = THREE.MathUtils.clamp(run.elapsed / run.duration, 0, 1)
      const eased = p * p * (3 - 2 * p)
      this.avatarRoot.position.lerpVectors(run.from, run.to, eased)
      // Camera follows the logical root; the animated mesh never moves independently.
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, 2.3 + this.avatarRoot.position.x, 2.4, safeDt)
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, 7.2 - p * 0.3, 2.4, safeDt)
      this.lookAt.set(this.avatarRoot.position.x * 0.28, 0.98, this.avatarRoot.position.z + 0.15)
      if (p >= 1) {
        this.runway = undefined
        this.play('idle', 0.22)
        run.finish()
      }
    } else {
      const sway = this.reducedMotion ? 0 : Math.sin(this.time * tuning.orbitSpeed) * 0.06
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, 2.9 + sway, 1.7, safeDt)
      this.lookAt.set(0, 0.96, -0.8)
      this.avatarRoot.position.y = this.reducedMotion ? 0 : Math.sin(this.time * 1.35) * 0.018
    }
    this.camera.lookAt(this.lookAt)
    this.renderer?.render(this.scene, this.camera)
  }

  setQuality(quality: Quality): void { this.renderer?.applyQuality(quality) }

  dispose(): void {
    this.mixer?.stopAllAction()
    this.renderer?.gl.dispose()
  }

  private play(name: 'idle' | 'walk', fade: number): void {
    const next = this.actions.get(name)
    if (!next || this.currentAction === next) return
    next.reset().setEffectiveTimeScale(name === 'walk' ? 1 : 1).setEffectiveWeight(1).play()
    this.currentAction?.crossFadeTo(next, fade, true)
    this.currentAction = next
  }

  private createStage(): void {
    this.scene.background = new THREE.Color('#eee6f2')
    this.scene.fog = new THREE.Fog('#eee6f2', 18, 42)
    this.scene.add(new THREE.HemisphereLight('#fff8f4', '#766070', 1.7))
    const key = new THREE.DirectionalLight('#fff2df', 2.35)
    key.position.set(-3.5, 7, 4)
    this.scene.add(key)
    const fill = new THREE.DirectionalLight('#c0a3ff', 0.75)
    fill.position.set(4, 4, -4)
    this.scene.add(fill)
    this.spotlight = new THREE.SpotLight('#ff6b8c', 4.5, 22, Math.PI / 5, 0.58, 1.6)
    this.spotlight.position.set(0, 6.5, 0.8)
    this.spotlight.target.position.set(0, 0, -0.6)
    this.scene.add(this.spotlight, this.spotlight.target)

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#d9cedc', roughness: 0.93 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.22
    ground.position.z = -2
    ground.receiveShadow = true
    this.scene.add(ground)

    const stageBase = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.24, 9.2), new THREE.MeshStandardMaterial({ color: '#f7f1f3', roughness: 0.76 }))
    stageBase.position.set(0, -0.1, -0.7)
    stageBase.receiveShadow = true
    stageBase.castShadow = true
    this.scene.add(stageBase)
    this.runwayAccent = new THREE.MeshStandardMaterial({ color: '#ff6b8c', emissive: '#ff6b8c', emissiveIntensity: 0.055, roughness: 0.7, metalness: 0.02 })
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.025, 7.8), this.runwayAccent)
    carpet.position.set(0, 0.035, -0.65)
    carpet.receiveShadow = true
    this.scene.add(carpet)
    const carpetEdgeMat = new THREE.MeshStandardMaterial({ color: '#f5d9ad', roughness: 0.82 })
    for (const x of [-1.33, 1.33]) {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 7.82), carpetEdgeMat)
      trim.position.set(x, 0.04, -0.65)
      this.scene.add(trim)
    }

    const archMat = new THREE.MeshStandardMaterial({ color: '#f4d3bd', roughness: 0.62, metalness: 0.05 })
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.12, 12, 64, Math.PI), archMat)
    arch.position.set(0, 2.62, -4.3)
    arch.rotation.z = Math.PI
    this.scene.add(arch)
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 2.65, 16), new THREE.MeshStandardMaterial({ color: '#d8c5df', roughness: 0.65 }))
      pillar.position.set(side * 2.17, 1.18, -4.3)
      this.scene.add(pillar)
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffdc93', emissive: '#ffcf70', emissiveIntensity: 0.35, roughness: 0.45 }))
      orb.position.set(side * 2.17, 2.62, -4.3)
      this.scene.add(orb)
    }

    const seatMat = new THREE.MeshStandardMaterial({ color: '#a98ab5', roughness: 0.85 })
    const headMat = new THREE.MeshStandardMaterial({ color: '#cfb8ca', roughness: 0.9 })
    for (let row = 0; row < 2; row += 1) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 6; i += 1) {
          const x = side * (3.4 + row * 1.2)
          const z = -4.2 + i * 1.1
          const seat = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.35, 0.54), seatMat)
          seat.position.set(x, 0.18, z)
          this.scene.add(seat)
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), headMat)
          head.position.set(x, 0.72, z - 0.06)
          this.scene.add(head)
        }
      }
    }
    for (let i = 0; i < 9; i += 1) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), new THREE.MeshStandardMaterial({ color: '#fff3de', emissive: '#f8d7a7', emissiveIntensity: 0.4, roughness: 0.55 }))
      dot.position.set((i - 4) * 0.34, 2.9 + Math.sin(i * 0.7) * 0.11, -4.15)
      this.scene.add(dot)
    }
  }

  private addGarment(item: WardrobeItem): void {
    const material = fabric(item.color, item.accent)
    const trim = new THREE.MeshStandardMaterial({ color: item.accent, roughness: 0.58, metalness: 0.04 })
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.235, 0.31, 5, 14), material)
    torso.position.set(0, 1.08, 0)
    torso.scale.set(1.05, 0.86, 0.72)
    torso.castShadow = true
    this.outfitRoot.add(torso)
    if (item.silhouette === 'gown' || item.silhouette === 'mini' || item.silhouette === 'resort') {
      const tall = item.silhouette === 'gown' ? 0.91 : item.silhouette === 'mini' ? 0.48 : 0.61
      const flare = item.silhouette === 'gown' ? 0.49 : item.silhouette === 'mini' ? 0.39 : 0.43
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, flare, tall, 24, 1, false), material)
      skirt.position.set(0, 0.73, 0)
      skirt.castShadow = true
      skirt.receiveShadow = true
      this.outfitRoot.add(skirt)
      const hem = new THREE.Mesh(new THREE.TorusGeometry(flare * 0.92, 0.035, 8, 24), trim)
      hem.rotation.x = Math.PI / 2
      hem.position.y = 0.73 - tall / 2
      this.outfitRoot.add(hem)
    } else {
      const legMat = material
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.135, item.silhouette === 'suit' ? 0.82 : 0.71, 14), legMat)
        leg.position.set(side * 0.13, item.silhouette === 'suit' ? 0.49 : 0.54, 0)
        leg.castShadow = true
        this.outfitRoot.add(leg)
      }
      if (item.silhouette === 'suit' || item.silhouette === 'jumpsuit') {
        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.3, 0.015), trim)
        seam.position.set(0, 1.13, 0.174)
        this.outfitRoot.add(seam)
      }
    }
    for (const side of [-1, 1]) {
      const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.28, 4, 10), material)
      sleeve.position.set(side * 0.33, 1.1, 0)
      sleeve.rotation.z = side * -0.13
      this.outfitRoot.add(sleeve)
    }
  }

  private addShoes(item: WardrobeItem): void {
    const mat = new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.55, metalness: item.shape === 'boots' ? 0.12 : 0.02 })
    for (const side of [-1, 1]) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(item.shape === 'boots' ? 0.19 : 0.22, item.shape === 'boots' ? 0.25 : 0.12, 0.35), mat)
      shoe.position.set(side * 0.115, 0.08, 0.055)
      shoe.castShadow = true
      this.outfitRoot.add(shoe)
      if (item.shape === 'heels') {
        const heel = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.06), mat)
        heel.position.set(side * 0.115, 0.025, -0.08)
        this.outfitRoot.add(heel)
      }
    }
  }

  private addAccessory(item: WardrobeItem): void {
    const mat = new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.48, metalness: item.shape === 'crown' || item.shape === 'earrings' ? 0.26 : 0.05 })
    const accent = new THREE.MeshStandardMaterial({ color: item.accent, roughness: 0.5, metalness: 0.12 })
    const shape = item.shape
    if (shape === 'crown') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 24), mat)
      band.rotation.x = Math.PI / 2
      band.position.y = 1.72
      this.outfitRoot.add(band)
      for (let i = 0; i < 5; i += 1) {
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), accent)
        gem.position.set((i - 2) * 0.085, 1.79 + (i % 2) * 0.055, 0.02)
        this.outfitRoot.add(gem)
      }
    } else if (shape === 'bag') {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.28, 0.16), mat)
      bag.position.set(0.35, 0.78, 0.03)
      bag.rotation.z = -0.12
      this.outfitRoot.add(bag)
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 6, 24, Math.PI), accent)
      strap.rotation.z = Math.PI / 2
      strap.position.set(0.29, 0.91, 0.02)
      this.outfitRoot.add(strap)
    } else if (shape === 'glasses') {
      for (const side of [-1, 1]) {
        const lens = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 6, 20), mat)
        lens.position.set(side * 0.105, 1.57, 0.22)
        this.outfitRoot.add(lens)
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.025), accent)
      bridge.position.set(0, 1.57, 0.22)
      this.outfitRoot.add(bridge)
    } else if (shape === 'necklace' || shape === 'scarf') {
      const chain = new THREE.Mesh(new THREE.TorusGeometry(shape === 'scarf' ? 0.27 : 0.2, shape === 'scarf' ? 0.045 : 0.018, 8, 28, Math.PI), mat)
      chain.rotation.x = Math.PI / 2
      chain.position.set(0, 1.22, 0.06)
      this.outfitRoot.add(chain)
      const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), accent)
      pendant.position.set(0, 1.04, 0.23)
      this.outfitRoot.add(pendant)
    } else if (shape === 'earrings') {
      for (const side of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 18), mat)
        ring.position.set(side * 0.24, 1.37, 0.04)
        this.outfitRoot.add(ring)
      }
    }
  }

  private addHair(item: WardrobeItem): void {
    const material = new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.86 })
    const accent = new THREE.MeshStandardMaterial({ color: item.accent, roughness: 0.7 })
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.245, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), material)
    cap.position.set(0, 1.62, -0.005)
    cap.scale.set(1.08, 0.88, 1.05)
    this.outfitRoot.add(cap)
    if (item.shape === 'bun') {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), material)
      bun.position.set(0, 1.67, -0.19)
      this.outfitRoot.add(bun)
    } else if (item.shape === 'curls' || item.shape === 'braid') {
      for (let i = 0; i < 7; i += 1) {
        const curl = new THREE.Mesh(new THREE.SphereGeometry(item.shape === 'curls' ? 0.11 : 0.075, 10, 8), i % 3 === 0 ? accent : material)
        const x = ((i % 3) - 1) * 0.17
        const y = 1.51 + Math.floor(i / 3) * 0.1
        curl.position.set(x, y, -0.09 - (i % 2) * 0.07)
        this.outfitRoot.add(curl)
      }
    }
  }

  private setupDrag(canvas: HTMLCanvasElement): void {
    canvas.addEventListener('pointerdown', event => {
      if (this.runway) return
      this.dragging = true
      this.pointerX = event.clientX
      canvas.setPointerCapture?.(event.pointerId)
    })
    canvas.addEventListener('pointermove', event => {
      if (!this.dragging || this.runway) return
      const delta = event.clientX - this.pointerX
      this.pointerX = event.clientX
      this.avatarRoot.rotation.y += delta * 0.008
    })
    const release = () => { this.dragging = false }
    canvas.addEventListener('pointerup', release)
    canvas.addEventListener('pointercancel', release)
    canvas.addEventListener('lostpointercapture', release)
  }
}

function fabric(color: string, accent: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.67, metalness: 0.02, emissive: new THREE.Color(accent).multiplyScalar(0.018) })
}

function disposeGroup(group: THREE.Group): void {
  for (const child of [...group.children]) {
    group.remove(child)
    child.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return
      object.geometry.dispose()
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of materials) material.dispose()
    })
  }
}

function makeInPlaceClip(source: THREE.AnimationClip): THREE.AnimationClip {
  const clip = source.clone()
  clip.tracks = clip.tracks.filter(track => {
    const lower = track.name.toLowerCase()
    const target = lower.split('.')[0]
    const translation = lower.endsWith('.position')
    return !(translation && (target.includes('root') || target.includes('hip') || target.includes('pelvis')))
  })
  return clip
}
