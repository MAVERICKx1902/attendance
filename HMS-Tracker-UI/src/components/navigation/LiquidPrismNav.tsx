import React from 'react'
import { motion } from 'framer-motion'
import { Clock, Calendar, Sparkles, LayoutGrid, ChevronRight, Layers } from 'lucide-react'

export type EmployeeTabId = 'biometric' | 'attendance' | 'leave_tracker'

export interface LiquidPrismNavProps {
  activeTab: EmployeeTabId
  onChangeTab: (tab: EmployeeTabId) => void
  layout?: 'sidebar' | 'bottom'
  onToggleLayout?: () => void
  empName?: string
  empId?: string
  department?: string
}

export const NAV_ITEMS = [
  {
    id: 'biometric' as const,
    label: 'Biometric Punch Records',
    shortLabel: 'Punches',
    subtitle: 'Raw punches & punch spans',
    icon: Clock,
  },
  {
    id: 'attendance' as const,
    label: 'Daily Attendance',
    shortLabel: 'Calendar',
    subtitle: 'Monthly grid & overtime calculation',
    icon: Calendar,
  },
  {
    id: 'leave_tracker' as const,
    label: 'Advance Leave',
    shortLabel: 'Advance Leave',
    subtitle: 'Leave quotas & applications',
    icon: Sparkles,
  },
]

