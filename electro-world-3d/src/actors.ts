/**
 * Local, articulated hero and guide. +Z is forward, pivot at the engineer's
 * soles / VOLT's centre. Caller owns both root transforms and the world clock.
 * Pass elapsed seconds, stride strength (0..1) and a win celebration flag.
 */
import { Color, Group, MathUtils, Mesh, MeshStandardMaterial, Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export interface Actors {
  hero: Group
  volt: Group
  update(time: number, walk: number, celebrate: boolean): void
  style(variant: number, color: string): void
}
export async function loadActors(): Promise<Actors> {
  const { scene } = await new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'actors.glb')
  const bone = (key: string): Object3D => {
    const node = scene.getObjectByName(key)
    if (!node) throw new Error('Missing joint ' + key)
    return node
  }
  const hero = bone('Hero') as Group,
    volt = bone('Volt') as Group
  const hips = bone('Hips'),
    chest = bone('Chest'),
    helmet = bone('Helmet')
  const hull = bone('Hull'),
    dome = bone('Dome'),
    eyes = bone('Eyes')
  const crest = bone('Crest'),
    fin = bone('Fin')
  const limbs = ['_R', '_L'].map((suffix, i) => ({
    side: i === 0 ? 1 : -1,
    leg: bone('Thigh' + suffix),
    knee: bone('Shin' + suffix),
    foot: bone('Ankle' + suffix),
    arm: bone('Arm' + suffix),
    elbow: bone('Elbow' + suffix),
    wing: bone('Wing' + suffix),
    jet: bone('Jet' + suffix),
  }))
  const materials = new Map<string, MeshStandardMaterial>()
  scene.traverse((node) => {
    if (!(node instanceof Mesh)) return
    const m = node.material as MeshStandardMaterial
    materials.set(m.name, m)
    node.castShadow = m.name === 'ceramic' || m.name === 'aurora'
    node.receiveShadow = m.name === 'ceramic'
  })
  // Keep some cool fill on the darkest streets, even outside a streetlamp.
  const pearl = materials.get('ceramic')!
  pearl.emissive.set(0x344e68).multiplyScalar(0.12)
  const lens = materials.get('shield')!
  lens.envMapIntensity = 0.48
  lens.emissive.set(0x010914)
  const pulse = materials.get('pulse')!
  pulse.color.set(0x38edff)
  pulse.emissive.set(0x19dfff)
  const stripe = materials.get('ion')!,
    paint = materials.get('aurora')!
  const ice = new Color(0xe6fcff)
  function style(variant: number, color: string) {
    const alternate = variant === 1
    crest.visible = !alternate
    fin.visible = alternate
    stripe.color.set(color).lerp(ice, 0.18)
    stripe.emissive.set(color)
    stripe.emissiveIntensity = 1.45
    paint.color.set(color).multiplyScalar(0.56)
    paint.emissive.set(color).multiplyScalar(0.095)
    // Both variants share the same limb lengths to preserve foot contact.
    chest.scale.x = alternate ? 0.926 : 1
    hips.scale.x = alternate ? 0.972 : 1
  }
  let last = NaN,
    stride = 0,
    speed = 0,
    joy = 0
  function update(t: number, walk: number, celebrate: boolean) {
    const dt = Number.isFinite(last) ? MathUtils.clamp(t - last, 0, 0.12) : 1 / 60
    last = t
    speed = MathUtils.damp(speed, MathUtils.clamp(walk, 0, 1), 16, dt)
    joy = MathUtils.damp(joy, celebrate ? 1 : 0, 7, dt)
    stride += dt * (7.6 + speed * 4.3)
    const swing = Math.sin(stride),
      lift = Math.cos(stride)
    const gait = speed * (1 - joy),
      air = Math.sin(t * 2.55)
    const hop = Math.max(0, Math.sin(t * 6)) * joy
    hips.position.y =
      0.904 + (0.002 * air - 0.002) * (1 - gait) - (0.009 + 0.073 * swing * swing) * gait + 0.126 * hop
    hips.rotation.y = -0.067 * swing * gait
    hips.rotation.z = 0.019 * lift * gait
    chest.rotation.x = 0.021 + 0.145 * gait + 0.011 * air
    chest.rotation.y = 0.268 * swing * gait - 0.08 * hop
    chest.rotation.z = -0.037 * lift * gait
    helmet.rotation.x = -0.03 - 0.107 * gait + 0.018 * Math.sin(stride * 2) * gait - 0.16 * hop
    helmet.rotation.y = -0.126 * swing * gait + Math.sin(t * 0.92) * 0.102 * (1 - gait)
    helmet.rotation.z = 0.022 * Math.sin(t * 1.8)
    hull.position.y = -0.172 + 0.032 * Math.sin(t * 2.8) + 0.066 * hop
    hull.rotation.x = 0.025 * air + 0.16 * speed
    hull.rotation.z = 0.047 * Math.sin(t * 1.73) + 0.17 * joy * Math.sin(t * 8)
    dome.rotation.y = 0.23 * Math.sin(t * 1.32)
    dome.rotation.z = -0.077 * Math.sin(t * 1.73) - 0.085 * joy
    dome.rotation.x = 0.085 * Math.sin(t * 2) - 0.12 * hop
    // A short blink plus an occasional double blink.
    const blink = t % 7.75
    const gap = Math.min(Math.abs(blink - 1.2), Math.abs(blink - 5.23), Math.abs(blink - 5.55))
    eyes.scale.y = 0.064 + 0.936 * MathUtils.smoothstep(gap, 0, 0.102)
    pulse.emissiveIntensity = 1.43 + 0.17 * air + 0.74 * joy
    for (const { side, leg, knee, foot, arm, elbow, wing, jet } of limbs) {
      const turn = side * swing,
        step = Math.max(0, side * lift)
      // Two-link sagittal inverse kinematics. Keep the stance sole flat
      // and move the free boot over the ground along a smooth arc.
      const a = 0.375,
        b = 0.346
      const reach = turn * 0.302 * gait + 0.035 * hop
      const drop =
        hips.position.y -
        0.026 -
        0.161 -
        0.126 * step * step * gait -
        0.14 * hop +
        side * 0.097 * Math.sin(hips.rotation.z)
      const bend = Math.acos(
        MathUtils.clamp((drop * drop + reach * reach - a * a - b * b) / (2 * a * b), -1, 1)
      )
      leg.rotation.x = Math.atan2(-reach, drop) - Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend))
      leg.rotation.z = 0.023 * side
      knee.rotation.x = bend
      foot.rotation.x = -leg.rotation.x - bend + 0.13 * step * gait + 0.086 * hop
      foot.rotation.z = -leg.rotation.z - hips.rotation.z
      arm.rotation.x = 0.091 + 0.55 * turn * gait - 0.28 * joy
      arm.rotation.z = side * (0.128 + 0.021 * air + 0.077 * gait + (2.11 + 0.13 * air) * joy)
      elbow.rotation.x = -0.245 - gait * (0.39 - 0.18 * turn) - 0.59 * joy
      wing.rotation.z =
        side * (0.95 + 0.088 * Math.sin(t * 3.1) + joy * (1.08 + 0.29 * Math.sin(10 * t)))
      wing.rotation.x = -0.21 + 0.31 * speed + 0.09 * side * Math.sin(t * 2.2)
      jet.rotation.x = 0.2 + 0.09 * side * Math.sin(t * 2.2) + 0.18 * speed
      jet.rotation.z = side * (0.064 + 0.025 * air)
    }
  }
  style(0, '#34dfff')
  update(0, 0, false)
  return { hero, volt, update, style }
}
