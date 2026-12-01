import { indexQuran, observedWords, verseKey, wordOffset } from "./quran.js";

const el = (id) => document.getElementById(id);
const root = document.documentElement;
const ar = new Intl.NumberFormat("ar", { numberingSystem: "arab", useGrouping: false });
const mediaTheme = matchMedia("(prefers-color-scheme: dark)");
const base = new URL("./", location.href).href;
const MAX_IN_FLIGHT = 8;
const retainedVerseLimit = 20;

let theme = "auto";
let deviceDark = mediaTheme.matches;
let view = "home";
let modelState = "loading";
let worker;
let quran;
let passage;
let run;
let warningTimer;

function updatePalette() {
  const dark = theme === "dark" || (theme === "auto" && deviceDark);
  root.dataset.palette = dark ? "dark" : "light";
  window.TilawaAndroid?.lightSystemBars(!dark);
}

window.tilawaApp = {
  device(dark, top, right, bottom, left) {
    deviceDark = dark;
    for (const [edge, inset] of Object.entries({ top, right, bottom, left })) {
      root.style.setProperty(`--inset-${edge}`, `${inset}px`);
    }
    updatePalette();
  },
  back() {
    const dialog = document.querySelector("dialog[open]");
    if (dialog) dialog.close();
    else if (run?.phase === "recording") finish(run);
    else if (run?.phase === "opening") abandon(run);
    else if (view === "result") clearResult();
    else return Boolean(run);
    return true;
  },
  suspend() {
    if (!run) return;
    if (run.phase === "recording") finish(run);
    else if (run.phase !== "finishing") abandon(run);
  }
};

mediaTheme.addEventListener("change", ({ matches }) => {
  if (!window.TilawaAndroid) {
    deviceDark = matches;
    updatePalette();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) window.tilawaApp.suspend();
});
updatePalette();

function setMessage(text, error = false) {
  const label = el("message");
  label.textContent = text;
  label.hidden = !text;
  label.dataset.error = String(error);
}

function draw() {
  for (const name of ["home", "reading", "result"]) el(name).hidden = view !== name;
  const button = el("primary");
  const reading = view === "reading";
  const result = view === "result";
  const finishing = run?.phase === "finishing";
  button.dataset.mode = reading ? "stop" : "start";
  button.disabled = finishing || (!reading && !result && (modelState === "loading" || (modelState === "ready" && !quran)));
  el("primary-icon").className = reading ? "stop-icon" : result ? "repeat-icon" : "mic-icon";
  el("primary-label").textContent = result ? "جلسة جديدة"
    : finishing ? "جارٍ إعداد التقييم…"
    : reading ? (run.phase === "recording" ? "إنهاء التسميع" : "إلغاء")
    : modelState === "failed" ? "إعادة التحضير" : "ابدأ التسميع";
  el("passage-open").hidden = reading || result;
  el("passage-open").disabled = !quran;
  el("theme-open").hidden = reading;
  el("privacy").hidden = reading;
}

function load() {
  modelState = "loading";
  setMessage("جارٍ تحضير محرك التسميع…");
  draw();
  worker?.terminate();

  const currentWorker = new Worker(new URL("./engine.worker.js", import.meta.url), { type: "module" });
  worker = currentWorker;
  const onFailure = () => {
    if (worker !== currentWorker) return;
    if (run) failRun(run, "توقف محرك التسميع أثناء الجلسة.");
    else {
      modelState = "failed";
      setMessage("تعذّر تحضير محرك التسميع. حاول مرة أخرى.", true);
      draw();
    }
  };
  currentWorker.onerror = onFailure;
  currentWorker.onmessage = ({ data }) => {
    if (worker !== currentWorker) return;
    if (data.type === "ready") {
      modelState = "ready";
      if (quran) setMessage("");
      draw();
    } else if (data.type === "failed") {
      onFailure();
    } else if (run) {
      const active = run;
      if (data.type === "started") active.beginCapture();
      if (data.type === "ack") active.inFlight = Math.max(0, active.inFlight - 1);
      if (data.type === "event") onEvent(active, data.event);
      if (data.type === "finished") showResult(active);
    }
  };
  currentWorker.postMessage({ type: "load", base });
}

