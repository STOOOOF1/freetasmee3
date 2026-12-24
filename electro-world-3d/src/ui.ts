import {
  createIcons,
  Zap,
  Settings,
  Volume2,
  VolumeX,
  Maximize,
  Languages,
  Play,
  Map,
  Trophy,
  FlaskConical,
  ShoppingBag,
  GraduationCap,
  CircuitBoard,
  CircleUserRound,
  Coins,
  Star,
  ShieldCheck,
  Radio,
  Timer,
  Wrench,
  Cpu,
  Sparkles,
  X,
  RotateCcw,
  Home,
  Check,
  ChevronDown,
  Plus,
  Minus,
  Menu,
  Move3d,
  Camera,
  ScanLine,
  Bot,
  Footprints,
  Backpack,
  Hand,
  Printer,
  Download,
  Medal,
  Award,
  Lock,
  Lightbulb,
  Gauge,
  Undo2,
  Trash2,
  Activity,
  Eye,
  Move,
  BatteryFull,
  Cable,
  Power,
  Info,
  MousePointer2,
  MapPin,
  Compass,
  Save,
  RadioTower,
  BookOpen,
  Layers,
  Pause,
  UserRound,
  Crosshair,
  Pencil,
  Gem,
  Gamepad2,
  SlidersHorizontal,
  Mouse,
  Target,
  LocateFixed,
  Repeat2,
  CircleHelp,
} from 'lucide'
import { esc, tr } from './profile'
const icons = {
  Zap,
  Settings,
  Volume2,
  VolumeX,
  Maximize,
  Languages,
  Play,
  Map,
  Trophy,
  FlaskConical,
  ShoppingBag,
  GraduationCap,
  CircuitBoard,
  CircleUserRound,
  Coins,
  Star,
  ShieldCheck,
  Radio,
  Timer,
  Wrench,
  Cpu,
  Sparkles,
  X,
  RotateCcw,
  Home,
  Check,
  ChevronDown,
  Plus,
  Minus,
  Menu,
  Move3d,
  Camera,
  ScanLine,
  Bot,
  Footprints,
  Backpack,
  Hand,
  Printer,
  Download,
  Medal,
  Award,
  Lock,
  Lightbulb,
  Gauge,
  Undo2,
  Trash2,
  Activity,
  Eye,
  Move,
  BatteryFull,
  Cable,
  Power,
  Info,
  MousePointer2,
  MapPin,
  Compass,
  Save,
  RadioTower,
  BookOpen,
  Layers,
  Pause,
  UserRound,
  Crosshair,
  Pencil,
  Gem,
  Gamepad2,
  SlidersHorizontal,
  Mouse,
  Target,
  LocateFixed,
  Repeat2,
  CircleHelp,
}
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const icon = (name: string) =>
  '<i data-lucide="' + name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase() + '"></i>'
export const btn = (id: string, ic: string, label = '', cls = '', title = label) =>
  '<button type="button" data-do="' +
  id +
  '" class="' +
  cls +
  '" aria-label="' +
  esc(title) +
  '" title="' +
  esc(title) +
  '">' +
  (ic ? icon(ic) : '') +
  (label ? '<span>' + label + '</span>' : '') +
  '</button>'
export const ib = (id: string, ic: string, title: string, cls = '') =>
  btn(id, ic, '', 'ib ' + cls, title)
export const fill = () => createIcons({ icons, attrs: { 'stroke-width': 1.9, 'aria-hidden': 'true' } })
export const stars = (n: number) =>
  '<span class="stars" dir="ltr">' + '★'.repeat(n) + '<i>' + '★'.repeat(3 - n) + '</i></span>'
let timer: number
export function toast(text: string) {
  $('toast').textContent = text
  $('toast').classList.add('on')
  clearTimeout(timer)
  timer = window.setTimeout(() => $('toast').classList.remove('on'), 3300)
}
export function full() {
  if (document.fullscreenElement) document.exitFullscreen()
  else if (document.documentElement.requestFullscreen)
    document.documentElement
      .requestFullscreen()
      .catch(() => toast(tr('ملء الشاشة غير متاح', 'Fullscreen unavailable')))
  else toast(tr('أضف اللعبة إلى الشاشة الرئيسية لملء الشاشة', 'Add to Home Screen for full screen'))
}
