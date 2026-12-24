/**
 * Original procedural environment for Electro World. Each static or moving
 * part uses one of seven geometry batches. Towers have a constant geometry
 * cost regardless of height; curtain walls and their LOD live on the GPU.
 */
import * as T from 'three'

const PI = Math.PI,
  TAU = 2 * PI
const names = [
  ['مختبر الطاقة', 'ARC LAB'],
  ['شارع النور', 'NOVA WAY'],
  ['بوابة الطاقة', 'PULSE GATE'],
  ['جسر الموصلات', 'ION BRIDGE'],
  ['نفق التوالي', 'SERIES TUNNEL'],
  ['حي التوازي', 'PARALLEL DISTRICT'],
  ['مصنع الروبوتات', 'ROBOT WORKS'],
  ['مركز المقاومة', 'OHM LAB'],
  ['مركز الفحص', 'GRID SERVICE'],
  ['محطة القطار', 'MAGLEV'],
  ['مستشفى المدينة', 'MEDICAL CENTER'],
  ['محطة الطاقة', 'CENTRAL CORE'],
]
const accents = [
  0x54ecff, 0xffbb66, 0xbe91ff, 0x51ffe5, 0x66adff, 0xff9fba, 0xffa55a, 0x92fece, 0xffdc73, 0x08caff,
  0x6dfff1, 0x539cff,
]
const cyan = 0x38e8ff,
  amber = 0xffad46,
  white = 0xd3faff,
  steel = 0x425369,
  silver = 0x94b4c9,
  onyx = 0x16253b,
  glass = 0x172943,
  dark = 0x0a1526