async function loadQuran() {
  const response = await fetch(new URL("quran.json", base));
  if (!response.ok) throw new Error("Quran asset unavailable");
  quran = indexQuran(await response.json());
  for (const { surah, name } of quran.surahs.values()) {
    el("surah-select").append(new Option(`${ar.format(surah)}. ${name}`, surah));
  }
  if (modelState === "ready") setMessage("");
  draw();
}

function onEvent(active, event) {
  if (event.type === "checker") {
    if (event.state === "resolved") {
      active.resolved.add(event.id);
    } else if (event.state === "confirmed" && !active.errors.has(event.id)) {
      active.errors.add(event.id);
      if (event.errorClass === "omitted_word" || event.errorClass === "wrong_word") {
        const offset = wordOffset(quran, event.location);
        if (offset !== null) {
          active.excluded.add(offset);
          active.rendered.get(verseKey(event.location))?.get(offset)?.remove();
        }
      }
      alertMistake(active, event.errorClass);
    }
    return;
  }
  if (event.state !== "locked" || event.hold) {
    if (event.state === "lost") active.previous = null;
    return;
  }
  const candidate = event.observed[0];
  if (!candidate) return;
  const evidence = observedWords(quran, candidate, active.previous, event.timeMs);
  if (!evidence) return;
  if (!active.previous && !active.ayahs.size && candidate.prefix === "basmala") {
    const basmala = document.createElement("p");
    basmala.className = "verse";
    basmala.textContent = quran.byVerse.get("1:1").display.join(" ");
    el("transcript").append(basmala);
  }
  active.previous = evidence;
  for (const ref of evidence.words) appendWord(active, ref);
  if (evidence.words.length) {
    el("reading-surah").textContent = evidence.words.at(-1).entry.name;
    if (el("transcript").childElementCount) el("reading-empty").hidden = true;
    const scroller = el("transcript-scroll");
    if (active.followScroll) scroller.scrollTop = scroller.scrollHeight;
  }
}

function appendWord(active, { entry, slot, word }) {
  const offset = entry.start + word - 1;
  if (active.excluded.has(offset)) return;

  const transcript = el("transcript");
  if (active.line?.key !== entry.key) {
    const verse = document.createElement("p");
    verse.className = "verse";
    if (active.line && active.line.surah !== entry.surah) {
      const label = document.createElement("p");
      label.className = "surah-divider";
      label.textContent = entry.name;
      transcript.append(label);
    }
    active.line = { key: entry.key, surah: entry.surah, verse, slots: new Map(), number: null };
    active.rendered.set(entry.key, new Map());
    transcript.append(verse);
    while (transcript.children.length > retainedVerseLimit) {
      const oldest = transcript.firstElementChild;
      const key = oldest.dataset.verse;
      if (key && active.rendered.get(key)?.values().next().value?.parentNode === oldest) {
        active.rendered.delete(key);
      }
      oldest.remove();
    }
    verse.dataset.verse = entry.key;
  }
  const line = active.line;
  const existing = line.slots.get(slot);
  if (existing?.isConnected) return;

  const node = document.createElement("span");
  node.textContent = `${entry.display[slot]} `;
  line.verse.insertBefore(node, line.number);
  line.slots.set(slot, node);
  active.rendered.get(entry.key).set(offset, node);
  active.ayahs.add(entry.key);
  if (word === entry.count && !line.number) {
    line.number = document.createElement("span");
    line.number.className = "ayah-number";
    line.number.textContent = ar.format(entry.ayah);
    line.verse.append(line.number);
  }
}

const mistakeLabels = {
  wrong_word: "كلمة خاطئة",
  omitted_word: "كلمة ناقصة",
  added_word: "كلمة زائدة",
  skipped_passage: "تجاوزت مقطعًا"
};

