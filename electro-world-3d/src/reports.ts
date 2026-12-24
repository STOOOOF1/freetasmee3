import { db, user, tr, fmt, esc, count, type Player } from './profile'
import { lessons, names } from './missions'
import { btn, $, toast } from './ui'
export const modeName = (k: string) =>
  ({
    story: tr('القصة', 'Story'),
    lab: tr('المختبر', 'Lab'),
    race: tr('سباق الزمن', 'Time trial'),
    fault: tr('اكتشاف الأعطال', 'Fault finder'),
    pro: tr('المهندس المحترف', 'Expert'),
  })[k]!
const heads = () => [
  tr('اللاعب', 'Player'),
  tr('المرحلة', 'Mission'),
  tr('المهارة', 'Skill'),
  tr('النمط', 'Mode'),
  tr('الإتقان', 'Mastery'),
  tr('الزمن', 'Time'),
  tr('المحاولات', 'Tests'),
  tr('النجوم', 'Stars'),
  tr('النقاط', 'Score'),
  tr('التاريخ', 'Date'),
]
function data(p: Player) {
  return p.records
    .map((r) =>
      [
        p.name,
        names[r.id - 1][db.lang],
        lessons[r.id - 1][db.lang],
        modeName(r.mode),
        r.mastery + '%',
        fmt(r.time),
        r.tries,
        r.stars,
        r.score,
        r.date.slice(0, 10),
      ].map(String)
    )
    .reverse()
}
function summary(p: Player) {
  const rows = p.records
  const skills = lessons
    .map((l, i) => ({ name: l[db.lang], v: rows.filter((r) => r.id === i + 1).at(-1)?.mastery }))
    .filter((o) => o.v !== undefined)
  const weak = skills.filter((s) => s.v! < 85).map((s) => s.name)
  return (
    '<div class="summary"><strong>' +
    esc(p.name) +
    '</strong> · ' +
    count(p) +
    '/12 · ' +
    tr('متوسط الإتقان', 'Average mastery') +
    ' ' +
    (skills.length ? Math.round(skills.reduce((a, b) => a + b.v!, 0) / skills.length) + '%' : '—') +
    '<p>' +
    tr('مهارات للتعزيز', 'Needs review') +
    ' — ' +
    (weak.join('، ') || tr('لا توجد في النتائج المسجلة', 'None recorded')) +
    '</p></div>'
  )
}
const table = (rows: string[][]) =>
  '<div class="scroll"><table><thead><tr>' +
  heads()
    .map((s) => '<th>' + s + '</th>')
    .join('') +
  '</tr></thead><tbody>' +
  rows.map((r) => '<tr>' + r.map((s) => '<td>' + esc(s) + '</td>').join('') + '</tr>').join('') +
  '</tbody></table></div>'
export function reports() {
  return (
    '<p>' +
    tr(
      'نتائج ملفات اللاعبين في هذا المتصفح فقط. لا توجد مزامنة. يعتمد المتوسط على آخر إنجاز لكل مهارة، وتظهر المهارات دون ٨٥٪ للمراجعة.',
      'Local browser profiles only. No sync. The average uses the latest completion per skill. Scores below 85% are flagged.'
    ) +
    '</p><div class="row wrap">' +
    btn('csv', 'Download', 'CSV') +
    btn('report', 'Printer', tr('تقرير A4', 'A4 report')) +
    btn('certificate', 'Award', tr('شهادة اللاعب الحالي', 'Current certificate')) +
    '</div>' +
    db.players.map(summary).join('') +
    table(db.players.flatMap(data))
  )
}
export function output(k: string) {
  const rows = db.players.flatMap(data)
  if (k === 'csv') {
    const csv = [heads(), ...rows]
      .map((row) =>
        row.map((s) => '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"').join(',')
      )
      .join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    a.download = 'ElectroWorld.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 3000)
    return
  }
  const p = user()
  if (k === 'certificate' && !p.records.length) {
    toast(tr('أنجز مهمة لاستحقاق الشهادة', 'Complete a mission first'))
    return
  }
  $('paper').innerHTML =
    k === 'certificate'
      ? `<div class="certificate"><img width="94" src="./icon.svg"><h3>ELECTRO WORLD 3D</h3><h1>${tr('شهادة إنجاز', 'Certificate of achievement')}</h1><p>${tr('تُمنح هذه الشهادة إلى', 'Awarded to')}</p><h2>${esc(p.name)}</h2><p>${tr('لإتمام مهمة', 'For completing')} «${names[p.records.at(-1)!.id - 1][db.lang]}»</p><p>${tr('المراحل المنجزة في القصة', 'Story progress')} · ${count(p)} / 12</p><p>${new Date().toLocaleDateString(db.lang ? 'en-GB' : 'ar-SA-u-ca-gregory')}</p><br><p>${tr('توقيع المعلّم', 'Teacher signature')}  __________________</p></div>`
      : '<h2>' +
        tr('تقرير إتقان مهارات الكهرباء', 'Electricity skills report') +
        '</h2>' +
        db.players.map(summary).join('') +
        table(rows)
  window.print()
}
