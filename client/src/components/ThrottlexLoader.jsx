import { useEffect, useRef, useState } from 'react';

const css = `
.tx{position:fixed;inset:0;z-index:9999;background:#050505;transition:opacity .25s}
.tx video,.tx img{width:100%;height:100%;object-fit:contain}
.tx.out{opacity:0;pointer-events:none}
.tx i{position:absolute;left:calc(50% - 60px);bottom:22%;width:120px;height:2px;overflow:hidden}
.tx i::after{content:"";display:block;width:40%;height:100%;background:#ff4d00;animation:tx .9s ease-in-out infinite}
@keyframes tx{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
@media (prefers-reduced-motion:reduce){.tx{transition:none}.tx i::after{animation:none;width:100%}}`;

export default function ThrottlexLoader({ ready }) {
  const video = useRef(null);
  const [name] = useState(() =>
    window.matchMedia('(orientation: portrait)').matches
      ? '/throttlex_mobile_9x16'
      : '/throttlex_web_16x9'
  );
  const [still, setStill] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [ended, setEnded] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const [gone, setGone] = useState(false);
  const out = ready || timedOut;

  useEffect(() => {
    const t = setTimeout(() => setTimedOut(true), 10000); // safety net
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    v.muted = true;
    v.play().catch((e) => {
      if (e.name !== 'AbortError') setStill(true);
    });
  }, []);

  useEffect(() => {
    if (!out) return;
    const t = setTimeout(() => setGone(true), 260);
    return () => clearTimeout(t);
  }, [out]);

  if (gone) return null;
  return (
    <div className={out ? 'tx out' : 'tx'} role="status" aria-label="Loading THROTTLEX">
      <style>{css}</style>
      {still ? (
        <img src={`${name}_final.jpg`} alt="THROTTLEX. Own the road." />
      ) : (
        <video
          ref={video}
          src={`${name}.mp4`}
          muted
          playsInline
          preload="auto"
          onEnded={() => setEnded(true)}
          onError={() => setStill(true)}
        />
      )}
      {(still || ended) && <i />}
    </div>
  );
}