function alertMistake(active, errorClass) {
  const warning = el("warning");
  const label = mistakeLabels[errorClass] ?? "خطأ في الحفظ";
  el("warning-text").textContent = label;
  warning.classList.remove("active");
  void warning.offsetWidth; // restart the flash when mistakes come back to back
  warning.classList.add("active");
  el("alert-message").textContent = `خطأ: ${label}`;
  clearTimeout(warningTimer);
  warningTimer = setTimeout(() => {
    warning.classList.remove("active");
    el("alert-message").textContent = "";
  }, 1400);
  navigator.vibrate?.([120, 60, 120]);

  const context = active.context;
  if (!context || context.state !== "running") return;
  const now = context.currentTime;
  if (now - active.lastTone < 0.4) return;
  active.lastTone = now;
  // Two short descending beeps, loud enough to hear over one's own recitation.
  for (const at of [now, now + 0.2]) {
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.type = "square";
    tone.frequency.setValueAtTime(880, at);
    tone.frequency.exponentialRampToValueAtTime(520, at + 0.14);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.32, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.16);
    tone.connect(gain).connect(context.destination);
    tone.start(at);
    tone.stop(at + 0.17);
  }
}

function stopInput(active) {
  active.stream?.getTracks().forEach((track) => track.stop());
  active.stream = null;
  if (active.tap) active.tap.port.onmessage = null;
  active.source?.disconnect();
  active.tap?.disconnect();
  active.mute?.disconnect();
}

function closeContext(active, delay = 0) {
  const context = active.context;
  active.context = null;
  if (context) setTimeout(() => void context.close().catch(() => {}), delay);
}

function resetTranscript() {
  el("transcript").replaceChildren();
  el("reading-empty").hidden = false;
  el("reading-surah").textContent = "";
  el("reading-empty").textContent = "ابدأ التلاوة وسيظهر ما تقرؤه هنا.";
}

function abandon(active) {
  if (run !== active) return;
  const started = active.sentStart;
  stopInput(active);
  closeContext(active);
  run = null;
  if (started) {
    load();
  } else setMessage("");
  resetTranscript();
  view = "home";
  draw();
}

function failRun(active, message) {
  stopInput(active);
  closeContext(active);
  run = null;
  modelState = "failed";
  worker?.terminate();
  view = "home";
  resetTranscript();
  setMessage(message, true);
  draw();
}

async function start() {
  if (!quran || modelState !== "ready") return;
  if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode || !window.AudioContext) {
    setMessage("الميكروفون غير متاح. تأكد من تحديث Android System WebView.", true);
    return;
  }

  const active = {
    phase: "opening",
    ayahs: new Set(), errors: new Set(), resolved: new Set(), excluded: new Set(), rendered: new Map(),
    previous: null, line: null, followScroll: true, inFlight: 0, lastTone: -Infinity
  };
  run = active;
  view = "reading";
  resetTranscript();
  el("reading-empty").textContent = "جارٍ تشغيل الميكروفون…";
  el("listening-label").textContent = "جارٍ البدء";
  setMessage("");
  draw();

  try {
    const context = new AudioContext();
    active.context = context;
    const resume = context.resume();
    void resume.catch(() => {});
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    });
    if (run !== active) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    active.stream = stream;
    for (const track of stream.getAudioTracks()) track.addEventListener("ended", () => {
      if (run === active && active.phase === "recording") finish(active, "توقف الميكروفون أثناء الجلسة.");
    }, { once: true });
    await resume;
    await context.audioWorklet.addModule(new URL("recitation-tap.js", base));

    if (run !== active) return;
    active.source = context.createMediaStreamSource(stream);
    active.tap = new AudioWorkletNode(context, "recitation-tap");
    active.mute = context.createGain();
    active.mute.gain.value = 0;
    active.tap.port.onmessage = ({ data: samples }) => {
      if (run !== active || active.phase !== "recording") return;
      if (active.inFlight >= MAX_IN_FLIGHT) {
        finish(active, "توقف التسميع لأن الجهاز لم يواكب معالجة الصوت.");
        return;
      }
      active.inFlight++;
      worker.postMessage({ type: "audio", sampleRate: context.sampleRate, samples }, [samples.buffer]);
    };
    active.beginCapture = () => {
      active.source.connect(active.tap).connect(active.mute).connect(context.destination);
      active.phase = "recording";
      el("listening-label").textContent = "يستمع الآن";
      el("reading-empty").textContent = "ابدأ التلاوة وسيظهر ما تقرؤه هنا.";
      draw();
    };
    active.sentStart = true;
    worker.postMessage({ type: "start", passage });
  } catch (error) {
    if (run !== active) return;
    abandon(active);
    setMessage(error.name === "NotAllowedError"
      ? "اسمح باستخدام الميكروفون من أذونات التطبيق، ثم حاول مرة أخرى."
      : "تعذّر تشغيل الميكروفون. حاول مرة أخرى.", true);
  }
}

