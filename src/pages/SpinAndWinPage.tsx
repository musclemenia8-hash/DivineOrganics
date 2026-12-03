import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Check,
  Copy,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  ensureGuestSpinSession,
  getGuestSessionHeaders,
  ServerSpinResult,
  WheelRewardItem,
} from '../lib/guestSpinSession';

const SPIN_DURATION_MS = 5400;

// Refined Kashmir botanical & metallic palette alternating cleanly across any number of wedges
const LUXURY_WEDGES = [
  { fill: '#263D2B', accent: '#E8C987', text: '#F5E3D8', subtext: '#E8C987' }, // Forest Green
  { fill: '#F5E3D8', accent: '#A66A3F', text: '#263D2B', subtext: '#8C5630' }, // Warm Cream
  { fill: '#A66A3F', accent: '#F5E3D8', text: '#F5E3D8', subtext: '#F5E3D8' }, // Nut Brown
  { fill: '#192B1D', accent: '#D4AF6A', text: '#F5E3D8', subtext: '#E8C987' }, // Deep Emerald
  { fill: '#ECD4C5', accent: '#8C5630', text: '#263D2B', subtext: '#8C5630' }, // Almond Cream
  { fill: '#7E4D2B', accent: '#E8C987', text: '#F5E3D8', subtext: '#E8C987' }, // Roasted Walnut
];

const CELEBRATION_PETALS = [
  { left: '8%', delay: '0s', duration: '2.6s', drift: '18px', color: '#E8C987' },
  { left: '16%', delay: '0.18s', duration: '2.9s', drift: '-22px', color: '#C84B31' }, // Saffron strand
  { left: '24%', delay: '0.08s', duration: '2.7s', drift: '28px', color: '#D4AF6A' },
  { left: '34%', delay: '0.25s', duration: '3.0s', drift: '-16px', color: '#F5E3D8' },
  { left: '44%', delay: '0.05s', duration: '2.5s', drift: '20px', color: '#E8C987' },
  { left: '54%', delay: '0.22s', duration: '2.8s', drift: '-24px', color: '#A66A3F' },
  { left: '64%', delay: '0.12s', duration: '2.9s', drift: '22px', color: '#D4AF6A' },
  { left: '74%', delay: '0.3s', duration: '2.6s', drift: '-18px', color: '#C84B31' },
  { left: '83%', delay: '0.15s', duration: '2.8s', drift: '16px', color: '#E8C987' },
  { left: '91%', delay: '0.06s', duration: '2.7s', drift: '-20px', color: '#F5E3D8' },
];

// Gentle, optional Web Audio cues (strictly muted by default)
function playSoftTick(audioCtx: AudioContext | null) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  try {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(240, audioCtx.currentTime + 0.035);
    gain.gain.setValueAtTime(0.035, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.045);
  } catch {
    // Ignore audio context limitations
  }
}

function playLuxuryWinChime(audioCtx: AudioContext | null) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  try {
    const notes = [523.25, 659.25, 783.99, 1046.5]; // Warm C major triad chime
    notes.forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const start = audioCtx.currentTime + i * 0.09;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.055, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.7);
    });
  } catch {
    // Ignore audio errors
  }
}

