import { useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------
   FOTO MONYET
   Letakkan dua file di folder /public:
     public/monyet-pria.jpg
     public/monyet-wanita.jpg
   Atau ganti nilai di bawah dengan import lokal / string base64.
   Jika file tidak ditemukan, otomatis tampil placeholder emoji 🐵.
------------------------------------------------------------------- */
const monyetPria = "public/monyet-pria.jpeg";
const monyetWanita = "public/monyet-wanita.jpeg";

const FALLBACK_MONKEY =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'>
       <rect width='200' height='200' fill='#7a4a21'/>
       <text x='100' y='135' font-size='120' text-anchor='middle'>🐵</text>
     </svg>`
  );

const STATUS = [
  "Mendeteksi wajah…",
  "Mengukur bentuk mata…",
  "Menganalisis hidung dan rahang…",
  "Mencocokkan database 10.000 artis…",
  "Menghitung tingkat kemiripan…",
  "Hampir selesai…",
];

const MATCHES = [
  { name: "Aktor drama populer", pct: 62 },
  { name: "Karakter anime protagonis", pct: 78 },
  { name: "Idol pop papan atas", pct: 84 },
  { name: "Pangeran dari negeri dongeng", pct: 91 },
];

// posisi titik landmark (persen) di dalam bingkai
const LANDMARKS = [
  [50, 24], [36, 34], [64, 34], [30, 42], [70, 42], [42, 44], [58, 44],
  [50, 52], [44, 60], [56, 60], [38, 70], [62, 70], [50, 78], [50, 66],
];

const MELODY = [523, 659, 784, 659, 880, 784, 659, 523, 587, 740, 880, 740];

const CSS = `
*{box-sizing:border-box}
.fm-root{min-height:100vh;min-height:100dvh;background:#0c1822;color:#eaf6f3;
  font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  padding:max(16px,env(safe-area-inset-top)) max(16px,env(safe-area-inset-right))
  max(16px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left));
  display:flex;justify-content:center;overflow-x:hidden}
.fm-wrap{width:100%;max-width:600px;display:flex;flex-direction:column;align-items:center;
  justify-content:center;gap:16px;text-align:center}