function finish(active, notice = "") {
  if (run !== active || active.phase !== "recording") return;
  active.phase = "finishing";
  active.notice = notice;
  stopInput(active);
  el("listening-label").textContent = "جارٍ التقييم";
  draw();
  worker.postMessage({ type: "stop" });
}

function showResult(active) {
  if (run !== active || active.phase !== "finishing") return;
  const ayahs = active.ayahs.size;
  const errors = active.errors.size;
  el("ayah-stat").textContent = ar.format(ayahs);
  el("error-stat").textContent = ar.format(errors);
  el("resolved-stat").textContent = ar.format(active.resolved.size);
  el("result-summary").textContent = !ayahs
    ? "لم يتعرّف التطبيق على تلاوة كافية لتقييمها."
    : errors ? "رصد التطبيق أخطاء حفظ في هذه الجلسة."
      : "لم يرصد التطبيق أخطاء حفظ مؤكدة في الجزء المتابَع.";
  closeContext(active, 200);
  run = null;
  resetTranscript();
  view = "result";
  setMessage(active.notice, Boolean(active.notice));
  draw();
  el("result-title").focus();
}

function clearResult() {
  for (const id of ["ayah-stat", "error-stat", "resolved-stat", "result-summary"]) el(id).textContent = "";
  view = "home";
  setMessage("");
  draw();
}

el("primary").addEventListener("click", () => {
  if (view === "result") clearResult(); else if (run?.phase === "opening") abandon(run);
  else if (run?.phase === "recording") finish(run);
  else if (!run && modelState === "failed") {
    if (!quran) void loadQuran().catch(showQuranFailure);
    load();
  } else if (!run) void start();
});
el("transcript-scroll").addEventListener("scroll", ({ currentTarget }) => {
  if (run) run.followScroll = currentTarget.scrollHeight - currentTarget.scrollTop - currentTarget.clientHeight < 28;
});

function setRange(from = 1, to) {
  const length = quran.surahs.get(Number(el("surah-select").value)).ayahs;
  fillNumbers(el("from-select"), 1, length, from);
  fillNumbers(el("to-select"), from, length, to ?? length);
}

function fillNumbers(select, first, last, value) {
  const options = document.createDocumentFragment();
  for (let n = first; n <= last; n++) options.append(new Option(ar.format(n), n));
  select.replaceChildren(options);
  select.value = Math.min(last, Math.max(first, value));
}

el("theme-open").addEventListener("click", () => el("theme-dialog").showModal());
document.querySelectorAll('input[name="theme"]').forEach((choice) => {
  choice.addEventListener("change", () => {
    theme = choice.value;
    updatePalette();
    el("theme-dialog").close();
  });
});
document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

el("passage-open").addEventListener("click", () => {
  el("surah-select").value = passage?.surah ?? 1;
  setRange(passage?.fromAyah, passage?.toAyah);
  el("passage-dialog").showModal();
});
el("surah-select").addEventListener("change", () => setRange());
el("from-select").addEventListener("change", () => {
  setRange(Number(el("from-select").value), Number(el("to-select").value));
});
el("free-passage").addEventListener("click", () => {
  passage = undefined;
  el("passage-label").textContent = "تسميع حر";
  el("passage-dialog").close();
});
el("passage-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const surah = Number(el("surah-select").value);
  const fromAyah = Number(el("from-select").value);
  const toAyah = Number(el("to-select").value);
  passage = { surah, fromAyah, toAyah };
  const range = fromAyah === toAyah ? ar.format(fromAyah) : `${ar.format(fromAyah)}–${ar.format(toAyah)}`;
  el("passage-label").textContent = `${quran.surahs.get(surah).name} · ${range}`;
  el("passage-dialog").close();
});

function showQuranFailure() {
  worker?.terminate();
  modelState = "failed";
  setMessage("تعذّر تحميل نص القرآن. حاول مرة أخرى.", true);
  draw();
}

void loadQuran().catch(showQuranFailure);
load();