export const SpinAndWinPage: React.FC = () => {
  const { spinWin, storefront, cartCount, setAppliedCoupon, showToast } = useStore();
  const navigate = useNavigate();

  const [rewards, setRewards] = useState<WheelRewardItem[]>(
    spinWin.rewards.map(({ id, label, discountPercent, minOrderAmount }) => ({
      id,
      label,
      discountPercent,
      minOrderAmount,
    }))
  );
  const [enabled, setEnabled] = useState(spinWin.enabled);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionNotice, setSessionNotice] = useState('');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [hasSpun, setHasSpun] = useState(false);
  const [result, setResult] = useState<ServerSpinResult | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false); // Disabled by default

  const spinTimerRef = useRef<number | null>(null);
  const tickTimersRef = useRef<number[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const sliceAngle = 360 / Math.max(2, rewards.length);

  // Align wheel smoothly to a previously won segment on page refresh (without auto-spinning)
  const computeStaticSegmentAngle = useCallback(
    (segmentIndex: number, count: number) => {
      const segAngle = 360 / Math.max(2, count);
      const targetCenter = segmentIndex * segAngle + segAngle / 2;
      return (360 - targetCenter) % 360;
    },
    []
  );

  // Initialize independent guest session & load wheel config (ZERO login required, NEVER auto-spins)
  useEffect(() => {
    let mounted = true;
    document.title = 'Spin & Win | DIVINE ORGANICS';
    window.scrollTo({ top: 0 });

    const bootstrap = async () => {
      try {
        const [configRes, sessionData] = await Promise.all([
          fetch('/api/spin/config')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null),
          ensureGuestSpinSession(false),
        ]);

        if (!mounted) return;

        let activeRewards = rewards;
        if (configRes && Array.isArray(configRes.rewards) && configRes.rewards.length >= 2) {
          activeRewards = configRes.rewards as WheelRewardItem[];
          setRewards(activeRewards);
          setEnabled(configRes.enabled !== false);
        }

        if (sessionData.sessionExpired) {
          setSessionNotice(
            'Your previous guest session expired. A fresh independent session is ready — click SPIN NOW to try your luck.'
          );
        }

        if (sessionData.hasSpun && sessionData.spinResult) {
          setHasSpun(true);
          setResult(sessionData.spinResult);
          setRotation(
            computeStaticSegmentAngle(sessionData.spinResult.segmentIndex, activeRewards.length)
          );
        }
      } catch {
        if (mounted) {
          setErrorMsg('Unable to connect to the Spin & Win service right now. Please try again shortly.');
        }
      } finally {
        if (mounted) {
          setSessionReady(true);
        }
      }
    };

    void bootstrap();

    return () => {
      mounted = false;
      if (spinTimerRef.current) window.clearTimeout(spinTimerRef.current);
      tickTimersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next && !audioCtxRef.current && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (next && audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
  };

  const scheduleSoftTicks = useCallback(() => {
    tickTimersRef.current.forEach((t) => window.clearTimeout(t));
    tickTimersRef.current = [];
    if (!soundEnabled) return;
    if (audioCtxRef.current?.state === 'suspended') {
      void audioCtxRef.current.resume();
    }
    // Realistic decelerating tick cadence across 5.4s spin
    const intervals = [
      120, 220, 320, 420, 530, 640, 760, 890, 1030, 1180, 1340, 1520, 1710, 1920,
      2160, 2430, 2730, 3070, 3460, 3910, 4420, 4950,
    ];
    intervals.forEach((ms) => {
      const id = window.setTimeout(() => playSoftTick(audioCtxRef.current), ms);
      tickTimersRef.current.push(id);
    });
  }, [soundEnabled]);

  const handleSpin = async () => {
    if (spinning || !enabled || hasSpun) return;
    setErrorMsg('');
    setSessionNotice('');
    setShowCelebration(false);
    setSpinning(true);

    try {
      // Ensure this guest has a verified server-issued independent session
      let headers = getGuestSessionHeaders();
      if (!headers['x-guest-session-id']) {
        await ensureGuestSpinSession(false);
        headers = getGuestSessionHeaders();
      }

      let res = await fetch('/api/spin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: JSON.stringify({}),
      });

      let data = (await res.json()) as ServerSpinResult & {
        error?: string;
        code?: string;
        alreadySpun?: boolean;
        existingResult?: ServerSpinResult;
      };

      // If the guest session expired between page load and click, seamlessly renew and retry once
      if (res.status === 401 && (data.code === 'SESSION_EXPIRED' || data.code === 'SESSION_INVALID')) {
        await ensureGuestSpinSession(true);
        headers = getGuestSessionHeaders();
        res = await fetch('/api/spin', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
          body: JSON.stringify({}),
        });
        data = (await res.json()) as typeof data;
      }

      // If this guest already spun in another tab or prior visit, restore their verified reward cleanly
      if (res.status === 409 && data.alreadySpun && data.existingResult) {
        setHasSpun(true);
        setResult(data.existingResult);
        setRotation(computeStaticSegmentAngle(data.existingResult.segmentIndex, rewards.length));
        setSpinning(false);
        return;
      }

      if (!res.ok) {
        setErrorMsg(data.error || 'Unable to draw your reward right now. Please try again.');
        setSpinning(false);
        return;
      }

      // Compute exact landing angle so the fixed top pointer lands cleanly inside the backend-selected wedge
      const safeSegmentIndex = Math.max(0, Math.min(rewards.length - 1, data.segmentIndex));
      const targetCenter = safeSegmentIndex * sliceAngle + sliceAngle / 2;
      // Tiny natural offset within +/- 18% of wedge width so pointer never touches a border line
      const jitter = (Math.random() - 0.5) * sliceAngle * 0.34;
      const desiredMod = (360 - (targetCenter + jitter) + 360) % 360;
      const currentMod = ((rotation % 360) + 360) % 360;
      const delta = (desiredMod - currentMod + 360) % 360;
      const nextRotation = rotation + 360 * 7 + delta;

      setRotation(nextRotation);
      scheduleSoftTicks();

      spinTimerRef.current = window.setTimeout(() => {
        setResult(data);
        setHasSpun(true);
        setSpinning(false);
        if (data.won && data.coupon) {
          setShowCelebration(true);
          if (soundEnabled) {
            playLuxuryWinChime(audioCtxRef.current);
          }
        }
      }, SPIN_DURATION_MS + 80);
    } catch {
      setErrorMsg('Connection interrupted while verifying your spin. Please try again.');
      setSpinning(false);
    }
  };

  const copyCode = async () => {
    const code = result?.coupon?.code;
    if (!code) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const el = document.createElement('textarea');
        el.value = code;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      setCopied(true);
      showToast(`Coupon code ${code} copied`);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      showToast('Select and copy the coupon code above', 'error');
    }
  };

  const applyAndShop = (goToCheckout: boolean) => {
    if (!result?.coupon) return;
    setAppliedCoupon({
      couponId: result.coupon.couponId,
      code: result.coupon.code,
      label: result.coupon.label,
      discountPercent: result.coupon.discountPercent,
      minOrderAmount: result.coupon.minOrderAmount,
      expiresAt: result.coupon.expiresAt,
    });
    showToast(`Coupon ${result.coupon.code} ready for checkout`);
    if (goToCheckout) {
      navigate(cartCount > 0 ? '/checkout' : '/products');
    }
  };

  // Precompute outer metallic bezel studs (24 refined antique gold pins)
  const bezelStuds = useMemo(() => {
    return Array.from({ length: 24 }, (_, idx) => {
      const deg = idx * 15 - 90;
      const rad = (deg * Math.PI) / 180;
      return {
        cx: 150 + 141.5 * Math.cos(rad),
        cy: 150 + 141.5 * Math.sin(rad),
        major: idx % 2 === 0,
      };
    });
  }, []);

  const couponRedeemed = Boolean(result?.coupon?.redeemed);
  const couponExpired = Boolean(
    result?.coupon?.expired ||
      (result?.coupon?.expiresAt && Date.now() > Date.parse(result.coupon.expiresAt))
  );

  return (
    <main className="min-h-[76vh] bg-[#F5E3D8] py-8 sm:py-12 pb-mobile-nav overflow-x-clip">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Refined Header */}
        <div className="text-center max-w-2xl mx-auto mb-7 sm:mb-9">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#A66A3F] tracking-[0.14em] uppercase">
            <span className="w-6 h-px bg-[#D4AF6A]" aria-hidden="true" />
            <span>Divine Organics Heritage Privilege</span>
            <span className="w-6 h-px bg-[#D4AF6A]" aria-hidden="true" />
          </div>
          <h1 className="mt-2.5 font-serif text-3xl sm:text-4xl font-medium text-[#263D2B]">
            {spinWin.heading || 'Spin & Win — Divine Organics Privilege'}
          </h1>
          <p className="mt-2.5 text-sm text-[#263D2B]/80 leading-relaxed">
            {spinWin.subheading ||
              'Unlock an exclusive single-use privilege coupon on Kashmiri Mamra almonds, walnuts, pure saffron, valley honey, and Raya botanicals. No login required.'}
          </p>
        </div>

        {!enabled ? (
          <div className="max-w-lg mx-auto bg-[#263D2B] text-[#F5E3D8] border border-[#D4AF6A]/45 rounded-2xl p-8 text-center shadow-lg">
            <p className="font-serif text-xl text-[#F5E3D8]">Spin &amp; Win is Currently Paused</p>
            <p className="mt-2 text-sm text-[#F5E3D8]/80">
              Please check back soon for seasonal privileges from Divine Organics.
            </p>
            <Link
              to="/products"
              className="inline-block mt-6 px-6 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-semibold hover:bg-[#8C5630] transition-colors"
            >
              Browse Our Collection
            </Link>
          </div>
        ) : (
          <div
            className={`relative rounded-3xl bg-[#263D2B] text-[#F5E3D8] border border-[#D4AF6A]/55 p-5 sm:p-8 lg:p-10 shadow-xl overflow-hidden transition-shadow ${
              showCelebration ? 'divine-win-glow' : ''
            }`}
          >
            {/* Subtle Botanical Corner Filigree (Almond & Saffron Leaf Inspired — Luxury, Never Cluttered) */}
            <svg
              aria-hidden="true"
              viewBox="0 0 120 120"
              className="pointer-events-none absolute top-0 left-0 w-24 h-24 sm:w-32 sm:h-32 text-[#D4AF6A]/20"
            >
              <path
                d="M12 12 C 42 12, 66 36, 66 66 C 36 66, 12 42, 12 12 Z M28 10 C 52 10, 74 20, 92 14 M10 28 C 10 52, 20 74, 14 92"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <circle cx="24" cy="24" r="2.2" fill="currentColor" />
              <circle cx="44" cy="18" r="1.5" fill="currentColor" />
              <circle cx="18" cy="44" r="1.5" fill="currentColor" />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 120 120"
              className="pointer-events-none absolute bottom-0 right-0 w-24 h-24 sm:w-32 sm:h-32 text-[#D4AF6A]/20 rotate-180"
            >
              <path
                d="M12 12 C 42 12, 66 36, 66 66 C 36 66, 12 42, 12 12 Z M28 10 C 52 10, 74 20, 92 14 M10 28 C 10 52, 20 74, 14 92"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <circle cx="24" cy="24" r="2.2" fill="currentColor" />
              <circle cx="44" cy="18" r="1.5" fill="currentColor" />
              <circle cx="18" cy="44" r="1.5" fill="currentColor" />
            </svg>

            {/* Celebratory Saffron & Gold Petals (Triggers ONLY when winning stop finishes) */}
            {showCelebration && (
              <div className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden z-30" aria-hidden="true">
                {CELEBRATION_PETALS.map((p, idx) => (
                  <span
                    key={idx}
                    className="divine-petal absolute top-0 w-2.5 h-4 rounded-full"
                    style={
                      {
                        left: p.left,
                        backgroundColor: p.color,
                        '--petal-delay': p.delay,
                        '--petal-duration': p.duration,
                        '--petal-drift': p.drift,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            )}

            {/* Top Utility Row: Guest Access Assurance & Optional Sound Toggle (Off by default) */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-5 mb-6 border-b border-[#D4AF6A]/25">
              <div className="inline-flex items-center gap-2 text-xs text-[#E8C987]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Guest Privilege · No Login Required · Server-Verified Coupon</span>
              </div>
              <button
                type="button"
                onClick={toggleSound}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? 'Mute wheel sound effects' : 'Enable subtle wheel sound effects'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4AF6A]/40 bg-[#192B1D] text-xs text-[#F5E3D8]/90 hover:border-[#E8C987] transition-colors"
              >
                {soundEnabled ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#E8C987]" />
                    <span>Sound On</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[#F5E3D8]/70" />
                    <span>Sound Off</span>
                  </>
                )}
              </button>
            </div>

            {sessionNotice && (
              <div className="relative z-10 mb-5 rounded-xl bg-[#192B1D] border border-[#D4AF6A]/45 px-4 py-3 text-xs text-[#E8C987] text-center">
                {sessionNotice}
              </div>
            )}

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left / Center Column: Luxury Wheel + Prominent SPIN NOW Button directly below */}
              <div className="lg:col-span-6 flex flex-col items-center">
                <div className="relative w-[290px] h-[290px] sm:w-[348px] sm:h-[348px] select-none">
                  {/* Soft ambient gold halo behind wheel */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-2 rounded-full bg-[#D4AF6A]/15 blur-xl pointer-events-none"
                  />

                  {/* Fixed Sculpted Gold Top Pointer (12 o'clock) */}
                  <div
                    className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-30 drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
                    aria-hidden="true"
                  >
                    <svg width="36" height="44" viewBox="0 0 36 44">
                      <defs>
                        <linearGradient id="divinePointerGold" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#F8E4B2" />
                          <stop offset="50%" stopColor="#D4AF6A" />
                          <stop offset="100%" stopColor="#8E6728" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M18 42 L5 15 C3 9, 8 2, 18 2 C28 2, 33 9, 31 15 Z"
                        fill="url(#divinePointerGold)"
                        stroke="#263D2B"
                        strokeWidth="1.8"
                      />
                      <circle cx="18" cy="13" r="4.2" fill="#263D2B" stroke="#F5E3D8" strokeWidth="1.2" />
                    </svg>
                  </div>

                  {/* Rotating Wheel Container (GPU-accelerated transform, zero per-frame React renders) */}
                  <div
                    className="relative w-full h-full rounded-full shadow-[0_14px_38px_rgba(12,24,15,0.55)]"
                    style={{
                      transform: `rotate(${rotation}deg)`,
                      transition: spinning
                        ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.10, 0.86, 0.16, 1)`
                        : 'none',
                      willChange: 'transform',
                    }}
                  >
                    <svg viewBox="0 0 300 300" className="w-full h-full">
                      <defs>
                        <linearGradient id="divineGoldRim" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#F5DEB0" />
                          <stop offset="35%" stopColor="#D4AF6A" />
                          <stop offset="70%" stopColor="#9A7231" />
                          <stop offset="100%" stopColor="#E9CC8B" />
                        </linearGradient>
                        <radialGradient id="divineHubGlow" cx="45%" cy="35%" r="65%">
                          <stop offset="0%" stopColor="#2F4C35" />
                          <stop offset="100%" stopColor="#162619" />
                        </radialGradient>
                      </defs>

                      {/* Outer Metallic Gold Bezel */}
                      <circle cx="150" cy="150" r="148" fill="url(#divineGoldRim)" />
                      <circle cx="150" cy="150" r="136.5" fill="#182A1D" stroke="#F5E3D8" strokeOpacity="0.35" strokeWidth="0.8" />

                      {/* Rim Brass Studs */}
                      {bezelStuds.map((stud, i) => (
                        <circle
                          key={i}
                          cx={stud.cx}
                          cy={stud.cy}
                          r={stud.major ? 2.4 : 1.5}
                          fill={stud.major ? '#F5E3D8' : '#263D2B'}
                          fillOpacity={stud.major ? 0.92 : 0.65}
                        />
                      ))}

                      {/* Curated Reward Wedges */}
                      {rewards.map((reward, idx) => {
                        const startDeg = idx * sliceAngle - 90;
                        const endDeg = startDeg + sliceAngle;
                        const startRad = (startDeg * Math.PI) / 180;
                        const endRad = (endDeg * Math.PI) / 180;
                        const outerR = 134;
                        const x1 = 150 + outerR * Math.cos(startRad);
                        const y1 = 150 + outerR * Math.sin(startRad);
                        const x2 = 150 + outerR * Math.cos(endRad);
                        const y2 = 150 + outerR * Math.sin(endRad);
                        const largeArc = sliceAngle > 180 ? 1 : 0;

                        const midDeg = startDeg + sliceAngle / 2;
                        const midRad = (midDeg * Math.PI) / 180;

                        // Main discount label position (outer band) and botanical almond/saffron dot accent
                        const textR = 88;
                        const tx = 150 + textR * Math.cos(midRad);
                        const ty = 150 + textR * Math.sin(midRad);

                        const subR = 64;
                        const sx = 150 + subR * Math.cos(midRad);
                        const sy = 150 + subR * Math.sin(midRad);

                        const motifR = 117;
                        const mx = 150 + motifR * Math.cos(midRad);
                        const my = 150 + motifR * Math.sin(midRad);

                        const palette = LUXURY_WEDGES[idx % LUXURY_WEDGES.length];
                        const isWinningSlice = !spinning && hasSpun && result?.segmentIndex === idx;

                        return (
                          <g key={reward.id}>
                            <path
                              d={`M 150 150 L ${x1} ${y1} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2} Z`}
                              fill={palette.fill}
                              stroke="#D4AF6A"
                              strokeWidth={isWinningSlice ? '2.2' : '1.1'}
                            />
                            {/* Subtle botanical almond-leaf diamond motif near rim */}
                            <path
                              d="M 0 -5.5 Q 3.5 0 0 5.5 Q -3.5 0 0 -5.5 Z"
                              fill={palette.accent}
                              fillOpacity="0.65"
                              transform={`translate(${mx}, ${my}) rotate(${midDeg + 90})`}
                            />
                            {/* Primary Segment Label */}
                            <text
                              x={tx}
                              y={ty}
                              fill={palette.text}
                              fontSize={rewards.length <= 6 ? '15.5' : '12.5'}
                              fontWeight="700"
                              fontFamily="Playfair Display, Georgia, serif"
                              letterSpacing="0.4"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              transform={`rotate(${midDeg + 90}, ${tx}, ${ty})`}
                            >
                              {reward.label}
                            </text>
                            {/* Subtle Subtitle inside wedge */}
                            {reward.discountPercent > 0 && (
                              <text
                                x={sx}
                                y={sy}
                                fill={palette.subtext}
                                fontSize="7.4"
                                fontWeight="600"
                                letterSpacing="0.8"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                transform={`rotate(${midDeg + 90}, ${sx}, ${sy})`}
                              >
                                PRIVILEGE
                              </text>
                            )}
                          </g>
                        );
                      })}

                      {/* Inner Gold Filigree Ring */}
                      <circle
                        cx="150"
                        cy="150"
                        r="42"
                        fill="none"
                        stroke="#D4AF6A"
                        strokeOpacity="0.45"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                      />

                      {/* Central Brand Medallion Crest */}
                      <circle cx="150" cy="150" r="34" fill="url(#divineGoldRim)" />
                      <circle cx="150" cy="150" r="30" fill="url(#divineHubGlow)" stroke="#F5E3D8" strokeOpacity="0.3" strokeWidth="0.9" />
                      <text
                        x="150"
                        y="146"
                        fill="#F5E3D8"
                        fontSize="13.5"
                        fontWeight="700"
                        fontFamily="Playfair Display, Georgia, serif"
                        letterSpacing="1.6"
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        DO
                      </text>
                      <text
                        x="150"
                        y="161"
                        fill="#E8C987"
                        fontSize="5.4"
                        fontWeight="600"
                        letterSpacing="1.4"
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        DIVINE
                      </text>
                    </svg>
                  </div>
                </div>

                {/* Prominent SPIN NOW Button Directly Below the Wheel */}
                <div className="mt-7 w-full max-w-xs flex flex-col items-center">
                  <button
                    type="button"
                    disabled={!sessionReady || spinning || hasSpun}
                    onClick={handleSpin}
                    className={`w-full py-3.5 px-8 rounded-xl text-sm sm:text-base font-semibold tracking-[0.12em] uppercase inline-flex items-center justify-center gap-2.5 border transition-all shadow-md ${
                      hasSpun
                        ? 'bg-[#192B1D] text-[#E8C987]/80 border-[#D4AF6A]/40 cursor-default'
                        : 'bg-[#A66A3F] hover:bg-[#8C5630] active:scale-[0.99] text-[#F5E3D8] border-[#E8C987]/75 disabled:opacity-55'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-[#F8E4B2]" />
                    <span>
                      {!sessionReady
                        ? 'Preparing Wheel...'
                        : spinning
                          ? 'Spinning...'
                          : hasSpun
                            ? 'Reward Unlocked'
                            : 'SPIN NOW'}
                    </span>
                  </button>
                  {!hasSpun && (
                    <p className="mt-2.5 text-xs text-[#F5E3D8]/75 text-center">
                      Click <strong>SPIN NOW</strong> to draw your one-time Divine Organics privilege coupon.
                    </p>
                  )}
                </div>
              </div>

              {/* Right Column: Craft Narrative, Reward Reveal & Unique Coupon Card */}
              <div className="lg:col-span-6 space-y-5">
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#A66A3F]/35 border border-[#E8C987]/50 px-4 py-3 text-xs sm:text-sm text-[#F5E3D8]"
                  >
                    {errorMsg}
                  </div>
                )}

                {result ? (
                  <div className="rounded-2xl bg-[#182A1D] border border-[#D4AF6A]/65 p-5 sm:p-6 space-y-4 shadow-inner">
                    {result.won && result.coupon ? (
                      <>
                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#E8C987] inline-flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Exclusive Privilege Unlocked</span>
                          </p>
                          <h2 className="font-serif text-xl sm:text-2xl text-[#F5E3D8] leading-snug">
                            Congratulations! You&apos;ve unlocked a special reward from Divine Organics.
                          </h2>
                        </div>

                        {/* Winning Discount Highlight */}
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#263D2B] border border-[#D4AF6A]/40 px-4 py-3">
                          <div>
                            <p className="text-xs text-[#F5E3D8]/75">Your Verified Discount</p>
                            <p className="font-serif text-2xl font-semibold text-[#E8C987]">
                              {result.coupon.discountPercent}% OFF{' '}
                              <span className="text-xs font-sans font-normal text-[#F5E3D8]/80">
                                on Product Subtotal
                              </span>
                            </p>
                          </div>
                          {couponRedeemed ? (
                            <span className="px-2.5 py-1 rounded-md bg-[#A66A3F]/35 border border-[#E8C987]/40 text-xs font-semibold text-[#F5E3D8]">
                              Already Used
                            </span>
                          ) : couponExpired ? (
                            <span className="px-2.5 py-1 rounded-md bg-[#A66A3F]/35 border border-[#E8C987]/40 text-xs font-semibold text-[#F5E3D8]">
                              Expired
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-md bg-[#A66A3F] text-xs font-semibold text-[#F5E3D8]">
                              Active · Single Use
                            </span>
                          )}
                        </div>

                        {/* Unique Coupon Code + Prominent COPY CODE Button */}
                        <div className="rounded-xl bg-[#F5E3D8] border-2 border-dashed border-[#A66A3F] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#8C5630]">
                              Your Unique Coupon Code
                            </span>
                            <span className="block font-mono text-base sm:text-lg font-bold tracking-wider text-[#263D2B] break-all">
                              {result.coupon.code}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={copyCode}
                            className="px-4 py-2.5 rounded-lg bg-[#263D2B] hover:bg-[#192B1D] text-[#F5E3D8] text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors"
                          >
                            {copied ? <Check className="w-4 h-4 text-[#E8C987]" /> : <Copy className="w-4 h-4 text-[#E8C987]" />}
                            <span>{copied ? 'COPIED' : 'COPY CODE'}</span>
                          </button>
                        </div>

                        {/* Eligibility & Rules */}
                        <ul className="space-y-1 text-xs text-[#F5E3D8]/80 leading-relaxed">
                          <li>
                            • Valid until{' '}
                            <strong className="text-[#F5E3D8]">
                              {new Date(result.coupon.expiresAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </strong>
                            {result.coupon.minOrderAmount > 0
                              ? ` · Min. product subtotal ₹${result.coupon.minOrderAmount.toLocaleString('en-IN')}`
                              : ''}
                          </li>
                          <li>
                            • Discount deducts strictly from your product subtotal. Delivery charges remain unchanged.
                          </li>
                          <li>
                            • Valid for both Online Payment / Pay Now and Cash on Delivery (COD) checkout.
                          </li>
                        </ul>

                        {/* Action Buttons */}
                        {!couponRedeemed && !couponExpired && (
                          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                            <button
                              type="button"
                              onClick={() => applyAndShop(true)}
                              className="flex-1 py-3 px-5 rounded-xl bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                            >
                              <ShoppingBag className="w-4 h-4" />
                              <span>{cartCount > 0 ? 'Apply & Go to Checkout' : 'Apply & Browse Products'}</span>
                            </button>
                            <Link
                              to="/products"
                              className="py-3 px-5 rounded-xl border border-[#D4AF6A]/55 text-[#F5E3D8] text-xs sm:text-sm font-medium text-center hover:bg-[#263D2B] transition-colors"
                            >
                              Explore Collection
                            </Link>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="space-y-3">
                        <h2 className="font-serif text-xl text-[#F5E3D8]">{result.reward.label}</h2>
                        <p className="text-sm text-[#F5E3D8]/80 leading-relaxed">
                          {result.message ||
                            'Thank you for spinning with Divine Organics. Explore our pure Kashmiri selections.'}
                        </p>
                        <Link
                          to="/products"
                          className="inline-block px-5 py-2.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs sm:text-sm font-semibold transition-colors"
                        >
                          Shop Divine Organics
                        </Link>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#E8C987]">
                        Artisanal Kashmiri Harvests
                      </p>
                      <h2 className="mt-1.5 font-serif text-2xl sm:text-3xl text-[#F5E3D8] leading-snug">
                        A Curated Courtesy for Every Guest
                      </h2>
                      <p className="mt-2.5 text-sm text-[#F5E3D8]/80 leading-relaxed">
                        Spin the {storefront.brandName || 'Divine Organics'} privilege wheel to receive a
                        personal, server-verified coupon code for your order of Mamra almonds, Kashmiri saffron,
                        pure valley honey, cold-pressed oils, and Raya botanicals.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="rounded-xl bg-[#182A1D] border border-[#D4AF6A]/30 p-3.5">
                        <p className="font-semibold text-[#E8C987]">Independent Guest Session</p>
                        <p className="mt-1 text-[#F5E3D8]/75 leading-relaxed">
                          Works instantly without registration. Your unique code stays saved if you refresh.
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#182A1D] border border-[#D4AF6A]/30 p-3.5">
                        <p className="font-semibold text-[#E8C987]">Online &amp; COD Eligible</p>
                        <p className="mt-1 text-[#F5E3D8]/75 leading-relaxed">
                          Applies cleanly to product subtotal on both Online Payment and Cash on Delivery.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#182A1D]/80 border border-[#F5E3D8]/15 px-4 py-3 text-xs text-[#F5E3D8]/80">
                      <span className="font-semibold text-[#E8C987]">How to redeem:</span> Click{' '}
                      <strong className="text-[#F5E3D8]">SPIN NOW</strong>, copy your unique coupon code, and enter it
                      under <em>&ldquo;Have a Coupon Code?&rdquo;</em> at checkout.
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
