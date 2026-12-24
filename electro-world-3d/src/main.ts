import '@fontsource-variable/cairo'
import '@fontsource/orbitron/900.css'
import './style.css'
import { gsap } from 'gsap'
import * as w from './world'
import {
  db,
  save,
  user,
  player,
  best,
  count,
  level,
  rank,
  ranks,
  suits,
  tr,
  fmt,
  esc,
  evaluate,
  type Run,
} from './profile'
import { names, lessons, task, type Mode } from './missions'
import { Board, goal, message } from './board'
import { $, btn, ib, icon, fill, stars, toast, full } from './ui'
import { track, environment, fx, startAudio, volume, say } from './audio'
import { reports, output, modeName } from './reports'
const view = $('view'),
  overlay = $('overlay'),
  boot = $('boot')
let screen = 'boot',
  board: Board | undefined,
  run: Run,
  prior = 0,
  lastSave = 0,
  winTimer = 0,
  tab = '',
  busy = false
const L = () => db.lang
const line = (s: string) => '<p>' + s + '</p>'
const primary = (k: string, i: string, s: string) => btn(k, i, s, 'primary')
const fullButton = () => ib('full', 'Maximize', tr('ملء الشاشة', 'Fullscreen'))
const language = () => {
  document.documentElement.lang = L() ? 'en' : 'ar'
  document.documentElement.dir = L() ? 'ltr' : 'rtl'
}
const progress = () => Math.round((count() * 100) / 12)
function close() {
  overlay.innerHTML = ''
  tab = ''
  prior = performance.now()
}
function panel(content: string, title: string, wide = false, lock = false) {
  w.resetMove()
  overlay.innerHTML = `<div class="shade"><article role="dialog" aria-label="${title}" class="dialog ${wide ? 'wide' : ''}"><header class="bar"><h2>${title}</h2>${lock ? '' : ib('close', 'X', tr('إغلاق', 'Close'))}</header><div class="inside">${content}</div></article></div>`
  fill()
  gsap.from('.dialog', { y: 18, opacity: 0, duration: 0.2 })
}
function page(s: string) {
  close()
  screen = s
  document.body.dataset.page = s
  board?.destroy()
  board = undefined
  view.innerHTML = ''
  w.resetMove()
  clearTimeout(winTimer)
}
function home() {
  page('home')
  say(-1)
  w.showHome()
  w.outfit()
  track('lab')
  const p = user()
  view.innerHTML = `<div class="top bar"><button class="profile" data-do="profile"><i>${icon('UserRound')}</i><div><strong>${esc(p.name)}</strong><small>${rank()}</small></div><b dir="ltr">LV ${level()}</b></button>
 <div class="row controls" dir="ltr">${ib('settings', 'Settings', tr('الإعدادات', 'Settings'))}${ib('mute', db.mute ? 'VolumeX' : 'Volume2', tr('الصوت', 'Sound'))}${fullButton()}${btn('language', '', L() ? 'ع' : 'EN', 'ib')}</div></div>
 <div class="menuBody"><div class="brand"><div class="logo" dir="ltr"><b>ELECTRO</b><div><b>WORLD</b><em>3D</em></div></div>
 <h1><span></span>${tr('عالم الطاقة', 'Energy world')} <i>•</i> ${tr('مهمة إنقاذ المدينة', 'Save the city')}<span></span></h1>
 <div class="startBtns">${primary('story', 'Play', p.run || (count() > 0 && count() < 12) ? tr('متابعة المغامرة', 'Continue adventure') : count() === 12 ? tr('أعد المغامرة', 'Play again') : tr('ابدأ المغامرة', 'Start adventure'))}
 <div class="pair">${btn('map', 'Map', tr('خريطة المدينة', 'City map'))}${btn('modes', 'Gamepad2', tr('أنماط اللعب', 'Game modes'))}</div></div>
 </div><div class="robotStage"><div id="mascot"></div><div class="landing"><i></i></div><div class="tag" dir="ltr"><i></i> VOLT</div></div></div>
 <div class="dock">${btn('lab', 'FlaskConical', tr('المختبر الحر', 'Free lab'))}${btn('store', 'ShoppingBag', tr('المتجر', 'Shop'))}${btn('awards', 'Trophy', tr('الإنجازات', 'Awards'))}${btn('teacher', 'GraduationCap', tr('لوحة المعلم', 'Teacher'))}</div>
 <footer class="bar"><span class="row">${icon('Zap')}${tr('طاقة المدينة', 'City power')} <b>${progress()}%</b><progress value="${count()}" max="12"></progress></span><span class="row" dir="ltr">${icon('Coins')} ${p.coins} <b>·</b> ${p.xp} XP</span></footer>`
  fill()
}
function profile() {
  page('profile')
  w.showHome()
  const p = user()
  view.innerHTML = `<div class="chooser"><div id="avatar"></div><article class="dialog"><header class="bar"><h2>${tr('اختر مهندسك', 'Your engineer')}</h2>${ib('home', 'X', tr('إغلاق', 'Close'))}</header><div class="inside">
 <div class="row wrap">${db.players.map((a, i) => btn('switch-' + i, 'UserRound', esc(a.name), i === db.current ? 'active' : '')).join('')}</div>
 <input id="name" maxlength="30" value="${esc(p.name)}" aria-label="${tr('اسم اللاعب', 'Player name')}">
 <div class="pair">${btn('rename', 'Pencil', tr('تعديل الاسم', 'Rename'))}${btn('create', 'Plus', tr('لاعب جديد', 'Add player'))}</div>
 <p>${tr('أدخل اسمًا جديدًا ثم أضف لاعبًا لحفظ سجل منفصل.', 'Type a new name and add a player for a separate record.')}</p>
 <div class="pair">${[tr('برق', 'Bolt'), tr('وهج', 'Nova')].map((a, i) => btn('style-' + i, 'ShieldCheck', a, p.style === i ? 'active' : '')).join('')}</div>
 <br>${primary('home', 'Check', tr('تم', 'Done'))}</div></article></div>`
  w.outfit()
  fill()
}
const helpText = () =>
  line(
    tr(
      'تحرّك بعصا التحكم أو الأسهم أو WASD. اسحب لتدوير الكاميرا، واستخدم Shift للجري و E للتفاعل. يوجّهك زر الهدف نحو المحطة.',
      'Move with the stick, arrows or WASD. Drag to look around. Shift runs, E interacts. Use the target button for guidance.'
    )
  ) +
  line(
    tr(
      'المس طرفين بالتتابع أو اسحب من حلقة إلى أخرى. المس السلك لإزالته أو إصلاحه، وجسم القطعة لتغيير حالتها. زر الفحص يتيح تدوير القطعة بالسحب.',
      'Tap two posts or drag between them. Touch a lead to remove or repair it. Tap a component to change it. Inspect lets you rotate it.'
    )
  ) +
  line(
    tr(
      'الحسابات معاينة فورية. عند الاختبار قد يتلف مصباح أو مصهر في المحاكاة. استبدله بلمسه بعد تصحيح المسار. الرقم الثاني في عداد الأسلاك هو الهدف المثالي.',
      'Readings are live previews. Testing can blow a lamp or fuse. Fix the circuit and tap to replace. The second wire count is the target.'
    )
  ) +
  line(
    tr(
      'للمحاكاة فقط بجهد أقصاه ١٢ فولت للمصدر. لا تجرّب التوصيلات على كهرباء المنزل.',
      'Virtual sources up to 12 V only. Never attempt these connections with household power.'
    )
  )
