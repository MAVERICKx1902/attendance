import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Fingerprint, Plane } from 'lucide-react'
import { getStoredLeaveRequests } from '../../utils/leaveRequestStore'
import { formatHoursToHM, parseDurationToHours } from '../../utils/durationUtils'

interface Props {
  dates: string[]
  logMap: Map<string, any>
  statusFor: (dateStr: string) => { status: string; display: string; title: string; dayLog: any }
  empName: string
  onLeaveClick?: (dateStr: string) => void
}

// iPod Cover Flow: center card front, sides rotateY into distance + reflection.
export function DailyLogCoverFlow({ dates, logMap, statusFor, empName, onLeaveClick }: Props) {
  const [index, setIndex] = useState(() => Math.min(dates.length - 1, Math.max(0, Math.floor(dates.length / 2))))
  const [leaves, setLeaves] = useState(() => { try { return getStoredLeaveRequests() } catch { return [] } })
  const stageRef = useRef<HTMLDivElement>(null)
  const wheelAccum = useRef(0)
  const wheelTimer = useRef<any>(null)

  useEffect(() => {
    const h = () => { try { setLeaves(getStoredLeaveRequests()) } catch {} }
    window.addEventListener('leave-requests-changed', h)
    window.addEventListener('storage', h)
    return () => {
      window.removeEventListener('leave-requests-changed', h)
      window.removeEventListener('storage', h)
    }
  }, [])

  const go = useCallback((d: number) => {
    setIndex(i => Math.min(dates.length - 1, Math.max(0, i + d)))
  }, [dates.length])

  // Two-finger trackpad swipe = wheel deltaX (or shift+wheel). Accumulate to step once per flick.
  const onWheel = useCallback((e: React.WheelEvent) => {
    const dx = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0)
    if (Math.abs(dx) < 4) return
    e.preventDefault()
    wheelAccum.current += dx
    if (wheelTimer.current) return
    wheelTimer.current = setTimeout(() => {
      const steps = Math.sign(wheelAccum.current) * Math.min(3, Math.max(1, Math.round(Math.abs(wheelAccum.current) / 40)))
      wheelAccum.current = 0
      wheelTimer.current = null
      go(steps)
    }, 90)
  }, [go])

  // Keyboard arrows
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    el.tabIndex = 0
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
      else if (e.key === 'Home') setIndex(0)
      else if (e.key === 'End') setIndex(dates.length - 1)
    }
    el.addEventListener('keydown', onKey)
    return () => el.removeEventListener('keydown', onKey)
  }, [go, dates.length])

  // Touch: horizontal drag to spin
  const touchX = useRef<number | null>(null)
  const onTouchStart = (e: React.TouchEvent) => { touchX.current = e.touches[0].clientX }
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchX.current == null) return
    const dx = e.touches[0].clientX - touchX.current
    if (Math.abs(dx) > 48) { go(dx < 0 ? 1 : -1); touchX.current = e.touches[0].clientX }
  }

  const leaveFor = useMemo(() => {
    const m = new Map<string, any>()
    dates.forEach(d => {
      const hit = leaves.find((r: any) => d >= r.start_date && d <= r.end_date)
      if (hit) m.set(d, hit)
    })
    return m
  }, [dates, leaves])

  const visible = useMemo(() => {
    const out: { d: string; offset: number }[] = []
    for (let o = -4; o <= 4; o++) {
      const i = index + o
      if (i >= 0 && i < dates.length) out.push({ d: dates[i], offset: o })
    }
    return out
  }, [index, dates])

  const cur = dates[index]
  const curInfo = cur ? statusFor(cur) : null
  const curLeave = cur ? leaveFor.get(cur) : null

  return (
    <div className="select-none">
      <div
        ref={stageRef}
        onWheel={onWheel}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={() => (touchX.current = null)}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-slate-950 via-slate-900 to-black border border-slate-800 outline-none"
        style={{ perspective: '1200px', height: 300 }}
        aria-label={`Cover flow daily log for ${empName}. Use left and right arrows to spin days.`}
      >
        {/* glossy top sheen */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-white/10 to-transparent z-20" />
        <div className="absolute inset-0 flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
          {visible.map(({ d, offset }) => {
            const info = statusFor(d)
            const lv = leaveFor.get(d)
            const dayLog = info.dayLog
            const abs = Math.abs(offset)
            const isC = offset === 0
            const x = offset * 150
            const z = -abs * 130
            const ry = offset === 0 ? 0 : offset < 0 ? 62 : -62
            const scale = isC ? 1 : Math.max(0.55, 0.85 - abs * 0.09)
            const opacity = abs > 3 ? 0 : 1 - abs * 0.18
            const punch = dayLog?.first_punch && dayLog.first_punch !== '00:00:00' ? String(dayLog.first_punch).substring(0, 5) : '--:--'
            const out = dayLog?.last_punch && dayLog.last_punch !== '00:00:00' ? String(dayLog.last_punch).substring(0, 5) : '--:--'
            const dur = formatHoursToHM(parseDurationToHours(dayLog?.duration ?? 0))
            return (
              <motion.div
                key={d}
                onClick={() => !isC && setIndex(index + offset)}
                initial={false}
                animate={{ x, z, rotateY: ry, scale, opacity, zIndex: 50 - abs }}
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                style={{ transformStyle: 'preserve-3d', position: 'absolute' }}
                className={`w-44 shrink-0 cursor-pointer rounded-xl border p-3 backdrop-blur ${isC
                  ? 'bg-slate-800/95 border-indigo-400/60 shadow-[0_20px_60px_rgba(99,102,241,0.35)]'
                  : 'bg-slate-900/80 border-slate-700'}`}
                title={`${d} • ${info.title}`}
              >
                <div className="text-center">
                  <div className="font-mono text-[10px] text-slate-400">{new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</div>
                  <div className="mt-1 text-2xl font-black text-white">{info.display}</div>
                  {isC ? (
                    <div className="mt-2 space-y-1.5 text-left text-[11px]">
                      <div className="flex items-center gap-1.5 rounded-lg bg-black/40 px-2 py-1 text-emerald-300">
                        <Fingerprint className="h-3 w-3" /> {punch} → {out} • {dur}
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); onLeaveClick?.(d) }}
                        className="flex w-full items-center gap-1.5 rounded-lg bg-black/40 px-2 py-1 text-left text-purple-300 hover:bg-black/60"
                      >
                        <Plane className="h-3 w-3" />
                        {lv ? `${lv.leave_type} ${lv.status}` : (['PL','CL','SL','½CL','½SL','½PL','¾CL','¾SL','¾PL'].includes(info.status) ? `${info.status} leave` : 'No leave')}
                      </button>
                    </div>
                  ) : (
                    <div className="mt-1 text-[10px] text-slate-400">
                      {offset < 0 ? `⏱ ${punch} → ${out}` : `✈ ${lv ? lv.leave_type + ' ' + lv.status : info.status}`}
                    </div>
                  )}
                </div>
                {/* reflection */}
                <div
                  className="pointer-events-none mx-auto mt-2 h-10 w-full rounded-b-xl opacity-30"
                  style={{ background: 'linear-gradient(to bottom, rgba(255,255,255,0.25), transparent)', transform: 'scaleY(-1)', filter: 'blur(0.5px)' }}
                />
              </motion.div>
            )
          })}
        </div>
        {/* caption like "Unknown Album" */}
        <div className="absolute inset-x-0 bottom-2 z-20 text-center">
          <div className="text-sm font-bold text-white">{cur ? new Date(cur + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) : ''}</div>
          <div className="font-mono text-[11px] text-slate-400">{curInfo ? `${curInfo.title}` : ''}{curLeave ? ` • ${curLeave.leave_type} ${curLeave.status}` : ''}</div>
        </div>
        {/* arrows */}
        <button onClick={() => go(-1)} aria-label="Previous day" className="absolute left-2 top-1/2 z-30 -translate-y-1/2 rounded-full bg-white/10 px-2.5 py-1.5 text-white hover:bg-white/25">‹</button>
        <button onClick={() => go(1)} aria-label="Next day" className="absolute right-2 top-1/2 z-30 -translate-y-1/2 rounded-full bg-white/10 px-2.5 py-1.5 text-white hover:bg-white/25">›</button>
      </div>
      <div className="mt-2 flex items-center justify-center gap-2 text-[11px] text-slate-400">
        <span className="rounded-full bg-slate-800 px-2 py-0.5 font-mono">{index + 1} / {dates.length}</span>
        <span>2-finger swipe / drag / ← → to spin • click a side day to focus</span>
      </div>
      {/* drag strip for mouse flick */}
      <motion.div
        className="mt-1 h-8 cursor-ew-resize rounded-xl bg-slate-900/60 border border-slate-800"
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.6}
        onDragEnd={(_, info) => {
          const steps = Math.round(-info.offset.x / 90) || (info.velocity.x < -200 ? 1 : info.velocity.x > 200 ? -1 : 0)
          if (steps !== 0) go(steps)
        }}
        title="Flick to spin days"
      >
        <div className="flex h-full items-center justify-center gap-1">
          {dates.map((d, i) => (
            <button
              key={d}
              aria-label={`Go to ${d}`}
              onClick={() => setIndex(i)}
              className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-indigo-400' : 'w-1.5 bg-slate-600 hover:bg-slate-400'}`}
            />
          ))}
        </div>
      </motion.div>
    </div>
  )
}

export default DailyLogCoverFlow