.fm-panel{background:#14283a;border-radius:20px;padding:20px;width:100%}
.fm-icon{font-size:88px;line-height:1}
.fm-title{font-size:clamp(22px,6vw,30px);margin:0;line-height:1.25;color:#eaf6f3}
.fm-note{color:#9fb7c4;font-size:15px;margin:0}
.fm-btns{display:flex;flex-direction:column;gap:12px;width:100%;margin-top:8px}
.fm-btn{border:0;border-radius:999px;padding:16px 24px;font-size:17px;font-weight:700;
  cursor:pointer;background:#5ef2c4;color:#06231b;min-height:52px}
.fm-btn.alt{background:#ffd23f;color:#2b2200}
.fm-btn.ghost{background:transparent;color:#5ef2c4;border:2px solid #5ef2c4}
.fm-btn:focus-visible{outline:4px solid #fff;outline-offset:3px}
.fm-btn:active{transform:scale(.98)}

.fm-frame{position:relative;width:100%;aspect-ratio:3/4;max-height:62vh;border-radius:20px;
  overflow:hidden;background:#000;border:2px solid #5ef2c4}
.fm-frame.glitch{animation:fm-shake .12s infinite;filter:hue-rotate(140deg) saturate(2.2)}
.fm-video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}
.fm-sim{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
  font-size:140px;background:linear-gradient(#14283a,#0c1822)}
.fm-laser{position:absolute;left:0;right:0;height:3px;background:#5ef2c4;
  box-shadow:0 0 14px 4px #5ef2c4;animation:fm-laser 2.2s ease-in-out infinite alternate}
.fm-corner{position:absolute;width:34px;height:34px;border:4px solid #ffd23f}
.fm-corner.tl{top:12px;left:12px;border-right:0;border-bottom:0}
.fm-corner.tr{top:12px;right:12px;border-left:0;border-bottom:0}
.fm-corner.bl{bottom:12px;left:12px;border-right:0;border-top:0}
.fm-corner.br{bottom:12px;right:12px;border-left:0;border-top:0}
.fm-dot{position:absolute;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;
  background:#5ef2c4;box-shadow:0 0 8px #5ef2c4;animation:fm-dot .3s ease-out}
.fm-bar{width:100%;height:12px;background:#0c1822;border-radius:999px;overflow:hidden}
.fm-bar>div{height:100%;width:0;background:#5ef2c4;border-radius:999px}
.fm-bar>div.run{width:100%;transition:width 11.9s linear}
.fm-status{font-weight:700;color:#5ef2c4;margin:0;min-height:1.4em}
.fm-list{list-style:none;margin:0;padding:0;width:100%;display:flex;flex-direction:column;gap:8px}
.fm-list li{background:#14283a;border-radius:12px;padding:10px 14px;display:flex;
  justify-content:space-between;font-size:15px;animation:fm-up .5s ease-out}
.fm-list b{color:#ffd23f}

.fm-white{position:fixed;inset:0;background:#fff;pointer-events:none;z-index:50}

.fm-monkey{width:min(92vw,440px);aspect-ratio:1;object-fit:cover;border-radius:24px;
  border:5px solid #ffd23f;animation:fm-pop .7s cubic-bezier(.2,1.6,.4,1) both}
.fm-100{font-size:clamp(64px,22vw,110px);font-weight:900;color:#ff5a4d;line-height:1;margin:0}
.fm-vs{display:flex;align-items:center;justify-content:center;gap:12px;font-size:32px;font-weight:800}
.fm-circle{width:min(36vw,150px);aspect-ratio:1;border-radius:50%;object-fit:cover;
  border:4px solid #ffd23f;background:#14283a;display:flex;align-items:center;
  justify-content:center;font-size:64px}
.fm-prank{font-size:20px;font-weight:800;color:#ffd23f;margin:0}

@keyframes fm-laser{from{top:4%}to{top:94%}}
@keyframes fm-shake{0%{transform:translate(-6px,3px)}25%{transform:translate(5px,-4px)}
  50%{transform:translate(-4px,-3px)}75%{transform:translate(6px,4px)}100%{transform:translate(-3px,2px)}}
@keyframes fm-dot{from{transform:scale(0)}to{transform:scale(1)}}
@keyframes fm-up{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}
@keyframes fm-pop{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}

@media (prefers-reduced-motion: reduce){
  .fm-laser{animation:none;top:50%}
  .fm-frame.glitch{animation:none}
  .fm-monkey{animation:none}
  .fm-list li,.fm-dot{animation:none}
  .fm-bar>div.run{transition:none}
}
`;

export default function App() {
  const [screen, setScreen] = useState("start"); // "start" | "scan" | "result"
  const [gender, setGender] = useState("pria");
  const [camOk, setCamOk] = useState(false);
  const [running, setRunning] = useState(false);
  const [statusIdx, setStatusIdx] = useState(0);
  const [matchCount, setMatchCount] = useState(0);
  const [dotCount, setDotCount] = useState(0);
  const [glitch, setGlitch] = useState(false);
  const [whiteOn, setWhiteOn] = useState(false);
  const [whiteFade, setWhiteFade] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [prankDone, setPrankDone] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const timersRef = useRef([]);
  const musicRef = useRef(null);
  const audioRef = useRef(null);

  /* ------------------------- viewport meta ------------------------- */
  useEffect(() => {
    let meta = document.querySelector('meta[name="viewport"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "viewport";
      document.head.appendChild(meta);
    }
    meta.content = "width=device-width, initial-scale=1, viewport-fit=cover";
  }, []);

  /* --------------------------- helpers ----------------------------- */
  const later = (fn, ms) => {
    timersRef.current.push(setTimeout(fn, ms));
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const stopAudio = () => {
    if (musicRef.current) {
      clearInterval(musicRef.current);
      musicRef.current = null;
    }
    const ctx = audioRef.current;
    audioRef.current = null;
    if (!ctx || ctx.state === "closed") return;
    try {
      // close() mengembalikan Promise yang bisa reject bila konteks sudah
      // ditutup lebih dulu, jadi rejection-nya harus ditangani.
      const closing = ctx.close();
      if (closing && typeof closing.catch === "function") closing.catch(() => {});
    } catch {
      /* abaikan */
    }
  };

  const clearAll = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
    stopAudio();
    stopCamera();
  };

  /* ---------------------------- audio ------------------------------ */
  const tone = (freq, start, dur, type = "triangle", vol = 0.12, endFreq) => {
    const ctx = audioRef.current;
    if (!ctx || ctx.state === "closed") return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const t0 = ctx.currentTime + start;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  };

  const startMusic = () => {
    let i = 0;
    musicRef.current = setInterval(() => {
      tone(MELODY[i % MELODY.length], 0, 0.16, "triangle", 0.09);
      i++;
    }, 200);
  };

  const stopMusic = () => {
    if (musicRef.current) {
      clearInterval(musicRef.current);
      musicRef.current = null;
    }
  };

  const playGlitch = () => {
    for (let i = 0; i < 8; i++) {
      tone(200 + Math.random() * 1800, i * 0.14, 0.08, "sawtooth", 0.07);
    }
  };

  const playWhoosh = () => {
    tone(150, 0, 0.45, "sawtooth", 0.14, 2600);
    tone(90, 0.43, 0.6, "sine", 0.4, 35);
  };

  const playMonkey = () => {
    // celoteh cepat
    for (let i = 0; i < 14; i++) {
      const f = i % 2 === 0 ? 500 + Math.random() * 150 : 900 + Math.random() * 200;
      tone(f, i * 0.07, 0.06, "sawtooth", 0.08);
    }
    // wah wah wah waaah
    const base = 1.1;
    tone(700, base, 0.22, "sawtooth", 0.1, 520);
    tone(620, base + 0.28, 0.22, "sawtooth", 0.1, 440);
    tone(540, base + 0.56, 0.22, "sawtooth", 0.1, 370);
    tone(460, base + 0.84, 0.9, "sawtooth", 0.1, 160);
  };

  /* ------------------------- alur aplikasi ------------------------- */
  const startScan = (g) => {
    clearAll();
    // AudioContext dibuat hanya setelah klik (aturan autoplay)
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        audioRef.current = new AC();
        if (audioRef.current.state === "suspended") {
          // resume() juga mengembalikan Promise; abaikan rejection-nya bila
          // autoplay diblokir atau konteks ditutup sebelum resume selesai.
          audioRef.current.resume().catch(() => {});
        }
      }
    } catch {
      audioRef.current = null;
    }
    setGender(g);
    setCamOk(false);
    setRunning(false);
    setStatusIdx(0);
    setMatchCount(0);
    setDotCount(0);
    setGlitch(false);
    setWhiteOn(false);
    setWhiteFade(false);
    setSnapshot(null);
    setPrankDone(false);
    setScreen("scan");
  };

  const reset = () => {
    clearAll();
    setScreen("start");
    setRunning(false);
    setGlitch(false);
    setWhiteOn(false);
    setWhiteFade(false);
    setSnapshot(null);
    setPrankDone(false);
  };

  // Jalankan scan begitu layar "scan" tampil
  useEffect(() => {
    if (screen !== "scan") return undefined;
    let cancelled = false;

    const begin = () => {
      if (cancelled) return;
      setRunning(true);
      startMusic();

      STATUS.forEach((_, i) => later(() => setStatusIdx(i), i * 2000));
      LANDMARKS.forEach((_, i) => later(() => setDotCount(i + 1), 800 + i * 600));
      [3000, 5500, 7500, 9500].forEach((ms, i) => later(() => setMatchCount(i + 1), ms));

      later(() => {
        setGlitch(true);
        playGlitch();
      }, 10600);

      later(() => {
        setGlitch(false);
        setWhiteFade(false);
        setWhiteOn(true);
        stopMusic();
        playWhoosh();
      }, 11900);

      later(() => {
        // snapshot sebelum kamera dimatikan
        const v = videoRef.current;
        if (v && v.videoWidth) {
          const c = canvasRef.current || document.createElement("canvas");
          c.width = v.videoWidth;
          c.height = v.videoHeight;
          const ctx = c.getContext("2d");
          ctx.translate(c.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(v, 0, 0, c.width, c.height);
          try {
            setSnapshot(c.toDataURL("image/jpeg", 0.85));
          } catch {
            setSnapshot(null);
          }
        }
        stopCamera();
        setScreen("result");
        setWhiteFade(true);
        setWhiteOn(false);
        playMonkey();
      }, 12350);
    };

    const initCamera = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error("no camera");
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        setCamOk(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      } catch {
        setCamOk(false); // mode simulasi
      }
      begin();
    };

    initCamera();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  // Pasang stream ke <video> kalau elemen baru muncul setelah stream siap
  useEffect(() => {
    if (camOk && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [camOk]);

  // Cleanup saat unmount
  useEffect(() => clearAll, []); // eslint-disable-line react-hooks/exhaustive-deps

  const monkeySrc = gender === "wanita" ? monyetWanita : monyetPria;
  const onMonkeyError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_MONKEY;
  };

  /* ---------------------------- render ----------------------------- */
  return (
    <div className="fm-root">
      <style>{CSS}</style>
      <canvas ref={canvasRef} style={{ display: "none" }} />

      <main className="fm-wrap">
        {screen === "start" && (
          <>
            <div className="fm-icon" aria-hidden="true">🔍</div>
            <h1 className="fm-title">
              Face Match: Seberapa Mirip Kamu dengan Artis dan Karakter Keren?
            </h1>
            <p className="fm-note">
              Foto kamu tidak dikirim ke mana pun. Semua diproses di perangkatmu.
            </p>
            <div className="fm-btns">
              <button className="fm-btn" onClick={() => startScan("pria")}>
                Mulai scan (pria)
              </button>
              <button className="fm-btn alt" onClick={() => startScan("wanita")}>
                Mulai scan (wanita)
              </button>
            </div>
          </>
        )}

        {screen === "scan" && (
          <>
            <div className={"fm-frame" + (glitch ? " glitch" : "")}>
              {camOk ? (
                <video
                  ref={videoRef}
                  className="fm-video"
                  autoPlay
                  playsInline
                  muted
                />
              ) : (
                <div className="fm-sim" aria-hidden="true">😐</div>
              )}
              <div className="fm-laser" />
              <span className="fm-corner tl" />
              <span className="fm-corner tr" />
              <span className="fm-corner bl" />
              <span className="fm-corner br" />
              {LANDMARKS.slice(0, dotCount).map(([x, y], i) => (
                <span key={i} className="fm-dot" style={{ left: x + "%", top: y + "%" }} />
              ))}
            </div>

            <div className="fm-bar" aria-hidden="true">
              <div className={running ? "run" : ""} />
            </div>
            <p className="fm-status" aria-live="polite">{STATUS[statusIdx]}</p>

            <ul className="fm-list">
              {MATCHES.slice(0, matchCount).map((m) => (
                <li key={m.name}>
                  <span>{m.name}</span>
                  <b>{m.pct}%</b>
                </li>
              ))}
            </ul>
          </>
        )}

        {screen === "result" && (
          <>
            <img
              className="fm-monkey"
              src={monkeySrc}
              alt="Foto monyet"
              onError={onMonkeyError}
            />
            <p className="fm-100">100%</p>
            <h2 className="fm-title">
              Kamu mirip banget dengan: <span style={{ color: "#ffd23f" }}>MONYET</span>
            </h2>

            <div className="fm-vs">
              {snapshot ? (
                <img className="fm-circle" src={snapshot} alt="Wajahmu" />
              ) : (
                <div className="fm-circle" aria-label="Wajahmu">😐</div>
              )}
              <span>=</span>
              <img
                className="fm-circle"
                src={monkeySrc}
                alt="Monyet"
                onError={onMonkeyError}
              />
            </div>

            {!prankDone ? (
              <button className="fm-btn alt" onClick={() => setPrankDone(true)}>
                Ini cuma prank! 😆
              </button>
            ) : (
              <>
                <p className="fm-prank">
                  PRANK! 🎉 Tenang, kamu tetap ganteng atau cantik
                </p>
                <button className="fm-btn ghost" onClick={reset}>
                  Ulangi
                </button>
              </>
            )}
          </>
        )}
      </main>

      <div
        className="fm-white"
        style={{
          opacity: whiteOn ? 1 : 0,
          transition: whiteFade ? "opacity 1s ease" : "none",
        }}
        aria-hidden="true"
      />
    </div>
  );
}