function seedGenerator(seed: number) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function noiseMap() {
  const rng = seedGenerator(7168)
  const bytes = Uint8Array.from({ length: 256 * 256 }, () => Math.floor(rng() * 256))
  const map = new T.DataTexture(bytes, 256, 256, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
type Clock = { value: number }

function makeSky(scene: T.Scene, clock: Clock, noise: T.Texture, progress: Clock) {
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 32, 16),
    new T.ShaderMaterial({
      uniforms: { clock, noiseMap: { value: noise }, progress },
      side: T.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
      varying vec3 sky;
      void main(){
        sky=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }
    `,
      fragmentShader: `
      uniform sampler2D noiseMap;
      varying vec3 sky;
      uniform float clock,progress;
      float randomDot(vec2 p){return fract(sin(dot(p,vec2(382.37,92.81)))*42321.97);}
      void main(){
        vec3 ray=normalize(sky);
        vec2 uv=ray.xz/(max(ray.y,.0)+.17);
        float y=max(0.,ray.y);
        float horizon=pow(1.-y,4.);
        vec3 base=mix(vec3(.008,.013,.058),vec3(.036,.228,.395),horizon);
        base+=vec3(.137,.034,.205)*horizon*(.5+.5*ray.x);
        vec2 a=uv*.032+vec2(clock*.0008,0.);
        float cloud=texture2D(noiseMap,a).r*.48+texture2D(noiseMap,a*2.31).r*.25+
          texture2D(noiseMap,a*5.87).r*.16+texture2D(noiseMap,a*11.29).r*.11;
        float d=distance(ray,normalize(vec3(-.48,.48,-1.)));
        float veil=smoothstep(.27,.74,cloud);
        float wave=.5+.5*sin(uv.x*3.1+uv.y*1.7+clock*.12);
        base+=vec3(.017,.19,.16)*wave*progress*pow(1.-abs(y-.5),6.);
        base+=vec3(.18,.52,.86)*pow(.028/(.025+d),1.45);
        base+=vec3(.65,1.,1.2)*(1.-smoothstep(.056,.058,d));
        vec2 p=uv*62.;
        float k=randomDot(floor(p));
        base+=vec3(.8,.82,1.)*step(.985,k)*(1.-smoothstep(.015,.1,length(fract(p)-.5)))*
          (.5+.5*sin(clock*.9+k*1522.))*smoothstep(.15,.45,y);
        base=mix(base,vec3(.014,.027,.08)+vec3(.022,.063,.111)*horizon,veil*.67);
        base+=vec3(.012,.094,.12)*exp(-abs(cloud-.46)*23.)*horizon;
        gl_FragColor=vec4(base,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  scene.add(sky)
}

/** Wet roadway with tiled shoulders, dashed lane markings and reflections
 * approximated by mirror rays intersecting simplified emitter planes. */
function road(scene: T.Scene, clock: Clock, noise: T.Texture, levels: Float32Array, scan: Clock) {
  const surface = new T.MeshStandardMaterial({
    color: 0x385378,
    metalness: 0.52,
    roughness: 0.48,
    envMapIntensity: 0.33,
  })
  surface.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      cityClock: clock,
      cityRand: { value: noise },
      cityLevels: { value: levels },
      cityAccent: { value: accents.map((c) => new T.Color(c)) },
      scan,
    })
    shader.vertexShader =
      'varying vec3 vStreet;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vStreet=(modelMatrix*vec4(transformed,1.)).xyz;
    `
      )
    shader.fragmentShader =
      `
      varying vec3 vStreet;
      uniform float cityClock,cityLevels[12],scan;
      uniform vec3 cityAccent[12];
      uniform sampler2D cityRand;
      float strip(float d,float w){float s=max(.012,fwidth(d)*.6);return 1.-smoothstep(w-s,w+s,abs(d));}
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 st=vStreet.xz;
      vec2 sector=mod(st+vec2(0.,15.),30.)-15.;
      int slot=int(clamp(floor(st.x/30.+2.),.0,3.)+4.*clamp(floor(1.5-st.y/30.),.0,2.));
      float power=cityLevels[slot];
      float d=min(15.-abs(sector.x),15.-abs(sector.y));
      float asphalt=1.-smoothstep(2.68,2.75,d);
      float grain=texture2D(cityRand,st*.28).r;
      float puddle=texture2D(cityRand,st*.0019).r*.7+texture2D(cityRand,st*vec2(.005,.063)).r*.3;
      vec2 seam=abs(mod(st,vec2(1.5))-.75)-.75;
      float grout=strip(max(seam.x,seam.y),.014);
      float track=strip(abs(sector.x)-2.37,.025)*step(-1.,sector.y)*step(sector.y,10.8);
      float runner=strip(abs(sector.x)-2.52,.06)*step(0.,sector.y)*step(sector.y,10.8);
      float dist=length(sector*vec2(1.,.76));
      float ring=strip(dist-1.66,.026)+strip(dist-1.91,.012);
      float dash=step(1.45,mod(abs(sector.x)>abs(sector.y)?st.y:st.x,3.));
      float marking=strip(d,.062)*dash+strip(d-2.42,.04);
      float contact=smoothstep(.68,1.24,length(sector))*mix(1.,.36,smoothstep(4.15,6.6,abs(sector.x))*
        (1.-smoothstep(9.,10.8,abs(sector.x)))*(1.-smoothstep(8.,10.3,abs(sector.y))));
      diffuseColor.rgb*=mix(.75-.64*grout,.25,asphalt)*(.65+.15*grain+.4*puddle)*contact;
      diffuseColor.rgb+=vec3(.36,.39,.38)*marking*.53;
      float wet=smoothstep(.38,.78,puddle);
      float sheen=exp(-abs(abs(sector.x)-3.9+puddle-.5)*3.)*exp(-abs(mod(sector.y+3.,6.)-3.)*.57);
      float panel=exp(-abs(sector.x+.62*grain-.31)*1.8)*exp(-abs(sector.y)*.63);
      vec3 glow=vec3(.05,.58,.94)*(sheen*(.12+.66*power)*(wet+.13)+.5*panel*(.26+power));
      vec3 mirror=reflect(normalize(vStreet-cameraPosition),vec3(0.,1.,0.));
      vec2 slope=mirror.xz/max(.13,mirror.y)+vec2(grain-.5,puddle-.5)*.24;
      vec2 lampHit=sector+slope*4.4;
      vec2 offset=abs(lampHit)-vec2(3.47,5.62);
      float lamp=exp(-3.8*max(abs(offset.x)-.33,0.)-1.7*abs(abs(offset.y)-3.34));
      vec2 coreHit=sector+slope*1.47;
      float reflection=exp(-3.74*length(coreHit));
      vec2 plate=sector+slope*3.75+vec2(0.,1.68);
      float line=exp(-5.*max(0.,abs(plate.x)-2.39)-2.4*abs(plate.y));
      glow+=cityAccent[slot]*(lamp*power+reflection+.19*line)*(.05+.68*wet)*smoothstep(.08,.36,mirror.y);
      glow+=vec3(.09,.72,1.)*(track+runner*.14+.8*ring)*(.16+power*1.1+scan*.7);
      glow+=vec3(.06,.59,1.)*strip(d-2.8,.035)*(.1+.58*power);
      glow+=vec3(.01,.71,.95)*runner*pow(.5+.5*sin(sector.y*1.1+cityClock*3.),8.)*power;
    `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.62,.21,wet);
    `
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=glow;
    `
        )
  }
  const mesh = new T.Mesh(new T.PlaneGeometry(330, 330), surface)
  mesh.rotation.x = -PI / 2
  mesh.position.y = -0.008
  mesh.receiveShadow = true
  scene.add(mesh)
}

type Motion = (m: T.Matrix4, t: number, power: number) => void
type Piece = {
  matrix: T.Matrix4
  color: number
  zone: number
  emissive: number
  kind: number
  motion?: Motion
}
type Wall = [number, number, number, number, number]

function constructionMaterial(clock: Clock, levels: Float32Array, scan: Clock) {
  const material = new T.MeshStandardMaterial({
    metalness: 0.62,
    roughness: 0.35,
    envMapIntensity: 0.55,
  })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { cityClock: clock, cityLevels: { value: levels }, scan })
    shader.vertexShader =
      `
      attribute vec3 cityAttrs;
      varying vec3 vCityPos,vCityAttr;
      varying vec2 vDisplayUv;
      uniform float cityLevels[12];
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vCityPos=(instanceMatrix*vec4(transformed,1.)).xyz;
      vDisplayUv=uv;
      float cityP=cityAttrs.x < -.5 ? 1. : cityLevels[int(max(cityAttrs.x,0.))];
      vCityAttr=vec3(cityP,cityAttrs.yz);
    `
      )
    shader.fragmentShader =
      `
      varying vec3 vCityPos,vCityAttr;
      varying vec2 vDisplayUv;
      uniform float cityClock,scan;
      float cityHash(vec2 p){
        vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
    ` +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      vec3 pCity=vCityPos;
      float prop=vCityAttr.z,brightness=vCityAttr.y;
      float charge=vCityAttr.x;
      vec3 lamp=diffuseColor.rgb;
      if(brightness>0.){
        totalEmissiveRadiance+=lamp*brightness*(.021+.979*charge);
        diffuseColor.rgb*=.11;
      }
      if(prop>.5 && prop<1.5){
        vec2 f=vec2((pCity.x+pCity.z)*1.28,pCity.y/1.03);
        vec2 cell=fract(f);
        float state=cityHash(floor(f));
        float strip=step(.095,cell.x)*step(cell.x,.904)*step(.25,cell.y)*step(cell.y,.88);
        float lod=smoothstep(26.,66.,distance(cameraPosition,pCity));
        float blinds=1.-.38*step(.89,fract(f.y*5.))*(1.-lod);
        float lit=step(.53,state)*(.135+1.65*charge)+step(.962,state)*.46;
        vec3 pane=mix(vec3(.19,.55,.93),vec3(.04,.84,1.),state*2.-1.);
        if(state>.85)pane=vec3(1.,.56,.22);
        vec3 env=mix(pane*(.033+lit)*blinds*strip,vec3(.38,.61,.87)*(.056+.39*charge),lod*.62);
        totalEmissiveRadiance+=env*max(0.,1.-abs(normal.y)*.43);
        diffuseColor.rgb*=mix(.22,1.,strip);
      }
      if(prop>1.5 && prop<2.5){
        float pulse=.5+.5*cos(pCity.y*5.-cityClock*2.9);
        totalEmissiveRadiance+=lamp*(.27+charge*2.1+scan*.6)*(.55+.45*pulse);
      }
      if(prop>2.5 && prop<3.5){
        totalEmissiveRadiance+=lamp*(.47+2.4*charge)*(.5+.5*abs(sin(cityClock*3.2+pCity.x)));
      }
      if(prop>3.5){
        vec2 panel=vDisplayUv;
        vec2 grid=fract(panel*vec2(18.,7.));
        float lines=step(.964,max(grid.x,grid.y));
        float border=step(.47,max(abs(panel.x-.5),abs(panel.y-.5)));
        float wave=.5+.24*sin(panel.x*19.-cityClock*3.)+.079*sin(panel.x*44.+cityClock*2.);
        float scope=1.-smoothstep(.013,.045,abs(panel.y-wave));
        float sweep=pow(fract(panel.x-cityClock*.31),8.);
        diffuseColor.rgb*=.026;
        totalEmissiveRadiance+=lamp*(.46+charge*1.17)*(.083+lines*.18+border*.6+scope*1.74+sweep*.27);
      }
      totalEmissiveRadiance+=vec3(.02,.44,.7)*scan*(.16+.25*step(.85,fract(pCity.y*2.)));
    `
      )
  }
  return material
}

type Halo = [number, number, number, number, number, number]
function addHalos(scene: T.Scene, halos: Halo[], levels: Float32Array) {
  const geo = new T.InstancedBufferGeometry(),
    quad = new T.PlaneGeometry(1, 1)
  geo.setIndex(quad.index)
  geo.setAttribute('position', quad.attributes.position)
  const pos: number[] = [],
    col: number[] = []
  for (const [x, y, z, r, c, i] of halos) {
    pos.push(x, y, z, r)
    col.push(...new T.Color(c).toArray(), i)
  }
  geo.instanceCount = halos.length
  geo.setAttribute('glowPos', new T.InstancedBufferAttribute(new Float32Array(pos), 4))
  geo.setAttribute('glowCol', new T.InstancedBufferAttribute(new Float32Array(col), 4))
  const sprites = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { levels: { value: levels } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      attribute vec4 glowPos,glowCol;
      uniform float levels[12];
      varying vec2 coord;
      varying vec3 rgb;
      void main(){
        coord=position.xy*2.;
        vec4 center=modelViewMatrix*vec4(glowPos.xyz,1.);
        center.xy+=position.xy*glowPos.w;
        center.z+=min(.35,.12*glowPos.w);
        float light=glowCol.w<0.?1.:levels[int(max(glowCol.w,0.))];
        rgb=glowCol.rgb*(.045+.955*light)*smoothstep(0.,2.,-center.z)*exp(.009*center.z);
        gl_Position=projectionMatrix*center;
      }
    `,
      fragmentShader: `
      varying vec2 coord;
      varying vec3 rgb;
      void main(){
        float r=length(coord);
        float a=.26*pow(max(0.,1.-r),3.)+.48*exp(-r*24.);
        gl_FragColor=vec4(rgb,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    })
  )
  sprites.frustumCulled = false
  sprites.renderOrder = 2
  scene.add(sprites)
}

/** One bilingual atlas for all station signs. */
function labels(scene: T.Scene, sites: T.Vector3[]) {
  const sheet = document.createElement('canvas')
  sheet.width = 1024
  sheet.height = 1536
  const c = sheet.getContext('2d')!
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  let last = ''
  function draw() {
    const lang = document.documentElement.lang || 'ar'
    if (last === lang) return
    last = lang
    const ar = lang.startsWith('ar')
    for (let i = 0; i < 12; i++) {
      const hue = '#' + accents[i].toString(16).padStart(6, '0')
      c.save()
      c.translate(0, i * 128)
      c.fillStyle = '#071629'
      c.fillRect(0, 0, 1024, 128)
      c.fillStyle = hue
      c.fillRect(5, 4, 1014, 3)
      c.fillRect(5, 121, 1014, 3)
      c.fillRect(6, 6, 154, 116)
      c.font = '900 88px monospace'
      c.fillStyle = '#092039'
      c.textAlign = 'center'
      c.fillText(String(i + 1).padStart(2, '0'), 82, 96)
      c.direction = ar ? 'rtl' : 'ltr'
      c.fillStyle = '#e4f7ff'
      c.font = 'bold 62px Arial, sans-serif'
      c.fillText(names[i][ar ? 0 : 1], 550, 84, 730)
      c.fillStyle = hue
      for (let j = 0; j < 5; j++) c.fillRect(932 + j * 15, 40, 7, 48)
      c.restore()
    }
    texture.needsUpdate = true
  }
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  sites.forEach(({ x, z }, i) => {
    const w = i === 3 ? 2.6 : 2.45,
      h = w / 8,
      y = 3.75,
      depth = z - 1.68
    positions.push(x - w, y - h, depth, x + w, y - h, depth, x + w, y + h, depth, x - w, y + h, depth)
    const top = 1 - i / 12 - 0.001,
      bottom = 1 - (i + 1) / 12 + 0.001
    uv.push(0, bottom, 1, bottom, 1, top, 0, top)
    const k = i * 4
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map: texture, toneMapped: false })))
  draw()
  return draw
}

