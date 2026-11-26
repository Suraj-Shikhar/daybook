// Daybook home-screen widget for Scriptable (free on the App Store, iPhone & iPad).
// Setup: paste this into a new Scriptable script named "Daybook", add a Scriptable widget
// to your Home Screen, long-press it → Edit Widget → Script: Daybook, Parameter: your widget key
// (Daybook → Settings → Home-screen widget). The key stays on your device; this file has no secrets.

const FEED = 'https://wctxruiicegimmdnjpmf.supabase.co/functions/v1/widget'
const APP = 'https://daybook-sage-tau.vercel.app'

const key = (args.widgetParameter || '').trim()
const size = config.widgetFamily || 'medium'

const colors = {
  bg: Color.dynamic(new Color('#ffffff'), new Color('#18181b')),
  text: Color.dynamic(new Color('#18181b'), new Color('#ececee')),
  muted: Color.dynamic(new Color('#6f6f78'), new Color('#9a9aa3')),
  accent: Color.dynamic(new Color('#2f6bff'), new Color('#6c95ff')),
  danger: Color.dynamic(new Color('#d93a32'), new Color('#f0625b')),
  ok: new Color('#1f9d55'),
  track: Color.dynamic(new Color('#ececef'), new Color('#2a2a2e')),
}

const widget = new ListWidget()
widget.backgroundColor = colors.bg
widget.setPadding(14, 14, 14, 14)
widget.url = `${APP}/?tab=tasks`
widget.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000)

if (!key) {
  message('Add your Daybook widget key', 'Long-press → Edit Widget → Parameter')
} else {
  try {
    const request = new Request(FEED)
    request.headers = { 'x-widget-key': key }
    const data = await request.loadJSON()
    if (data.error) message('Daybook', data.error)
    else render(data)
  } catch (error) {
    message('Daybook', 'Couldn’t load — check your connection')
  }
}

if (config.runsInWidget) Script.setWidget(widget)
else await widget.presentMedium()
Script.complete()

function render(data) {
  const header = widget.addStack()
  header.centerAlignContent()
  const title = header.addText('DAYBOOK')
  title.font = Font.semiboldSystemFont(10)
  title.textColor = colors.accent
  header.addSpacer()
  if (data.doneToday > 0) {
    const done = header.addText(`${data.doneToday} done`)
    done.font = Font.systemFont(10)
    done.textColor = colors.muted
  }

  widget.addSpacer(4)
  const count = widget.addText(data.remaining === 0 ? 'All done ✓' : `${data.remaining} left today`)
  count.font = Font.boldSystemFont(size === 'small' ? 18 : 20)
  count.textColor = data.remaining === 0 ? colors.ok : colors.text

  const taskLimit = { small: 3, medium: 3, large: 7 }[size] ?? 3
  if (data.tasks.length > 0) widget.addSpacer(6)
  for (const task of data.tasks.slice(0, taskLimit)) {
    const line = widget.addText(`${task.overdue ? '!' : '○'}  ${task.title}`)
    line.font = Font.systemFont(12)
    line.textColor = task.overdue ? colors.danger : colors.text
    line.lineLimit = 1
  }

  const skillLimit = { small: 0, medium: 1, large: 4 }[size] ?? 1
  const skills = data.skills.slice(0, skillLimit)
  if (skills.length > 0) {
    widget.addSpacer()
    for (const skill of skills) addSkill(skill)
  } else {
    widget.addSpacer()
  }
}

function addSkill(skill) {
  const row = widget.addStack()
  const name = row.addText(skill.name)
  name.font = Font.systemFont(11)
  name.textColor = colors.muted
  name.lineLimit = 1
  row.addSpacer()
  const hours = row.addText(`${skill.done}/${skill.target} h`)
  hours.font = Font.systemFont(11)
  hours.textColor = colors.muted

  widget.addSpacer(3)
  const width = size === 'small' ? 120 : 290
  const ratio = Math.min(1, skill.done / skill.target)
  const bar = new DrawContext()
  bar.size = new Size(width, 5)
  bar.opaque = false
  bar.respectScreenScale = true
  bar.setFillColor(colors.track)
  bar.fillPath(roundedRect(0, width))
  if (ratio > 0) {
    bar.setFillColor(ratio >= 1 ? colors.ok : colors.accent)
    bar.fillPath(roundedRect(0, Math.max(5, width * ratio)))
  }
  widget.addImage(bar.getImage()).imageSize = new Size(width, 5)
  widget.addSpacer(5)
}

function roundedRect(x, w) {
  const path = new Path()
  path.addRoundedRect(new Rect(x, 0, w, 5), 2.5, 2.5)
  return path
}

function message(title, detail) {
  const t = widget.addText(title)
  t.font = Font.boldSystemFont(14)
  t.textColor = colors.text
  widget.addSpacer(4)
  const d = widget.addText(detail)
  d.font = Font.systemFont(11)
  d.textColor = colors.muted
}