export function LiquidPrismNav({
  activeTab,
  onChangeTab,
  layout = 'sidebar',
  onToggleLayout,
  empName,
  empId,
  department,
}: LiquidPrismNavProps) {
  // If explicitly requested as bottom dock, render Golden Gate Liquid Glass bottom pill dock
  if (layout === 'bottom') {
    return (
      <div className="sticky bottom-4 z-30 flex items-center justify-center pt-2 pb-2 pointer-events-none w-full px-3">
        <div className="pointer-events-auto relative inline-flex items-center gap-1.5 p-1.5 rounded-full golden-gate-glass select-none overflow-x-auto overflow-y-hidden max-w-full">
          {NAV_ITEMS.map((tab) => {
            const isActive = activeTab === tab.id
            const Icon = tab.icon

            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`relative z-10 px-3.5 sm:px-4 py-2 rounded-full text-xs font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer select-none whitespace-nowrap outline-none active:scale-[0.96] ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/10 hover:shadow-[0_2px_8px_rgba(0,0,0,0.04),inset_0_1px_1px_rgba(255,255,255,0.8)] dark:hover:shadow-[0_2px_8px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.1)]'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeLiquidPrismPillBottom"
                    transition={{
                      type: 'spring',
                      stiffness: 450,
                      damping: 34,
                      mass: 0.8,
                    }}
                    className="absolute inset-0 rounded-full golden-gate-molten-sapphire pointer-events-none overflow-hidden z-0"
                  >
                    {/* Convex Lens Specular Glare Arc */}
                    <div className="absolute inset-x-0 top-0 h-[60%] bg-[radial-gradient(ellipse_85%_70%_at_50%_0%,rgba(255,255,255,0.7)_0%,rgba(255,255,255,0.12)_60%,transparent_100%)] pointer-events-none rounded-t-full" />
                    {/* Bottom Internal Caustic Exit Light */}
                    <div className="absolute inset-x-3 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none" />
                  </motion.div>
                )}

                <span className="relative z-10 flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.shortLabel}</span>
                </span>
              </button>
            )
          })}

          {onToggleLayout && (
            <div className="flex items-center pl-1 border-l border-slate-300/70 dark:border-white/15 ml-0.5">
              <button
                onClick={onToggleLayout}
                title="Dock navigation as Left Sidebar"
                className="p-2 rounded-full text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 hover:bg-white/50 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  // --- VERTICAL LEFT SIDEBAR LAYOUT (macOS Golden Gate Liquid Glass) ---
  return (
    <aside className="w-full md:w-[260px] lg:w-[270px] shrink-0 sticky top-20 self-start z-20">
      <div className="relative rounded-3xl golden-gate-glass p-3 overflow-hidden transition-all duration-300">
        
        {/* Subtle Ambient Liquid Glass Prismatic Highlight along Top Edge */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[var(--theme-accent-light)]/50 to-transparent pointer-events-none" />

        {/* Sidebar Header: Brand & View Indicator */}
        <div className="px-3 pt-2 pb-3 border-b border-slate-200/80 dark:border-white/10 mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg golden-gate-molten-sapphire theme-molten-pill flex items-center justify-center text-white shadow-xs">
              <Layers className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="text-[10px] font-extrabold tracking-wider uppercase text-slate-400 dark:text-slate-400">
                Portal Navigation
              </div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <span>Views</span>
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
            </div>
          </div>

          {onToggleLayout && (
            <button
              onClick={onToggleLayout}
              title="Switch to bottom floating dock"
              className="text-[11px] px-2 py-1 rounded-lg text-slate-500 dark:text-slate-400 hover:text-theme-accent hover:bg-white/60 dark:hover:bg-white/10 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
            >
              <LayoutGrid className="w-3 h-3" />
              <span className="hidden xl:inline text-[10px]">Bottom Dock</span>
            </button>
          )}
        </div>

        {/* Navigation Items: Golden Gate Liquid Glass Pills */}
        <div className="flex flex-col gap-1.5 relative">
          {NAV_ITEMS.map((tab) => {
            const isActive = activeTab === tab.id
            const Icon = tab.icon

            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`relative w-full px-3.5 py-3 rounded-2xl text-left transition-all duration-200 flex items-center justify-between group cursor-pointer select-none outline-none active:scale-[0.98] ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/10'
                }`}
              >
                {/* Physical Sliding Liquid Prism Pill */}
                {isActive && (
                  <motion.div
                    layoutId="activeLiquidPrismPillVertical"
                    transition={{
                      type: 'spring',
                      stiffness: 450,
                      damping: 34,
                      mass: 0.8,
                    }}
                    className="absolute inset-0 rounded-2xl golden-gate-molten-sapphire theme-molten-pill pointer-events-none overflow-hidden z-0"
                  >
                    {/* Convex Lens Top Glare */}
                    <div className="absolute inset-x-0 top-0 h-[55%] bg-[radial-gradient(ellipse_90%_70%_at_50%_0%,rgba(255,255,255,0.65)_0%,rgba(255,255,255,0.12)_60%,transparent_100%)] pointer-events-none rounded-t-2xl" />
                    {/* Bottom Internal Caustic Exit Light */}
                    <div className="absolute inset-x-4 bottom-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none" />
                  </motion.div>
                )}

                {/* Content: Icon + Label + Subtitle */}
                <div className="relative z-10 flex items-center gap-3 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-200 ${
                      isActive
                        ? 'bg-white/20 text-white shadow-xs'
                        : 'bg-white/50 dark:bg-white/5 text-slate-500 dark:text-slate-400 group-hover:text-theme-accent group-hover:bg-slate-100 dark:group-hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                  </div>

                  <div className="min-w-0">
                    <div className="text-[13px] font-bold tracking-tight truncate">
                      {tab.label}
                    </div>
                    <div
                      className={`text-[10px] truncate transition-colors duration-200 ${
                        isActive
                          ? 'text-white/90'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {tab.subtitle}
                    </div>
                  </div>
                </div>

                {/* Trailing indicator */}
                <div className="relative z-10 shrink-0 pl-1">
                  {isActive ? (
                    <div className="w-1.5 h-1.5 rounded-full bg-white shadow-xs" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-60 transition-opacity" />
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {/* Footer info in sidebar */}
        {(empName || empId) && (
          <div className="mt-3 pt-3 border-t border-slate-200/80 dark:border-white/10 px-2 flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 font-mono">
            <span className="truncate max-w-[150px]">ID: {empId || '—'}</span>
            <span className="text-[10px] uppercase font-sans font-bold px-1.5 py-0.5 rounded-md theme-accent-badge">
              Live
            </span>
          </div>
        )}
      </div>
    </aside>
  )
}