function fireworks(scene: T.Scene, clock: Clock, lightMode: boolean) {
  const geo = new T.BufferGeometry(),
    rand = seedGenerator(32494)
  const pos: number[] = [],
    col: number[] = [],
    v: number[] = []
  for (let i = 0; i < 20; i++) {
    const x = -60 + rand() * 118,
      z = -67 + rand() * 99,
      y = 12 + rand() * 20
    const color = new T.Color(accents[i % 12])
    for (let j = 0; j < (lightMode ? 50 : 116); j++) {
      const a = rand() * TAU,
        h = rand() * 2 - 1,
        k = (4 + rand() * 5) * Math.sqrt(1 - h * h)
      pos.push(x, y, z)
      v.push(Math.sin(a) * k, h * 8, Math.cos(a) * k, i * 0.171)
      col.push(...color.toArray())
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('launch', new T.Float32BufferAttribute(v, 4))
  geo.setAttribute('tint', new T.Float32BufferAttribute(col, 3))
  const sparks = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { clock },
      vertexShader: `
      attribute vec4 launch;
      attribute vec3 tint;
      varying vec4 particle;
      uniform float clock;
      void main(){
        float age=mod(clock+launch.w,3.42);
        vec3 at=position+launch.xyz*(1.-exp(-age*1.9));
        at.y-=age*age*1.42;
        particle=vec4(tint*2.,1.-smoothstep(.25,2.25,age));
        vec4 mv=modelViewMatrix*vec4(at,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(168./max(1.,-mv.z),2.,10.);
      }
    `,
      fragmentShader: `
      varying vec4 particle;
      void main(){
        gl_FragColor=vec4(particle.rgb,particle.a*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    })
  )
  sparks.frustumCulled = false
  scene.add(sparks)
  return sparks
}

/** Continuous low-intensity filaments contained inside the active device. */
function induction(scene: T.Scene, sites: T.Vector3[], lightMode: boolean) {
  const segments = lightMode ? 12 : 22,
    strands = lightMode ? 3 : 6
  const coords = new T.BufferAttribute(new Float32Array(segments * strands * 6), 3)
  coords.setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', coords)
  const material = new T.LineBasicMaterial({
    color: cyan,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const bolts = new T.LineSegments(geo, material)
  bolts.frustumCulled = false
  scene.add(bolts)
  return (t: number, zone: number, strength: number) => {
    bolts.visible = zone >= 0 && zone < sites.length
    if (!bolts.visible) return
    const core = zone === 11
    bolts.position.copy(sites[zone])
    material.color.setHex(accents[zone])
    material.opacity = 0.43 + 0.47 * strength
    let index = 0
    for (let j = 0; j < strands; j++) {
      const phase = (j * TAU) / strands + t * 0.73,
        bend = Math.sin(phase * 1.3)
      for (let k = 0; k <= segments; k++) {
        const u = k / segments
        const wiggle =
          Math.sin(PI * u) *
          (0.048 * Math.sin(k * 3.19 + t * 4.86 + j * 2.15) + 0.027 * Math.sin(k * 2.17 - t * 6.26))
        const r = core ? 1.5 + u * 1.56 + wiggle * 4 : 0.16 + u * 0.3 + wiggle
        const angle = phase + 0.31 * Math.sin(u * PI) + wiggle
        const y = core ? 4.75 + u * 1.89 * bend + wiggle * 4 : 1.47 - 0.5 * u + wiggle
        const x = Math.sin(angle) * r,
          z = Math.cos(angle) * r - (core ? 6.76 : 0)
        coords.setXYZ(index++, x, y, z)
        if (k > 0 && k < segments) coords.setXYZ(index++, x, y, z)
      }
    }
    coords.needsUpdate = true
  }
}

export function createCity(scene: T.Scene, lightMode: boolean) {
  const sites = Array.from(
    { length: 12 },
    (_, i) => new T.Vector3(-45 + 30 * (i % 4), 0, 30 - 30 * Math.floor(i / 4))
  )
  const levels = new Float32Array(12),
    clocks = new Float64Array(12)
  const time = { value: 0 },
    progress = { value: 0 },
    scan = { value: 0 }
  const rand = seedGenerator(212451),
    noise = noiseMap()
  scene.fog = new T.FogExp2(0x1c416b, lightMode ? 0.013 : 0.0108)
  scene.background = new T.Color(0x172c4e)
  makeSky(scene, time, noise, progress)
  road(scene, time, noise, levels, scan)
  const drawLabels = labels(scene, sites)
  const sparks = fireworks(scene, time, lightMode)
  const arc = induction(scene, sites, lightMode)
  const moon = new T.DirectionalLight(0xcce6ff, 2.45)
  moon.castShadow = !lightMode
  moon.shadow.mapSize.set(1024, 1024)
  Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 0.5, far: 105 })
  moon.shadow.camera.updateProjectionMatrix()
  moon.shadow.bias = -0.00034
  moon.shadow.normalBias = 0.026
  const local = new T.PointLight(cyan, 17, 10, 1.75)
  const rim = new T.DirectionalLight(0x7d83ff, 1.42)
  rim.position.set(-10, 3, -13)
  const ambient = new T.HemisphereLight(0xaff3ff, 0x5f4b96, 0.88)
  scene.add(moon, moon.target, ambient, local, rim)
  const detailed = lightMode ? 10 : 16
  const solids = {
    box: new T.BoxGeometry(),
    cylinder: new T.CylinderGeometry(1, 1, 1, detailed),
    taper: new T.CylinderGeometry(0.7, 1, 1, detailed),
    octagon: new T.CylinderGeometry(1, 1, 1, 8),
    prism: new T.CylinderGeometry(0.7, 1, 1, 8),
    ring: new T.TorusGeometry(1, 0.035, lightMode ? 4 : 6, lightMode ? 22 : 36),
    orb: new T.SphereGeometry(1, detailed, lightMode ? 6 : 10),
  }
  type Shape = keyof typeof solids
  const byShape = new Map<Shape, Piece[]>()
  const halos: Halo[] = [],
    walls: Wall[] = []
  // Coordinates below are local to a station. Zone -1 signals independent
  // emergency power and remains illuminated during the first blackout.
  let X = 0,
    Z = 0,
    id = -1
  function piece(
    shape: Shape,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    emissive = 0,
    zone = id,
    kind = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    motion?: Motion
  ) {
    const matrix = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz))
    matrix.scale(new T.Vector3(w, h, d))
    matrix.setPosition(x + X, y, z + Z)
    if (!byShape.has(shape)) byShape.set(shape, [])
    byShape.get(shape)!.push({ matrix, color, zone, kind, emissive, motion })
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    e = 0,
    zone = id,
    kind = 0,
    m?: Motion
  ) {
    piece('box', x, y, z, w, h, d, c, e, zone, kind, 0, 0, 0, m)
  }
  function cyl(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: number,
    e = 0,
    zone = id,
    shape: Shape = 'cylinder',
    m?: Motion
  ) {
    piece(shape, x, y, z, r, h, r, c, e, zone, 0, 0, 0, 0, m)
  }
  function ring(
    x: number,
    y: number,
    z: number,
    r: number,
    c: number,
    e = 0,
    zone = id,
    rx = PI / 2,
    m?: Motion
  ) {
    piece('ring', x, y, z, r, r, r, c, e, zone, 0, rx, 0, 0, m)
  }
  function glow(x: number, y: number, z: number, r: number, c: number, zone = id) {
    halos.push([X + x, y, Z + z, r, c, zone])
  }
  function wall(x: number, z: number, w: number, d: number, condition = -1) {
    walls.push([X + x - w / 2, X + x + w / 2, Z + z - d / 2, Z + z + d / 2, condition])
  }
  function pivot(
    x: number,
    y: number,
    z: number,
    axis: 'x' | 'y' | 'z',
    f: (t: number, p: number) => number
  ): Motion {
    const a = new T.Matrix4().makeTranslation(x + X, y, z + Z)
    const b = new T.Matrix4().makeTranslation(-x - X, -y, -z - Z)
    const r = new T.Matrix4()
    return (mat, t, power) => {
      if (axis === 'x') r.makeRotationX(f(t, power))
      else if (axis === 'y') r.makeRotationY(f(t, power))
      else r.makeRotationZ(f(t, power))
      mat.premultiply(b).premultiply(r).premultiply(a)
    }
  }
  function tower(x: number, z: number, w: number, d: number, h: number, style: number, far = false) {
    const c = accents[id],
      round = style === 1 || style === 3
    const shape: Shape = round ? 'octagon' : 'box'
    function tier(y: number, bh: number, k: number, hue: number, e = 0, kind = 0, zone = id) {
      piece(
        shape,
        x,
        y,
        z,
        k * w * (round ? 0.5 : 1),
        bh,
        k * d * (round ? 0.5 : 1),
        hue,
        e,
        zone,
        kind,
        0,
        round ? PI / 8 : 0
      )
    }
    tier(h * 0.49, h * 0.98, 1, glass, 0, 1)
    tier(h * 0.97, 0.2, 1.025, c, 1.36)
    tier(h * 0.98 + 0.53, 1.05, 0.84, steel)
    if (far && lightMode) return
    if (style === 0 || style === 3) {
      tier(h * 1.05, 0.124 * h, 0.61, glass, 0, 1)
      tier(h * 1.11, 0.22, 0.65, cyan, 1.74)
      tier(h * 1.11 + 1.33, 2.54, 0.08, steel)
      tier(h * 1.11 + 2.68, 0.25, 0.068, 0xff5955, 0, 3, -1)
    }
    if (far) return
    tier(1.37, 2.75, 1.075, onyx)
    tier(2.83, 0.13, 1.103, c, 1.45)
    for (let n = 1; n <= 3; n++) {
      tier(n * h * 0.226, 0.3, 1.043, steel)
      tier(n * h * 0.226 + 0.19, 0.07, 1.024, c, 0.7)
    }
    const k = round ? 0.443 : 0.502
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const u = x + a * w * k,
          v = z + b * d * (round ? 0.2 : 0.47)
        box(u, h * 0.5, v, 0.24, h, 0.24, steel)
        box(u + a * 0.12, h * 0.61, v, 0.06, h * 0.69, 0.18, c, 0.86)
      }
    for (const s of [-1, 1]) {
      box(x, 1.46, z + s * d * 0.54, w * 0.64, 2.8, 0.11, dark)
      for (let n = -2; n <= 2; n++)
        box(x + n * w * 0.12, 1.46, z + s * d * 0.56, w * 0.087, 2, 0.12, c, 0.55)
      box(x, 2.48, z + s * d * 0.64, w * 0.77, 0.12, 1.35, steel)
    }
    wall(x, z, w * 1.12, d * 1.12)
  }
  // A second lower-detail architecture tier forms the skyline.
  for (let j = 0; j < (lightMode ? 1 : 2); j++) {
    for (let side = 0; side < 4; side++)
      for (let k = -7; k <= 7; k++) {
        const u = k * 12 + rand() * 2,
          v = 60 + rand() * 7 + j * 17 + (side % 2 === 1 ? 14 : 0)
        const x = side % 2 === 0 ? u : side === 1 ? v : -v,
          z = side % 2 === 1 ? u : side === 0 ? v : -v
        id =
          Math.max(0, Math.min(3, Math.floor(x / 30 + 2))) +
          4 * Math.max(0, Math.min(2, Math.floor(1.5 - z / 30)))
        tower(x, z, 6 + rand() * 5, 7 + rand() * 6, 11 + rand() * 42, Math.floor(rand() * 4), true)
      }
  }
  function lantern(x: number, z: number, s: number, tall = 4.5) {
    const lamp = id === 1 ? amber : cyan
    cyl(x, 0.36, z, 0.27, 0.72, steel, 0, id, 'prism')
    cyl(x, tall / 2, z, 0.085, tall, steel)
    cyl(x, 0.69, z, 0.21, 0.07, lamp, 1.5)
    box(x + s * 0.58, tall, z, 1.43, 0.17, 0.38, onyx)
    box(x + s * 0.72, tall - 0.1, z, 1.04, 0.09, 0.26, lamp, 4.4)
    box(x + s * 0.087, tall * 0.78, z, 0.035, tall * 0.32, 0.07, lamp, 2)
    glow(x + s * 0.74, tall - 0.24, z, 3.7, lamp)
    wall(x, z, 0.36, 0.36)
  }
  function arch(z: number, w: number, h: number, c: number) {
    for (const s of [-1, 1]) {
      box(w * s, h / 2, z, 0.4, h, 0.56, steel)
      box((w - 0.205) * s, h / 2, z, 0.052, h * 0.95, 0.32, c, 1.6)
      box(w * s, 0.43, z, 0.69, 0.85, 0.86, onyx)
      piece('box', (w - 0.49) * s, h - 0.55, z, 0.24, 1.64, 0.44, silver, 0, id, 0, 0, 0, (-s * PI) / 4)
      wall(w * s, z, 0.54, 0.64)
    }
    box(0, h, z, w * 2 + 0.41, 0.44, 0.57, steel)
    box(0, h - 0.233, z, w * 1.8, 0.068, 0.21, c, 2.1)
  }

  function terminal(c: number) {
    cyl(0, 0.09, 0, 0.92, 0.18, onyx, 0, id, 'octagon')
    cyl(0, 0.21, 0, 0.79, 0.095, c, 1.1, -1, 'octagon')
    cyl(0, 0.51, 0, 0.7, 0.59, steel, 0, id, 'prism')
    cyl(0, 0.834, 0, 0.75, 0.15, dark, 0, id, 'octagon')
    cyl(0, 0.92, 0, 0.55, 0.04, c, 1.3, -1)
    ring(0, 0.95, 0, 0.46, white, 2.1, -1)
    for (const s of [-1, 1]) {
      box(0.55 * s, 0.7, 0.34, 0.105, 0.66, 0.17, silver)
      box(0.55 * s, 0.72, 0.43, 0.052, 0.48, 0.025, c, 1.6, -1)
    }
    piece('box', 0, 0.84, 0.661, 0.78, 0.35, 0.095, dark, 0, id, 0, -0.49)
    for (let j = 0; j < 7; j++) {
      piece(
        'box',
        -0.275 + j * 0.09,
        0.85,
        0.729,
        0.058,
        0.113 + 0.07 * Math.cos(j),
        0.025,
        j === 0 ? amber : c,
        1.44,
        -1,
        0,
        -0.49
      )
    }
    const spin = pivot(0, 1.47, 0, 'y', (t) => t * 1.36)
    piece('box', 0, 1.47, 0, 0.34, 0.34, 0.34, c, 0.7, -1, 2, PI / 4, 0, 0.615, spin)
    ring(
      0,
      1.31,
      0,
      0.42,
      c,
      0.8,
      -1,
      PI * 0.45,
      pivot(0, 1.4, 0, 'y', (t) => t * 1.5)
    )
    glow(0, 1.45, 0.06, 1.65, c, -1)
    ring(0, 0.021, 0, 1.2, c, 1.07, -1)
    box(0, 3.75, -1.77, 5.28, 0.87, 0.12, onyx)
    for (const s of [-1, 1]) {
      box(2.54 * s, 3.75, -1.68, 0.065, 0.67, 0.09, c, 0.64, -1)
      box(2.5 * s, 3.27, -1.77, 0.195, 0.26, 0.12, silver)
    }
    for (let i = 0; i < 6; i++) box(-2.18 + i * 0.18, 3.29, -1.7, 0.093, 0.044, 0.13, c, 1.1)
  }
  function lab(c: number) {
    for (const s of [-1, 1]) {
      box(5.22 * s, 3.15, -0.87, 0.25, 6.3, 19.15, glass)
      wall(5.22 * s, -0.87, 0.44, 19.2)
      for (let j = 0; j <= 6; j++) {
        const z = -9 + j * 2.8
        box(5 * s, 3, z, 0.28, 6, 0.19, steel)
        box(4.84 * s, 2.84, z, 0.065, 5.45, 0.09, c, 1.55)
        box(4.84 * s, 0.72, z + 1.3, 0.68, 1.44, 2.21, onyx)
        piece(
          'box',
          4.49 * s,
          1.21,
          z + 1.3,
          0.09,
          0.55,
          1.65,
          j % 3 === 0 ? amber : c,
          0,
          id,
          4,
          0,
          0,
          -0.23 * s
        )
        if (j % 2 === 0) {
          box(5.02 * s, 2.77, z + 1.35, 0.12, 1.28, 2.21, dark)
          box(4.94 * s, 2.77, z + 1.35, 0.06, 1.08, 2.05, c, 0, id, 4)
        }
        box(4.9 * s, 4.49, z + 1.31, 0.28, 1.1, 1.8, steel)
        for (let n = 0; n < 3; n++) box(4.74 * s, 4.16 + n * 0.27, z + 1.31, 0.09, 0.11, 1.52, dark)
      }
      wall(4.87 * s, -0.31, 0.81, 19.2)
      box(3.5 * s, 6.05, -1.1, 0.32, 0.11, 18, c, 2.2)
      box(1.49 * s, 6.05, -1.1, 0.08, 0.09, 18, c, 0.78, -1)
    }
    box(0, 6.34, -1.08, 10.65, 0.33, 19.2, onyx)
    box(0, 3.11, -10.34, 10.38, 6.21, 0.36, glass)
    wall(0, -10.34, 10.38, 0.36)
    for (const z of [-8.85, -4.5, 0.2, 5.65]) {
      arch(z, 4.52, 5.78, c)
      box(0, 5.58, z, 2.5, 0.14, 0.72, white, 2.2)
    }
    cyl(0, 0.42, -6.1, 2.06, 0.81, onyx)
    cyl(0, 0.88, -6.1, 1.81, 0.12, c, 2.03)
    cyl(0, 1.08, -6.1, 1.96, 0.31, steel)
    wall(0, -6.1, 3.82, 3.82)
    for (let i = 0; i < 4; i++)
      ring(0, 1.62 + i * 0.76, -6.1, 1.38, c, i % 2 ? 0.55 : 1.3, i % 2 ? -1 : id)
    piece('orb', 0, 2.85, -6.1, 0.83, 0.83, 0.83, c, 0.26, id, 2)
    glow(0, 2.84, -5.71, 5.3, c)
    // The low entrance to the maintenance bay lets only VOLT through.
    box(9, 1.75, 1.9, 4, 3.5, 0.38, steel)
    wall(9, 1.9, 4, 0.38)
    box(9, 3.44, 4, 4, 0.17, 4, onyx)
    box(9, 2.46, 6, 4, 1.92, 0.3, steel)
    wall(9, 6, 4, 0.3, -2)
    for (const s of [-1, 1]) {
      box(9 + s * 1.89, 1.75, 4, 0.22, 3.5, 4, steel)
      wall(9 + s * 1.89, 4, 0.22, 4)
      box(9 + s * 1.42, 0.75, 6, 1.14, 1.5, 0.3, onyx)
      wall(9 + s * 1.42, 6, 1.14, 0.3)
      box(9 + s * 0.87, 0.74, 6.18, 0.06, 1.5, 0.04, amber, 1.8, -1)
      box(9 + s * 1.52, 2.44, 6.18, 0.56, 0.079, 0.05, amber, 1.6, -1)
    }
    box(9, 1.54, 6.16, 1.81, 0.08, 0.08, amber, 1.75, -1)
    for (let j = 0; j < 5; j++) box(9, 2.21 + 0.125 * j, 6.16, 1.93, 0.056, 0.05, dark)
    glow(9, 0.77, 6.29, 2.4, amber, -1)
  }
  function gate(c: number) {
    arch(-4.13, 3.61, 6.18, c)
    for (const s of [-1, 1]) {
      box(s * 4.5, 3.21, -4.13, 1.3, 6.42, 2.2, onyx)
      box(s * 4.47, 5.6, -2.98, 0.91, 0.94, 0.12, c, 1.49)
      wall(s * 4.5, -4.13, 1.3, 2.2)
      for (let j = 0; j < 7; j++) box(s * 4.5, 0.84 + 0.58 * j, -3, 1.06, 0.14, 0.12, silver)
    }
    const lift: Motion = (mat) => {
      mat.elements[13] += 5.15 * levels[2]
    }
    box(0, 2.77, -4.13, 6.78, 5.57, 0.36, steel, 0, id, 0, lift)
    for (let j = 0; j < 9; j++) box(0, 0.33 + j * 0.61, -3.92, 6.64, 0.51, 0.09, onyx, 0, id, 0, lift)
    box(0, 0.14, -3.825, 6.55, 0.11, 0.1, amber, 1.6, -1, 0, lift)
    ring(0, 2.77, -3.79, 1.53, c, 2.1, id, 0, lift)
    ring(0, 2.77, -3.78, 1.27, silver, 0, id, 0, lift)
    wall(0, -4.13, 6.78, 0.53, 2)
  }
  function bridge(c: number) {
    box(0, 0.005, -6.39, 10.7, 0.025, 7.24, dark)
    wall(0, -6.39, 10.7, 7.24, 3)
    for (const s of [-1, 1]) {
      wall(s * 4.16, -6.39, 2.42, 7.24)
      const edge = s === 1 ? -2.8 : -9.98
      const hinge = pivot(0, 0, edge, 'x', (_t, p) => s * (1 - p) * 1.31)
      box(0, -0.11, edge - 1.795 * s, 5.4, 0.316, 3.58, steel, 0, id, 0, hinge)
      for (let j = 0; j < 9; j++)
        box(0, 0.058, edge - (j + 0.5) * 0.4 * s, 5.39, 0.019, 0.324, onyx, 0, id, 0, hinge)
      for (const k of [-1, 1]) {
        box(2.63 * k, 0.57, edge - 1.8 * s, 0.077, 1.16, 3.58, steel, 0, id, 0, hinge)
        box(2.63 * k, 1.16, edge - 1.8 * s, 0.095, 0.09, 3.58, c, 2, id, 0, hinge)
        box(1.95 * k, 0.072, edge - 1.8 * s, 0.056, 0.024, 3.58, c, 1.2, id, 0, hinge)
        piece('cylinder', 3.16 * k, 0.23, edge, 0.53, 1.03, 0.53, silver, 0, id, 0, 0, 0, PI / 2)
        box(3.41 * k, 2.42, edge, 0.29, 4.84, 0.49, onyx)
        box(3.41 * k, 4.32, edge, 0.32, 0.75, 0.52, c, 2.77)
        glow(3.41 * k, 4.32, edge, 2.7, c)
      }
    }
    for (let j = 0; j < 10; j++) box(0, 0.022, -3.11 - j * 0.72, 10.6, 0.016, 0.035, cyan, 0.29, -1)
    ring(0, 0.054, -10.86, 1.05, c, 1.67)
  }
  function robotWorks(c: number) {
    box(0, 0.56, -5.66, 10.1, 1.12, 2.12, steel)
    box(0, 1.18, -5.66, 10.1, 0.12, 1.88, dark)
    wall(0, -5.66, 10.1, 2.31)
    const Xfactory = X
    for (let j = 0; j < 20; j++) {
      const run: Motion = (mat) => {
        mat.elements[12] = Xfactory + ((j * 0.5 + clocks[6] * 1.34) % 10) - 5
      }
      box(0, 1.25, -5.66, 0.4, 0.034, 1.74, steel, 0, id, 0, run)
      if (j % 5 === 0) {
        box(0, 1.59, -5.66, 0.64, 0.65, 0.73, silver, 0, id, 0, run)
        box(0, 1.59, -5.284, 0.5, 0.1, 0.034, c, 1.7, id, 0, run)
      }
    }
    for (const s of [-1, 1]) {
      cyl(s * 3.57, 0.67, -7.61, 0.87, 1.34, dark)
      cyl(s * 3.57, 1.35, -7.61, 0.86, 0.17, c, 1.7)
      cyl(s * 3.57, 2.46, -7.61, 0.48, 2.12, steel)
      wall(s * 3.57, -7.61, 1.54, 1.54)
      const arm = pivot(s * 3.57, 3.3, -7.61, 'z', () => s * Math.sin(clocks[6] * 2.1 + s) * 0.42)
      piece('cylinder', s * 3.57, 3.3, -7.61, 0.69, 1.04, 0.69, amber, 0, id, 0, PI / 2)
      box(s * 2.43, 3.3, -7.61, 2.51, 0.5, 0.65, amber, 0, id, 0, arm)
      box(s * 1.27, 3.3, -6.66, 0.49, 0.49, 2.48, steel, 0, id, 0, arm)
      cyl(s * 1.27, 2.92, -5.65, 0.33, 0.83, amber, 0, id, 'taper', arm)
      cyl(s * 1.27, 2.46, -5.65, 0.2, 0.19, c, 1.7, id, 'cylinder', arm)
      for (const dx of [-0.24, 0.24])
        box(s * 1.27 + dx, 2.26, -5.65, 0.086, 0.51, 0.12, silver, 0, id, 0, arm)
      for (let j = 0; j < 2; j++) {
        const tx = s * (3.93 - j * 2.72)
        cyl(tx, 4.4, -10.38, 0.85, 8.8, steel)
        cyl(tx, 10.45, -10.38, 0.69, 3.31, onyx, 0, id, 'taper')
        for (let m = 0; m < 5; m++) cyl(tx, 2.5 + m * 1.47, -10.38, 0.89, 0.11, c, 1.46)
        wall(tx, -10.38, 1.75, 1.75)
      }
    }
  }
  function ohm(c: number) {
    for (const s of [-1, 1]) {
      box(s * 4.09, 2.32, -6.31, 0.47, 4.65, 0.71, steel)
      piece('cylinder', s * 3.37, 3.18, -6.31, 0.12, 1.6, 0.12, c, 1.55, id, 0, 0, 0, PI / 2)
    }
    piece('cylinder', 0, 3.18, -6.31, 1.2, 5.41, 1.2, 0xdbb986, 0, id, 0, 0, 0, PI / 2)
    for (const [j, hue] of [0x59281b, 0xe8453c, dark, 0xf9ba40].entries()) {
      piece(
        'cylinder',
        -1.82 + [0, 0.84, 1.68, 3.55][j],
        3.18,
        -6.31,
        1.23,
        0.29,
        1.23,
        hue,
        0.61,
        id,
        0,
        0,
        0,
        PI / 2
      )
    }
    box(0, 0.31, -6.31, 9.59, 0.63, 3.44, onyx)
    wall(0, -6.31, 9.59, 3.44)
    for (let j = 0; j < 23; j++) box(-4 + j * 0.36, 0.31, -4.56, 0.24, 0.34, 0.09, c, 0, id, 3)
  }
  function diagnostics(c: number) {
    box(0, 3.56, -7.05, 9.4, 7.12, 0.82, steel)
    box(0, 3.56, -6.55, 9.16, 6.88, 0.24, dark)
    wall(0, -7.05, 9.4, 1.45)
    ring(0, 3.04, -6.33, 2.74, c, 1.36, id, 0)
    for (let j = 0; j < 27; j++) {
      const a = -2.02 + j * 0.155
      piece(
        'box',
        -2.24 * Math.sin(a),
        3.04 + 2.24 * Math.cos(a),
        -6.24,
        0.082,
        j % 5 === 0 ? 0.46 : 0.22,
        0.092,
        j < 5 ? 0xff5b56 : cyan,
        0.76,
        -1,
        0,
        0,
        0,
        a
      )
    }
    const turn = pivot(0, 3.04, -6.16, 'z', (t, p) => 1.94 - p * 2.71 + 0.035 * Math.cos(t * 3.2))
    box(0, 4.14, -6.16, 0.1, 2.2, 0.12, amber, 1.5, -1, 0, (m, t) => turn(m, t, levels[8]))
    piece('cylinder', 0, 3.04, -6.11, 0.37, 0.35, 0.37, silver, 0, id, 0, PI / 2)
    for (const s of [-1, 1]) {
      for (let i = 0; i < 10; i++)
        box(s * 3.76, 1.14 + i * 0.47, -6.26, 0.62, 0.24, 0.18, c, 0.25, id, 3)
    }
  }
  function reactor(c: number) {
    const z = -6.76
    wall(0, z, 7.63, 7.63)
    for (let i = 0; i < 4; i++)
      cyl(
        0,
        i * 0.35 + 0.18,
        z,
        3.87 - i * 0.25,
        0.34,
        i === 2 ? c : steel,
        i === 2 ? 1.75 : 0,
        id,
        'octagon'
      )
    for (let i = 0; i < 5; i++) {
      const orbit = pivot(
        0,
        4.75,
        z,
        i % 2 ? 'y' : 'z',
        (t) => i * 0.78 + t * 0.07 + clocks[11] * (0.28 + 0.085 * i)
      )
      const r = 3.1 - i * 0.27
      ring(0, 4.75, z, r, i % 2 ? amber : silver, 0.15, id, i * 0.46, orbit)
      ring(0, 4.75, z, r - 0.12, c, 1.65, id, i * 0.46, orbit)
      for (let j = 0; j < 8; j++) {
        const a = j * PI * 0.25,
          y = r * Math.sin(a)
        piece(
          'box',
          r * Math.cos(a),
          4.75 + y * Math.cos(i * 0.46),
          z + y * Math.sin(i * 0.46),
          0.34,
          0.36,
          0.33,
          i % 2 ? amber : steel,
          0.21,
          id,
          0,
          i * 0.46,
          0,
          a,
          orbit
        )
      }
    }
    piece('orb', 0, 4.75, z, 1.58, 1.58, 1.58, cyan, 1.32, id, 2)
    glow(0, 4.75, z + 1.51, 12, cyan)
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        cyl(s * 3.85, 5.49, z + k * 2.52, 0.41, 11, onyx)
        for (let l = 0; l < 9; l++)
          cyl(s * 3.85, 2.7 + l * 0.95, z + k * 2.52, 0.52, 0.13, l % 2 ? amber : cyan, 1.47)
      }
    cyl(0, 19.6, z, 0.19, 28.9, c, 3.47, id, 'cylinder', (m, _, p) => {
      m.elements[0] *= p + 0.001
      m.elements[10] *= p + 0.001
    })
  }
  function homes(c: number) {
    for (const s of [-1, 1]) {
      const sx = 2.87 * s
      box(sx, 2.33, -6.84, 4.86, 4.66, 4.04, steel)
      wall(sx, -6.84, 4.86, 4.04)
      box(sx, 2.29, -4.74, 4.47, 4.29, 0.24, dark)
      box(sx, 1.1, -4.57, 1.17, 2.18, 0.25, glass)
      box(sx + 0.37, 1.12, -4.412, 0.09, 0.45, 0.05, c, 1.37)
      for (const y of [1.13, 3.28])
        for (const dx of [-1.41, 0, 1.41]) {
          if (y < 2 && dx === 0) continue
          box(sx + dx, y, -4.57, 1.047, 1.23, 0.13, amber, 1.85)
          box(sx + dx, y, -4.47, 0.052, 1.23, 0.12, dark)
        }
      for (const y of [2.22, 4.62]) {
        box(sx, y, -6.41, 5.08, 0.19, 5.27, silver)
        box(sx, y, -3.74, 4.95, 0.08, 0.07, c, 0.92)
      }
      glow(sx, 3.17, -4.35, 4.68, amber)
      for (let j = 0; j < 5; j++)
        piece('box', sx, 4.93 + 0.136 * j, -5.11 - 0.65 * j, 3.67, 0.11, 0.6, 0x2f5792, 0, id, 0, 0.215)
    }
  }
  function hospital(c: number) {
    box(0, 4.71, -7.23, 10.54, 9.42, 5.82, glass, 0, id, 1)
    wall(0, -7.23, 10.54, 5.82)
    box(0, 4.74, -4.26, 3.69, 9.56, 0.73, steel)
    box(0, 7.23, -3.86, 3.32, 3.45, 0.19, dark)
    box(0, 7.23, -3.72, 2.53, 0.76, 0.14, c, 2.5)
    box(0, 7.23, -3.72, 0.76, 2.53, 0.14, c, 2.5)
    glow(0, 7.23, -3.58, 7, c)
    box(0, 1.59, -3.86, 3.07, 3.18, 0.28, dark)
    for (const s of [-1, 1]) {
      box(s * 0.77, 1.59, -3.67, 1.33, 2.85, 0.14, cyan, 0.48)
      box(s * 5.08, 4.76, -4.27, 0.32, 9.52, 0.23, silver)
      for (let y = 1; y <= 4; y++) box(s * 3.39, 2 * y, -4.24, 3.34, 0.21, 0.26, silver)
    }
    box(0, 3.39, -3.21, 6.41, 0.21, 1.45, silver)
    box(0, 3.39, -2.47, 6.39, 0.1, 0.045, c, 1.27)
  }
  function transport(c: number) {
    for (let j = 0; j < 3; j++) {
      arch(-3.26 - j * 3.37, 4.56, 6.2, c)
      box(0, 5.97, -3.26 - j * 3.37, 4.51, 0.11, 0.57, c, 2.4)
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        box(s * 3.3, 0.62, -4 - j, 1.23, 1.22, 0.97, onyx)
        box(s * 3.3, 1.3, -4 - j, 1.24, 0.13, 0.98, silver)
      }
      wall(s * 3.3, -6.5, 1.23, 6)
    }
    box(2.61, 3.28, -5.29, 0.56, 1.73, 0.49, dark)
    cyl(2.61, 1.4, -5.29, 0.081, 2.8, steel)
    wall(2.61, -5.29, 0.38, 0.38)
    for (let n = 0; n < 3; n++) {
      const signal: Motion = (mat) => {
        const power = levels[9]
        mat.elements[14] -=
          n === 0 ? 0.38 * power : n === 2 ? 0.38 * (1 - power) : 0.38 * Math.abs(power * 2 - 1)
      }
      piece(
        'cylinder',
        2.61,
        3.81 - n * 0.51,
        -4.99,
        0.205,
        0.18,
        0.205,
        [0xff565c, amber, 0x67ff8f][n],
        2.62,
        -1,
        0,
        PI / 2,
        0,
        0,
        signal
      )
    }
  }

  for (id = 0; id < 12; id++) {
    X = sites[id].x
    Z = sites[id].z
    const c = accents[id]
    for (const s of [-1, 1]) {
      tower(s * 9.07, -5.01, 5.8, 7.43, 9 + rand() * 19, Math.floor(rand() * 4))
      if (!(id === 0 && s === 1))
        tower(s * 9.07, 5.86, 5.24, 6.74, 8 + rand() * 17, Math.floor(rand() * 4))
      if (id !== 0) lantern(s * 4.19, 8.96, -s)
      if (id !== 0 && id !== 4) lantern(s * 4.19, 2.28, -s)
      for (let j = 0; j < 6; j++) {
        const a = s * (6.68 + j * 0.98)
        box(a, 0.26, 11.66, 0.8, 0.52, 0.35, steel)
        box(a, 0.38, 11.85, 0.62, 0.067, 0.06, c, 0.85)
      }
      wall(s * 9.13, 11.66, 5.72, 0.35)
    }
    terminal(c)
    switch (id) {
      case 0:
        lab(c)
        break
      case 1:
        for (const s of [-1, 1]) for (const z of [-10.8, -5.9, -1.4, 5.63]) lantern(s * 4.19, z, -s)
        for (let j = 0; j < 7; j++) box(0, 0.01, -5.7 + 0.55 * j, 6.1, 0.014, 0.23, 0x63778b)
        break
      case 2:
        gate(c)
        break
      case 3:
        bridge(c)
        break
      case 4:
        for (let j = 0; j < 9; j++) {
          const z = -10.45 + j * 2.24
          arch(z, 4.1, 5.53, c)
          box(0, 5.83, z, 8.82, 0.21, 2.23, onyx)
          box(0, 5.29, z, 1.47, 0.11, 0.42, white, 2.1)
          glow(0, 5.19, z, 2.57, c)
          for (const s of [-1, 1]) {
            box(s * 4.33, 2.93, z, 0.23, 5.86, 2.24, glass)
            box(s * 4.16, 1.11, z, 0.18, 0.082, 2.24, c, j % 2 === 1 ? 1.8 : 0.48, j % 2 === 1 ? id : -1)
          }
        }
        for (const s of [-1, 1]) wall(s * 4.33, -1.49, 0.27, 20.16)
        break
      case 5:
        homes(c)
        break
      case 6:
        robotWorks(c)
        break
      case 7:
        ohm(c)
        break
      case 8:
        diagnostics(c)
        break
      case 9:
        transport(c)
        break
      case 10:
        hospital(c)
        break
      case 11:
        reactor(c)
        break
    }
  }
  // Raised maglev line north of the station.
  X = Z = 0
  id = 9
  box(0, 3.82, -42, 150, 0.54, 3.06, steel)
  for (const s of [-1, 1]) {
    box(0, 3.79, -42 + s * 1.58, 150, 0.1, 0.07, cyan, 1.64)
    box(0, 4.11, -42 + s * 0.78, 150, 0.21, 0.2, onyx)
  }
  for (let k = -4; k <= 4; k++) {
    const x = k * 15
    cyl(x, 1.92, -42, 0.54, 3.84, steel, 0, id, 'octagon')
    cyl(x, 3.3, -42, 0.93, 0.62, onyx, 0, id, 'octagon')
    wall(x, -42, 1.08, 1.08)
  }
  const rail: Motion = (m) => {
    m.elements[12] += ((clocks[9] * 12 + 75) % 188) - 75
  }
  for (let j = 0; j < 4; j++) {
    const x = -28 + j * 8.7
    box(x, 5.62, -42, 8.55, 2.43, 2.35, 0xa4bed6, 0, id, 0, rail)
    box(x, 4.53, -42, 8.41, 0.69, 2.24, dark, 0, id, 0, rail)
    box(x, 6.91, -42, 7.95, 0.29, 1.94, steel, 0, id, 0, rail)
    for (const s of [-1, 1]) {
      box(x, 5.98, -42 + 1.18 * s, 8.55, 1.18, 0.07, dark, 0, id, 0, rail)
      box(x, 5.09, -42 + 1.18 * s, 8.55, 0.11, 0.085, cyan, 2.03, id, 0, rail)
      for (let n = 0; n < 6; n++)
        box(x - 3.47 + 1.35 * n, 5.98, -42 + 1.22 * s, 1.18, 0.83, 0.06, white, 0.83, id, 0, rail)
      if (j === 3) {
        box(x + 4.47, 5.02, -42 + s * 0.79, 0.36, 0.21, 0.49, white, 2.8, id, 0, rail)
        piece('box', x + 4.51, 5.85, -42 + s * 0.48, 0.59, 1.82, 0.98, glass, 0, id, 0, 0, 0, 0.41, rail)
      }
    }
  }
  // Driverless cars hover above the grid, each obeying its own power zone.
  for (let n = 0; n < (lightMode ? 8 : 14); n++) {
    id = [1, 5, 7, 9, 10, 11][n % 6]
    const start = rand() * 154,
      s = n % 2 === 0 ? -1 : 1,
      speed = 5.8 + rand() * 6.41
    const height = 2.51 + 0.43 * (n % 4),
      z = (n % 4 < 2 ? 15 : -15) + s * 1.31,
      k = id
    const car: Motion = (m) => {
      m.elements[12] += s * (((start + clocks[k] * speed) % 154) - 77)
      m.elements[13] += 0.08 * Math.sin(clocks[k] * 2.11 + n)
    }
    box(0, height, z, 2.99, 0.45, 1.43, n % 3 === 0 ? amber : silver, 0, id, 0, car)
    box(-0.25 * s, height + 0.39, z, 1.92, 0.46, 1.29, dark, 0, id, 0, car)
    box(-0.26 * s, height + 0.64, z, 1.54, 0.08, 1.24, steel, 0, id, 0, car)
    box(0, height - 0.25, z, 2.48, 0.1, 1.24, cyan, 1.71, id, 0, car)
    for (const l of [-1, 1]) {
      box(1.51 * s, height, z + l * 0.49, 0.09, 0.14, 0.43, white, 2.73, id, 0, car)
      box(-1.51 * s, height, z + l * 0.49, 0.08, 0.16, 0.37, 0xff4e52, 2.03, id, 0, car)
    }
  }

  addHalos(scene, halos, levels)
  const metal = constructionMaterial(time, levels, scan)
  const updates: ((t: number) => void)[] = []
  for (const [shape, parts] of byShape) {
    // A contiguous prefix contains all moving entries, so static matrices
    // never have to be uploaded again.
    parts.sort((a, b) => Number(!!b.motion) - Number(!!a.motion))
    const count = parts.filter((p) => p.motion).length
    const geo = solids[shape],
      mesh = new T.InstancedMesh(geo, metal, parts.length)
    const metadata = new Float32Array(parts.length * 3),
      color = new T.Color()
    parts.forEach(({ matrix, color: tint, zone, emissive, kind }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color.setHex(tint))
      metadata.set([zone, emissive, kind], i * 3)
    })
    geo.setAttribute('cityAttrs', new T.InstancedBufferAttribute(metadata, 3))
    mesh.name = 'City / ' + shape
    mesh.frustumCulled = false
    mesh.receiveShadow = !lightMode
    mesh.castShadow = !lightMode && (shape === 'box' || shape === 'octagon' || shape === 'cylinder')
    scene.add(mesh)
    if (count) {
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      const temp = new T.Matrix4()
      updates.push((t) => {
        for (let i = 0; i < count; i++) {
          const part = parts[i]
          temp.copy(part.matrix)
          part.motion!(temp, t, levels[part.zone] ?? 1)
          mesh.setMatrixAt(i, temp)
        }
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0, count * 16)
        mesh.instanceMatrix.needsUpdate = true
      })
    }
  }
  const connections: number[] = []
  for (let i = 0; i < 12; i++) {
    const v = sites[i]
    for (const offset of [1, 4]) {
      if ((offset === 1 && i % 4 === 3) || i + offset >= 12) continue
      const b = sites[i + offset]
      for (const edge of [-0.17, 0.17])
        connections.push(v.x + edge, 0.22, v.z + edge, b.x + edge, 0.22, b.z + edge)
    }
  }
  const cableGeo = new T.BufferGeometry()
  cableGeo.setAttribute('position', new T.Float32BufferAttribute(connections, 3))
  const xrayNetwork = new T.LineSegments(
    cableGeo,
    new T.LineDashedMaterial({
      color: cyan,
      linewidth: 1,
      dashSize: 0.54,
      gapSize: 0.17,
      transparent: true,
      opacity: 0.64,
      depthWrite: false,
      depthTest: false,
    })
  )
  xrayNetwork.computeLineDistances()
  xrayNetwork.renderOrder = 3
  scene.add(xrayNetwork)
  function update(
    t: number,
    dt: number,
    powered: number[],
    active: number,
    celebrate: boolean,
    xray: boolean
  ) {
    time.value = t
    let current = 0
    for (let i = 0; i < 12; i++) {
      levels[i] = Math.min(1, Math.max(0, powered[i] || 0))
      clocks[i] += levels[i] * dt
      current += levels[i]
    }
    progress.value = current / 12
    scan.value = xray ? 1 : 0
    xrayNetwork.visible = xray
    sparks.visible = celebrate
    const site = sites[active] || sites[5]
    moon.target.position.copy(site)
    moon.position.set(site.x + 18, 38, site.z + 24)
    ambient.intensity = 0.88 + 0.76 * progress.value
    local.position.set(site.x, 3.61, site.z + 2.27)
    local.color.setHex(accents[active] ?? cyan)
    local.intensity = 12 + (levels[active] || 0) * 42 + Math.cos(t * 2) * 1.4
    for (const fn of updates) fn(t)
    arc(t, active, levels[active] || 0)
    drawLabels()
  }
  function canWalk(x: number, z: number, drone: boolean) {
    if (Math.abs(x) > 61 || Math.abs(z) > 46) return false
    const margin = drone ? 0.18 : 0.29
    for (const [x1, x2, z1, z2, condition] of walls) {
      if (x < x1 - margin || x > x2 + margin || z < z1 - margin || z > z2 + margin) continue
      if (condition === -2 && drone) continue
      if (condition >= 0 && levels[condition] > 0.85) continue
      return false
    }
    return true
  }
  update(0, 0, [], -1, false, false)
  return { sites, update, canWalk }
}