function settings() {
  const choice = (key: 'grade' | 'diff' | 'quality', labels: string[]) =>
    '<div class="triple">' +
    labels
      .map((s, i) => {
        const v = key === 'quality' ? ['auto', 'low', 'high'][i] : i
        return btn('pref-' + key + '-' + v, '', s, db[key] === v ? 'active' : '')
      })
      .join('') +
    '</div>'
  panel(
    line(tr('الصعوبة', 'Difficulty')) +
      choice('diff', [tr('مبتدئ', 'Beginner'), tr('متقدم', 'Advanced'), tr('محترف', 'Pro')]) +
      line(
        tr(
          'الأسلاك في القصة • حرّة، سلكان إضافيان، أو العدد الأمثل فقط.',
          'Story wires • unrestricted, two spare, or minimum only.'
        )
      ) +
      line(tr('المحتوى التعليمي', 'School level')) +
      choice('grade', [tr('ابتدائي', 'Primary'), tr('متوسط', 'Middle'), tr('ثانوي', 'High')]) +
      line(tr('الرسومات', 'Graphics')) +
      choice('quality', [tr('تلقائي', 'Auto'), tr('خفيفة', 'Low'), tr('عالية', 'High')]) +
      `<label>${tr('حساسية الكاميرا', 'Look sensitivity')}<input type="range" id="sens" min=".25" max="2.5" step=".05" value="${db.sens}"></label><label>${tr('مستوى الصوت', 'Volume')}<input id="vol" type="range" min="0" max="1" step=".05" value="${db.volume}"></label><label>${tr('أصوات الآلات في الخلفية', 'Machine ambience')}<input id="ambience" type="range" min="0" max="1" step=".05" value="${db.ambience}"></label><div class="row wrap">${btn('mute', db.mute ? 'VolumeX' : 'Volume2', tr('الصوت', 'Audio'), db.mute ? '' : 'active')}${btn('voice', 'Bot', 'VOLT', db.voice ? 'active' : '')}${fullButton()}${btn('help', 'CircleHelp', tr('التعليمات', 'Help'))}</div><small>${tr('يتغير مستوى التحدي مع المهمة التالية. التعليق الصوتي بالعربية.', 'Difficulty applies to new missions. Arabic voice prompts.')}</small>`,
    tr('الإعدادات', 'Settings')
  )
  tab = 'settings'
  $('vol').oninput = (e) => {
    db.volume = +(e.target as HTMLInputElement).value
    volume()
    save()
  }
  $('ambience').oninput = (e) => {
    db.ambience = +(e.target as HTMLInputElement).value
    volume()
    save()
  }
  $('sens').oninput = (e) => {
    db.sens = +(e.target as HTMLInputElement).value
    save()
  }
}
function map(mode: Mode = 'story') {
  const levels = names
    .map((n, i) => {
      if (mode === 'pro' && ![6, 7, 9, 10, 11].includes(i)) return ''
      const a = best(user(), i + 1),
        locked = mode === 'story' && i > count()
      return (
        '<button class="stage ' +
        (a ? 'done' : '') +
        '" ' +
        (locked ? 'disabled' : 'data-do="level-' + mode + '-' + (i + 1) + '"') +
        '><b>' +
        String(i + 1).padStart(2, '0') +
        '</b><span>' +
        n[L()] +
        '</span>' +
        (locked ? icon('Lock') : a ? stars(a.stars) : icon('Zap')) +
        '</button>'
      )
    })
    .join('')
  panel(
    '<div class="banner mapBanner"><h2>' +
      modeName(mode) +
      '</h2>' +
      line(
        mode === 'story'
          ? progress() + '% · ' + tr('الطاقة المستعادة', 'Power restored')
          : mode === 'pro'
            ? tr('تحديات متقدمة بالعدد الأدنى من الأسلاك', 'Advanced tasks with limited wires')
            : tr('أنجز قبل انتهاء العد التنازلي', 'Finish before the countdown ends')
      ) +
      '</div><div class="grid stages">' +
      levels +
      '</div>',
    tr('خريطة المدينة', 'City map'),
    true
  )
}
function modes() {
  const options = [
    ['story', 'Map', tr('استعد طاقة ١٢ موقعًا', 'Restore all twelve sites')],
    ['lab', 'FlaskConical', tr('صمّم دائرة واحفظها', 'Build and save a circuit')],
    ['race', 'Timer', tr('تحدَّ العد التنازلي', 'Beat the clock')],
    ['fault', 'Wrench', tr('شخّص قطعًا عشوائيًا', 'Trace a random break')],
    ['pro', 'Cpu', tr('أنجز بأقل عدد أسلاك', 'Limited wire supply')],
  ]
  panel(
    '<div class="banner labBanner"></div><div class="list">' +
      options
        .map(([k, i, d]) => btn(k, i, modeName(k) + '<small>' + d + '</small>', '', modeName(k)))
        .join('') +
      (count() === 12
        ? btn('bonus', 'Sparkles', tr('تحدي النخبة • ٩٠ ثانية', 'Elite • 90 seconds'))
        : '') +
      '</div>',
    tr('أنماط اللعب', 'Game modes')
  )
}
function shop() {
  const p = user()
  panel(
    '<div class="row">' +
      icon('Coins') +
      p.coins +
      ' · ' +
      tr('عملات داخل اللعبة', 'Game coins') +
      '</div><div class="list">' +
      suits
        .map(
          (c, i) =>
            '<button data-do="buy-' +
            i +
            '"><i style="background:' +
            c +
            '"></i>' +
            [
              tr('سماوي', 'Cyan'),
              tr('ذهبي', 'Gold'),
              tr('بنفسجي', 'Violet'),
              tr('زمردي', 'Emerald'),
              tr('قرمزي', 'Crimson'),
            ][i] +
            '<b>' +
            (i === p.outfit ? '✓' : p.owned.includes(i) ? tr('ارتداء', 'Wear') : i * 30 + ' ◈') +
            '</b></button>'
        )
        .join('') +
      '</div><div class="list">' +
      [tr('حذاء الجري السريع', 'Sprint boots'), tr('ماسح تلقائي للدوائر', 'Auto circuit scanner')]
        .map((n, i) =>
          btn(
            'gear-' + (i + 11),
            i ? 'ScanLine' : 'Footprints',
            n + ' · ' + (p.owned.includes(i + 11) ? '✓' : '50 ◈')
          )
        )
        .join('') +
      '</div>' +
      btn('profile', 'UserRound', tr('معاينة الشخصية', 'View character')),
    tr('البدلات والمعدات', 'Suits & equipment')
  )
}
function awards() {
  const p = user(),
    cleared = count()
  panel(
    '<div class="banner winBanner"><strong>' +
      rank() +
      '</strong><p>' +
      p.xp +
      ' XP · ' +
      cleared +
      ' / 12</p></div><div class="grid badges">' +
      ranks
        .map(
          (v, i) =>
            '<div class="' +
            (level() > i ? 'active' : '') +
            '">' +
            icon(level() > i ? 'Medal' : 'Lock') +
            ' ' +
            v[L()] +
            '</div>'
        )
        .join('') +
      '</div>' +
      line(
        p.secret
          ? tr('اكتشفت شريحة VOLT السرية', 'VOLT chip found')
          : tr(
              'مهمة سرية • قُد VOLT إلى الحجرة الضيقة شرق المختبر. استخدم الأشعة لرؤية النقطة الوردية.',
              'Secret quest • fly VOLT into the narrow bay east of the lab. Scan for the pink dot.'
            )
      ) +
      line(
        tr(
          'قطع مخفية • استخدم الأشعة قرب الشارع والحي والمستشفى. اجمع القطع البنفسجية.',
          'Hidden parts • Scan near the avenue, homes and hospital for purple pickups.'
        ) +
          ' ' +
          p.owned.filter((x) => x >= 20).length +
          '/3'
      ) +
      line(tr('أفضل النتائج', 'Best results')) +
      names
        .map((v, i) => {
          const a = best(p, i + 1)
          return a
            ? '<div class="bar">' +
                v[L()] +
                stars(a.stars) +
                ' <b>' +
                a.score +
                ' · ' +
                fmt(a.time) +
                '</b></div>'
            : ''
        })
        .join('') +
      btn('certificate', 'Award', tr('شهادة إنجاز', 'Certificate')),
    tr('الإنجازات', 'Achievements'),
    true
  )
}
function pause() {
  panel(
    '<div class="list">' +
      primary('close', 'Play', tr('متابعة', 'Resume')) +
      btn('settings', 'Settings', tr('الإعدادات', 'Settings')) +
      btn('help', 'CircleHelp', tr('طريقة اللعب', 'How to play')) +
      (screen === 'walk'
        ? btn('warp', 'LocateFixed', tr('العودة إلى نقطة البداية', 'Return to spawn'))
        : '') +
      (!board?.lab ? btn('retry', 'RotateCcw', tr('إعادة المرحلة', 'Restart mission')) : '') +
      btn('home', 'Home', tr('القائمة الرئيسية', 'Home')) +
      '</div>',
    tr('توقف مؤقت', 'Paused')
  )
}
function hud() {
  page('walk')
  track(environment(run.mode, run.q.id))
  const r = run,
    q = r.q
  view.innerHTML = `<div id="look"></div><div class="hudTop bar"><div class="row">${ib('pause', 'Pause', tr('إيقاف مؤقت', 'Pause'))}<div class="mission"><small class="kicker">SECTOR ${String(q.id).padStart(2, '0')} / 12</small><h3>${names[q.id - 1][L()]}</h3><b id="clock"></b></div></div>
 <button class="radar" data-do="map" aria-label="${tr('الخريطة', 'Map')}"><canvas id="radar" width="256" height="196"></canvas></button></div>
 <div id="beacon"></div>
 <div class="hudTools">${ib('camera', 'Camera', tr('المنظور', 'View'))}${ib('drone', 'Bot', 'VOLT')}${ib('scan', 'ScanLine', tr('الأشعة', 'Scan'))}${ib('bag', 'Backpack', tr('حقيبة الأدوات', 'Bag'))}${ib('run', 'Footprints', tr('جري', 'Run'))}</div>
 <div class="stick" id="stick"><i></i></div><button data-do="use" class="use primary">${icon('Hand')}<span id="use">${tr('تفاعل', 'Act')}</span></button>
 <button class="quest" data-do="brief"><img src="./art4.webp" alt=""><span id="brief"></span></button>`
  fill()
  brief()
  controls()
}
function brief() {
  if ($('brief'))
    $('brief').textContent = run.cross
      ? tr('الجسر يعمل! اعبر إلى العلامة.', 'Bridge ready! Cross to the marker.')
      : run.q.id === 1 && run.got.length < 3
        ? tr('اجمع أدوات المختبر', 'Collect lab parts') + ' ' + run.got.length + '/3'
        : tr('اقترب من لوحة التحكم لبدء الإصلاح.', 'Reach the console to start repairs.')
}
function controls() {
  const pad = $('stick'),
    look = $('look')
  let prevX = 0,
    prevY = 0
  look.onpointerdown = (e) => {
    look.setPointerCapture(e.pointerId)
    prevX = e.clientX
    prevY = e.clientY
  }
  look.onpointermove = (e) => {
    if (look.hasPointerCapture(e.pointerId)) {
      w.rotate(e.clientX - prevX, e.clientY - prevY)
      prevX = e.clientX
      prevY = e.clientY
    }
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId)
    move(e)
  }
  function move(e: PointerEvent) {
    if (!pad.hasPointerCapture(e.pointerId)) return
    const b = pad.getBoundingClientRect(),
      x = e.clientX - b.x - b.width / 2,
      y = e.clientY - b.y - b.height / 2,
      f = Math.max(b.width * 0.38, Math.hypot(x, y))
    w.stick.x = x / f
    w.stick.y = y / f
    ;(pad.firstElementChild as HTMLElement).style.transform =
      'translate(' + (x / f) * 31 + 'px,' + (y / f) * 31 + 'px)'
  }
  pad.onpointermove = move
  pad.onlostpointercapture = () => {
    w.stick.x = w.stick.y = 0
    ;(pad.firstElementChild as HTMLElement).style.transform = ''
  }
}
function openBoard() {
  page('board')
  track(environment(run.mode, run.q.id, true))
  board = new Board(run, success, panel, close)
  if (!board.lab) say(run.q.target ? 8 : run.q.id)
}
async function begin(mode: Mode, id: number, resume = false, bonus = false) {
  if (busy) return
  busy = true
  try {
    const p = user()
    run =
      resume && p.run
        ? p.run
        : {
            mode,
            q: mode === 'lab' && p.lab ? p.lab : task(id),
            tries: 0,
            seconds: 0,
            hints: 0,
            errors: [],
            got: [],
            cross: false,
            diff: db.diff,
            limit: bonus ? 90 : mode === 'race' ? [200, 135, 80][db.diff] : 0,
            bonus,
          }
    if (p.owned.includes(12) && !resume && ![2, 9].includes(id)) run.q.scan = true
    if (mode === 'story') p.run = run
    save()
    if (mode !== 'story') {
      openBoard()
      return
    }
    page('loading')
    view.innerHTML =
      '<div class="loading"><img src="./icon.svg"><p>' +
      names[id - 1][L()] +
      '</p><progress></progress></div>'
    await w.loadCity()
    w.startWorld(run)
    hud()
    say(id === 1 ? 0 : run.q.target ? 8 : id)
  } catch (err) {
    console.error(err)
    home()
    toast(tr('تعذّر تحميل المرحلة. أعد المحاولة.', 'Load failed. Please retry.'))
  } finally {
    busy = false
  }
}
function use() {
  const result = w.action(run)
  if (result === 'finish') success()
  else if (result === 'board') openBoard()
  else brief()
}
function success() {
  if (run.mode === 'story' && run.q.id === 4 && !run.cross) {
    run.cross = true
    save()
    fx('win')
    hud()
    return
  }
  const p = user(),
    r = evaluate(run),
    id = r.id,
    story = r.mode === 'story',
    final = story && id === 12
  page('won')
  track(environment(run.mode, id))
  if (story) {
    p.run = null
    w.celebrate(final)
    view.innerHTML =
      '<div class="cinema"><strong>' +
      (final ? tr('عادت الطاقة إلى المدينة', 'Power restored') : names[id - 1][L()]) +
      '</strong></div>'
  }
  p.records.push(r)
  p.xp += 40 * r.stars
  p.coins += 10 * r.stars + (run.bonus ? 50 : 0)
  save()
  fx(id === 10 ? 'train' : 'win')
  say(14)
  const skill = lessons[id - 1],
    corrections = [...new Set(r.errors)].map(message)
  const detail =
    db.grade === 0
      ? skill[L()] + ' • ' + skill[4 + L()]
      : skill[4 + L()] + (db.grade === 2 ? '  P = VI   ·   V = IR' : '')
  const note = corrections.length
    ? corrections.map((x) => x.split(/[.!]/)[0]).join(' • ')
    : tr('اجتزت الاختبار دون أخطاء.', 'No incorrect tests.')
  const show = () => {
    const resultTitle = final
      ? tr('عادت الطاقة إلى المدينة!', 'The city is alive!')
      : tr('تمت المهمة', 'Mission complete')
    panel(
      `<div class="result"><div class="banner winBanner">${stars(r.stars)}<h2>${names[id - 1][L()]}</h2><b dir="ltr">+${40 * r.stars} XP · +${10 * r.stars + (run.bonus ? 50 : 0)} ◈</b></div>
 <div class="bar"><strong>${skill[L()]} · ${r.mastery}%</strong><b>${fmt(r.time)} · ${tr('الاختبارات', 'Tests')} ${r.tries}</b></div>
 <p>${detail}</p><small>${tr('الأخطاء المصحّحة', 'Corrected errors')}</small><p>${note}</p><small>${tr('لتحسين أدائك', 'For next time')}</small><p>${skill[6 + L()]}</p>
 <div class="row wrap">${story && !final ? primary('next', 'Play', tr('المرحلة التالية', 'Next mission')) : final ? primary('bonus', 'Sparkles', tr('تحدّي النخبة', 'Elite challenge')) : ''}${btn('retry', 'RotateCcw', tr('إعادة', 'Retry'))}${btn('home', 'Home', tr('الرئيسية', 'Home'))}${btn('certificate', 'Award', tr('شهادة', 'Certificate'))}</div></div>`,
      resultTitle,
      false,
      true
    )
    tab = 'won'
  }
  if (story) winTimer = window.setTimeout(show, final ? 6400 : 2200)
  else show()
}
function retry() {
  begin(run.mode, run.q.id, false, run.bonus)
}
function dispatch(cmd: string) {
  const [k, a, v] = cmd.split('-'),
    p = user()
  switch (k) {
    case 'home':
      home()
      return
    case 'story':
      begin('story', p.run?.q.id ?? (count() % 12) + 1, !!p.run)
      return
    case 'level':
      begin(a as Mode, +v)
      return
    case 'map':
      map()
      return
    case 'lab':
      begin('lab', 0)
      return
    case 'race':
    case 'pro':
      map(k)
      return
    case 'bonus':
      if (count() === 12) begin('pro', 12, false, true)
      return
    case 'fault':
      begin('fault', 9)
      return
    case 'retry':
      retry()
      return
    case 'next':
      begin('story', run.q.id + 1)
      return
    case 'modes':
      modes()
      return
    case 'pause':
      pause()
      return
    case 'settings':
      settings()
      return
    case 'warp':
      w.warp()
      hud()
      return
    case 'close':
      close()
      return
    case 'closeBoard':
      run.mode === 'story' ? hud() : home()
      return
    case 'help':
      panel(helpText(), tr('دليل المهندس', 'Engineer guide'))
      return
    case 'teacher':
      panel(reports(), tr('لوحة المعلم', 'Teacher dashboard'), true)
      return
    case 'csv':
    case 'report':
    case 'certificate':
      output(k)
      return
    case 'language':
      db.lang = 1 - db.lang
      save()
      language()
      home()
      return
    case 'full':
      full()
      return
    case 'mute':
      db.mute = !db.mute
      volume()
      save()
      tab === 'settings' ? settings() : home()
      return
    case 'voice':
      db.voice = !db.voice
      save()
      say(0)
      settings()
      return
    case 'pref':
      if (a === 'quality') {
        db.quality = v
        w.quality()
      } else if (a === 'diff') db.diff = +v
      else db.grade = +v
      save()
      settings()
      return
    case 'awards':
      awards()
      return
    case 'store':
      shop()
      return
    case 'gear':
      if (p.owned.includes(+a)) {
        toast(tr('المعدة مفعلة', 'Equipment active'))
        return
      }
      if (p.coins < 50) {
        toast(tr('اجمع المزيد من العملات', 'Earn more coins first'))
        return
      }
      p.owned.push(+a)
      p.coins -= 50
      save()
      shop()
      return
    case 'buy':
      if (!p.owned.includes(+a)) {
        if (p.coins < +a * 30) {
          toast(tr('اجمع المزيد من العملات', 'Earn more coins first'))
          return
        }
        p.coins -= +a * 30
        p.owned.push(+a)
      }
      p.outfit = +a
      w.outfit()
      save()
      shop()
      return
    case 'profile':
      profile()
      return
    case 'style':
      p.style = +a
      save()
      profile()
      return
    case 'switch':
      db.current = +a
      save()
      profile()
      return
    case 'rename':
    case 'create': {
      const name = $<HTMLInputElement>('name').value.trim()
      if (!name || db.players.some((x) => x.name === name)) {
        toast(tr('اكتب اسمًا جديدًا', 'Enter a new name'))
        return
      }
      if (k === 'create') db.current = db.players.push(player(name)) - 1
      else p.name = name
      save()
      profile()
      return
    }
    case 'camera':
    case 'scan':
    case 'run':
    case 'drone':
      if (k === 'drone' || k === 'scan') fx('pick')
      w.toggle(k)
      document.querySelector('[data-do="' + k + '"]')?.classList.toggle('active')
      return
    case 'use':
      use()
      return
    case 'brief':
    case 'bag':
      panel(
        line(goal(run)) +
          line(
            tr(
              'مهمة جانبية • اجمع القطع البنفسجية بالأشعة قرب المواقع ٢ و٦ و١١.',
              'Side quest • Scan for purple pickups near sites 2, 6 and 11.'
            ) +
              ' ' +
              p.owned.filter((x) => x >= 20).length +
              '/3'
          ) +
          line(
            run.q.id === 1
              ? w.pickupNames.map((x, i) => (run.got.includes(i) ? '✓ ' : '○ ') + x[L()]).join(' · ')
              : lessons[run.q.id - 1][L()]
          ) +
          helpText(),
        names[run.q.id - 1][L()]
      )
      return
    default:
      board?.do(cmd)
  }
}
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-do]')
  if (!b || busy) return
  startAudio()
  fx()
  dispatch(b.dataset.do!)
})
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape') {
    if (overlay.childElementCount) {
      if (!['won', 'time'].includes(tab)) close()
    } else if (['walk', 'board'].includes(screen)) pause()
    else if (screen === 'profile') home()
    return
  }
  if (overlay.childElementCount || screen !== 'walk') return
  w.keys.add(e.code)
  if (!e.repeat) {
    if (e.code === 'KeyE') use()
    if (e.code === 'KeyC') dispatch('camera')
    if (e.code === 'KeyV') dispatch('drone')
  }
})
window.addEventListener('keyup', (e) => w.keys.delete(e.code))
window.addEventListener('blur', w.resetMove)
document.addEventListener('visibilitychange', () => {
  volume()
  prior = performance.now()
  w.resetMove()
  save()
})
window.addEventListener('resize', () => {
  w.resize()
  board?.layout()
})
function frame(ms: number) {
  const dt = Math.max(0, (ms - prior) * 0.001),
    t = ms * 0.001
  prior = ms
  requestAnimationFrame(frame)
  if (document.hidden || overlay.childElementCount) return
  if (screen === 'walk' || screen === 'board') {
    run.seconds += Math.min(dt, 2)
    if (t - lastSave > 4) {
      save()
      lastSave = t
    }
    if ($('clock'))
      $('clock').textContent = fmt(Math.max(0, run.limit ? run.limit - run.seconds : run.seconds))
    if (run.limit && run.seconds >= run.limit) {
      panel(
        primary('retry', 'RotateCcw', tr('أعد المحاولة', 'Try again')) +
          btn('home', 'Home', tr('القائمة', 'Menu')),
        tr('انتهى الوقت', 'Time up'),
        false,
        true
      )
      fx('fail')
      tab = 'time'
      return
    }
  }
  if (screen === 'board') board?.frame(t)
  else if (screen === 'walk' || (screen === 'won' && run.mode === 'story'))
    w.world(run, t, Math.min(0.32, dt))
  else if (screen === 'home' || screen === 'profile') w.cover(t, screen === 'profile')
}
async function bootGame() {
  language()
  try {
    await w.init()
    home()
    boot.remove()
    requestAnimationFrame(frame)
    gsap.from('.brand', { opacity: 0, y: 26, duration: 0.8, ease: 'power3.out' })
    if (import.meta.env.PROD && 'serviceWorker' in navigator)
      navigator.serviceWorker.register('./sw.js').catch(() => {})
  } catch (err) {
    console.error(err)
    boot.innerHTML =
      '<h2>' +
      tr('تعذّر بدء العرض ثلاثي الأبعاد', '3D rendering unavailable') +
      '</h2>' +
      line(
        tr(
          'استخدم متصفحًا يدعم WebGL 2 وتأكد من تحميل ملفات اللعبة.',
          'Use a WebGL 2 browser and check game resources.'
        )
      ) +
      '<button id="retryBoot">' +
      tr('إعادة المحاولة', 'Reload') +
      '</button>'
    $('retryBoot').onclick = () => location.reload()
  }
}
bootGame()
