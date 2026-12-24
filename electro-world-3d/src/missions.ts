import { part, solve, type Network } from './circuit'
export type Mode = 'story' | 'lab' | 'race' | 'fault' | 'pro'
export const names = [
  ['الشرارة الأولى', 'First spark'],
  ['الشارع المظلم', 'Dark avenue'],
  ['بوابة الطاقة', 'Power gate'],
  ['جسر الموصلات', 'Conductor bridge'],
  ['نفق التوالي', 'Series tunnel'],
  ['حي التوازي', 'Parallel district'],
  ['مصنع الروبوتات', 'Robot works'],
  ['لغز المقاومة', 'Resistance puzzle'],
  ['المحقق الكهربائي', 'Circuit detective'],
  ['محطة القطار', 'Rail terminal'],
  ['أزمة الطاقة', 'Energy crisis'],
  ['معركة الظلام الكبرى', 'The last blackout'],
]
export const lessons = [
  [
    'مسار مغلق',
    'Closed paths',
    'صِل المصباح بقطبي البطارية ليضيء المختبر.',
    'Connect the lamp to both battery terminals.',
    'يمر التيار عندما يكتمل المسار من قطب البطارية إلى الآخر.',
    'Current flows when a path connects both terminals.',
    'ابدأ من طرف أحمر، ثم ابحث عن طريق للعودة.',
    'Start with a red terminal and look for a return path.',
  ],
  [
    'كشف الانقطاع',
    'Continuity',
    'افحص الأسلاك بالأشعة وأصلح الانقطاع لتضيء المصباحين.',
    'Scan the cables and mend the break to light both lamps.',
    'انقطاع السلك يوقف التيار في المسار كله.',
    'A broken series wire stops the entire loop.',
    'بعد المسح، المس السلك المتقطع.',
    'After scanning, touch the dashed wire.',
  ],
  [
    'التحكم بالمفتاح',
    'Switch control',
    'أدخل المفتاح في مسار المحرك. اختبره مفتوحًا ثم أغلقه واختبر مجددًا.',
    'Wire a switch in the motor path. Test it open, then closed.',
    'يتحكم المفتاح في استمرارية المسار دون تغيير المصدر.',
    'A switch breaks and restores the path.',
    'المس جسم المفتاح لتغيير وضعه.',
    'Tap the body of the switch to toggle it.',
  ],
  [
    'الموصل والعازل',
    'Conductivity',
    'ضع عينة في مسار المحرك. بدّل مادتها حتى يدور ثم اعبر الجسر.',
    'Wire the sample to the motor, change its material and cross the bridge.',
    'تسمح المواد الموصلة بحركة الشحنات. مقاومة الجرافيت أعلى من النحاس في هذا النموذج.',
    'Our graphite sample carries current with higher resistance than copper.',
    'المس العينة لتجربة مادة جديدة.',
    'Tap the sample to try another material.',
  ],
  [
    'التوالي',
    'Series',
    'شغّل مصباحين على التوالي، ثم افصل أحدهما واختبر، وأعده.',
    'Light two lamps in series, then disconnect one, test, and restore it.',
    'يشترك المصباحان في التيار نفسه، وفتح المسار يطفئهما معًا.',
    'Both lamps carry the same current. One break turns both off.',
    'ابنِ حلقة واحدة تمر بالمصباحين دون تفرع.',
    'Build one loop through both lamps without splitting.',
  ],
  [
    'التوازي',
    'Parallel',
    'شغّل المنزلين بالتوازي ثم افصل مصباحًا واختبر بقاء الآخر وأعده.',
    'Light both homes in parallel, disconnect one lamp, test, then restore it.',
    'لكل فرع جهد المصدر نفسه، وفتح أحدهما لا يقطع المسار الآخر.',
    'Each branch sees the source voltage and can operate independently.',
    'يمكن أن يشترك سلكان في الطرف نفسه.',
    'Two wires can share a terminal.',
  ],
  [
    'حماية المحركات',
    'Motor protection',
    'شغّل المحركين بجهد 6 V لكل منهما، ومرّر التيار الكلي في مصهر 1 A.',
    'Run both motors at 6 V each, with the full current through a 1 A fuse.',
    'ينصهر المصهر عندما يتجاوز تياره الحد المحدد فيفصل المسار.',
    'A fuse opens when current exceeds its rating.',
    'ضع المصهر في المسار المشترك قبل التفرع أو بعده.',
    'Fit the fuse in the common path before or after the branches.',
  ],
  [
    'قانون أوم',
    'Ohm’s law',
    'عدّل المقاومة حتى يمر التيار المطلوب في المصباح والمقاومة والأميتر.',
    'Tune the resistor to reach target current through the lamp, resistor and ammeter.',
    'عند ثبات الجهد يقل التيار بزيادة المقاومة الكلية، وفق I = V / R.',
    'At fixed voltage, increasing total resistance reduces current, I = V / R.',
    'اطرح مقاومة المصباح من ناتج قسمة جهد البطارية على التيار المطلوب.',
    'Divide voltage by target current and subtract lamp resistance.',
  ],
  [
    'قياس فرق الجهد',
    'Voltage diagnosis',
    'قِس الجهد بين طرفي كل سلك بالمسبار. أصلح السلك الذي يظهر عليه جهد المصدر.',
    'Use the probes across the leads. Mend the one that reads source voltage.',
    'عند قطع واحد في حلقة بسيطة يظهر جهد المصدر عبر القطع، ويكاد ينعدم عبر السلك السليم.',
    'With one break in a simple loop, source voltage appears across the gap.',
    'فعّل المسبار، المس طرفي سلك واحد ثم المس السلك نفسه لإصلاحه.',
    'Use probe mode on both ends of one cable. Tap that cable to repair it.',
  ],
  [
    'الدائرة المركبة',
    'Mixed networks',
    'ضع المفتاح في المسار المشترك للمحرك ومصباح الإشارة المتوازيين. شغّلهما بجهد 6 V.',
    'Place the switch in the common path of parallel motor and signal branches. Supply 6 V to each.',
    'تجمع الدائرة بين مفتاح على التوالي وحملين على التوازي.',
    'One series switch controls two parallel loads.',
    'تحقّق أن فتح المفتاح يوقف الحملين.',
    'Opening the switch must stop both loads.',
  ],
  [
    'ميزانية القدرة',
    'Power budget',
    'شغّل مصباح المستشفى ومضخة الماء بجهد 6 V لكل منهما ضمن 5 W. تجنّب تشغيل الإعلان.',
    'Power the hospital lamp and water pump at 6 V each within 5 W. Leave the advert off.',
    'تُجمع قدرات الفروع. عند ثبات الزمن يخفض تقليل القدرة الطاقة المستهلكة.',
    'Branch powers add up. Lower power for the same time saves energy.',
    'احسب قدرة كل فرع من الجهد والتيار P = V × I.',
    'Calculate each branch using P = V × I.',
  ],
  [
    'التكامل الكهربائي',
    'Grid integration',
    'شغّل المحرك والجرس على التوازي بجهد 6 V تحت حماية المصهر ومفتاح واحد.',
    'Supply a parallel motor and bell at 6 V through a shared fuse and switch.',
    'يضبط قانون أوم تيار المعايرة. يحمل خط الحماية مجموع تيارات الفروع.',
    'Ohm’s law sets calibration current. The protection line carries the sum of branch currents.',
    'ابدأ بالمسار المشترك، ثم وزع الجهد كاملًا على فرعين.',
    'Start with the common path, then supply full voltage to two branches.',
  ],
]
export type Task = {
  id: number
  stage: number
  target: number
  net: Network
  opt: number
  fault: number
  found: boolean
  scan: boolean
  step: number
}
export function task(id: number, stage = 0, random = Math.random): Task {
  const B = part('battery'),
    L = () => part('lamp'),
    M = () => part('motor'),
    S = part('switch'),
    F = part('fuse'),
    R = part('resistor', 4)
  const net: Network = { parts: [], wires: [] }
  let fault = -1,
    target = 0,
    opt = 0
  switch (id) {
    case 0:
    case 1:
      net.parts = [B, L()]
      opt = 2
      break
    case 2:
    case 9:
      net.parts = [B, L(), id === 2 ? L() : part('resistor', 12)]
      fault = Math.floor(random() * 3)
      net.wires = [
        [0, 2],
        [3, 4],
        [5, 1],
      ].map(([a, b], i) => ({ a, b, broken: i === fault }))
      opt = 3
      break
    case 3:
      net.parts = [B, M(), S]
      opt = 3
      break
    case 4:
      net.parts = [B, M(), part('material')]
      opt = 3
      break
    case 5:
    case 6:
      net.parts = [B, L(), L()]
      opt = id === 5 ? 3 : 4
      break
    case 7:
      net.parts = [B, M(), part('motor', 24), F]
      opt = 5
      break
    case 10:
      net.parts = [B, M(), L(), S]
      opt = 5
      break
    case 11:
      net.parts = [
        B,
        { ...L(), name: 'hospital' },
        { ...part('motor', 24), name: 'pump' },
        { ...L(), name: 'ad' },
      ]
      opt = 4
      break
    case 12:
      if (stage) {
        net.parts = [B, M(), part('bell'), F, S]
        opt = 6
        break
      }
    case 8:
      target = id === 8 ? 0.25 : [0.2, 0.25, 0.3][Math.floor(random() * 3)]
      net.parts = [B, part('lamp', 12, 1.3), R, part('ammeter')]
      opt = 4
      break
  }
  return { id, net, stage, target, opt, fault, found: false, scan: false, step: 0 }
}
const near = (n: number, v: number) => Math.abs(Math.abs(n) - v) < 0.003
export function check(q: Task, r = solve(q.net)): string {
  const { id, net } = q,
    p = net.parts,
    a = r.amps.map(Math.abs),
    v = r.drop.map(Math.abs)
  if (['short', 'overload', 'invalid'].includes(r.status)) return r.status
  const testSwitch = (closed: boolean) =>
    solve({ ...net, parts: p.map((item) => (item.kind === 'switch' ? { ...item, closed } : item)) })
  if (id === 3 && q.step === 0) {
    if (
      !p[2].closed &&
      r.status === 'open' &&
      testSwitch(true).status === 'live' &&
      near(testSwitch(true).drop[1], 6)
    ) {
      q.step = 1
      return 'openTest'
    }
    return 'wrong'
  }
  if ((id === 5 || id === 6) && q.step === 1) {
    const removed = [1, 2].filter((i) => !p[i].closed)
    const restored = solve({ ...net, parts: p.map((item) => ({ ...item, closed: true })) })
    if (
      removed.length === 1 &&
      [1, 2].every((i) => near(restored.drop[i], id === 5 ? 3 : 6)) &&
      (id === 5 ? r.status === 'open' : near(v[3 - removed[0]], 6))
    ) {
      q.step = 2
      return 'restore'
    }
    return 'disconnect'
  }
  if (id === 2 || id === 9) {
    if (id === 9 && !q.found) return 'measure'
    if (id === 2 && !q.scan) return 'scan'
    if (net.wires.some((w) => w.broken)) return 'fault'
  }
  if (r.status !== 'live') return 'open'
  const sum = (i: number) => near(a[i], r.current),
    both = near(v[1], 6) && near(v[2], 6)
  switch (id) {
    case 1:
      return near(v[1], 6) ? 'win' : 'wrong'
    case 2:
    case 9:
      return near(v[1], 3) && near(v[2], 3) ? 'win' : 'wrong'
    case 3:
      return near(v[1], 6) && sum(2) && testSwitch(false).status === 'open' ? 'win' : 'wrong'
    case 4:
      return a[1] > 0.3 && sum(2) ? 'win' : 'wrong'
    case 5:
    case 6:
      if (id === 5 ? !(near(v[1], 3) && sum(1) && sum(2)) : !both) return 'wrong'
      if (q.step === 0) {
        q.step = 1
        return 'disconnect'
      }
      return 'win'
    case 7:
      return both && sum(3) ? 'win' : 'wrong'
    case 10:
      return both && sum(3) && testSwitch(false).status === 'open' ? 'win' : 'wrong'
    case 11:
      return r.watts > 5 ? 'budget' : both && a[3] < 0.001 ? 'win' : 'wrong'
    case 12:
      if (q.stage)
        return both && sum(3) && sum(4) && testSwitch(false).status === 'open' ? 'win' : 'wrong'
    case 8:
      return [1, 2, 3].every((i) => near(a[i], q.target)) && near(r.current, q.target)
        ? id === 12
          ? 'next'
          : 'win'
        : 'wrong'
  }
  return 'wrong'
}
