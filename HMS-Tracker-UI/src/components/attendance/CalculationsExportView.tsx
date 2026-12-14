import React, { useState, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileSpreadsheet, Download, ArrowDownToLine, Calendar, CheckCircle2, Database,
  Sparkles, Layers, Table, ChevronRight, ChevronDown, Clock,
  Users, FileText, Check, Loader2, Shield, ArrowRight,
  Upload, X, FolderOpen, Save, Play, FileCode2, Info,
  RefreshCw, CheckCircle, Award, ListFilter, AlertCircle
} from 'lucide-react'
import { useAttendanceStore } from '../../store/AttendanceStore'
import { LiquidMetalButton } from '../shared/LiquidMetalButton'

interface MonthItem {
  month: string
  label: string
  logs_count: number
  start_date: string
  end_date: string
}

interface CalculationsExportViewProps {
  user?: any
  showToast?: (msg: string, type?: 'success' | 'error' | 'info') => void
  onNavigateToMatrix?: (month?: string) => void
  // Optional legacy manual props
  manualProps?: {
    excelFile: any
    removeExcelFile: () => void
    handleSelectExcelFile: () => void
    excelInputRef: any
    handleExcelFile: (f: File) => void
    leaveBalancesFile: any
    removeLeaveBalancesFile: () => void
    handleSelectLeaveBalancesFile: () => void
    leaveBalancesInputRef: any
    handleLeaveBalancesFile: (f: File) => void
    onDropLeave: (e: any) => void
    outputFileName: string
    setOutputFileName: (s: string) => void
    selectSaveLocation: () => void
    outputFolder: string
    openFolderNative: () => void
    processNow: () => void
    workbook: any
    config: any
    isProcessing: boolean
    showPyPreview: boolean
    setShowPyPreview: (b: boolean) => void
    pythonFile: any
    pythonContent: string
  }
}

export function CalculationsExportView({
  user,
  showToast,
  onNavigateToMatrix,
  manualProps
}: CalculationsExportViewProps) {
  const store = useAttendanceStore()
  
  // State for available months fetched from DB
  const [dbMonths, setDbMonths] = useState<MonthItem[]>([])
  const [isLoadingMonths, setIsLoadingMonths] = useState<boolean>(true)
  
  // Currently selected export month (defaults to store.selectedMonth or latest DB month)
  const [selectedMonth, setSelectedMonth] = useState<string>(store.selectedMonth || '2026-10')
  const [customFileName, setCustomFileName] = useState<string>('')
  
  // Export status state
  const [isExporting, setIsExporting] = useState<boolean>(false)
  const [exportStep, setExportStep] = useState<string>('')
  const [lastExportedFile, setLastExportedFile] = useState<{ name: string; time: string; size?: string } | null>(null)
  
  // Software upload template export status state
  const [isExportingTemplate, setIsExportingTemplate] = useState<boolean>(false)
  const [templateExportStep, setTemplateExportStep] = useState<string>('')
  const [lastExportedTemplate, setLastExportedTemplate] = useState<{ name: string; time: string; size?: string } | null>(null)
  const [templateFormat, setTemplateFormat] = useState<'xlsx' | 'csv'>('xlsx')
  
  // Collapsible toggle for legacy manual file importer
  const [showManualImport, setShowManualImport] = useState<boolean>(false)

  // Fetch available months from live DB API
  const fetchMonthsList = async () => {
    setIsLoadingMonths(true)
    try {
      const res = await fetch('/api/months')
      if (res.ok) {
        const data = await res.json()
        if (data && data.success && Array.isArray(data.months)) {
          setDbMonths(data.months)
          // If current selectedMonth not in list and we have months, pick latest or keep current if valid
          const exists = data.months.some((m: MonthItem) => m.month === selectedMonth)
          if (!exists && data.months.length > 0) {
            setSelectedMonth(data.months[data.months.length - 1].month)
          }
          return
        }
      }
    } catch (err) {
      console.warn('Could not fetch months from /api/months:', err)
    } finally {
      setIsLoadingMonths(false)
    }

    // Fallback: build from store.availableMonths
    const fallbackMonths: MonthItem[] = (store.availableMonths || ['2026-08', '2026-09', '2026-10']).map((m: string) => {
      const [y, mon] = m.split('-')
      const d = new Date(parseInt(y), parseInt(mon) - 1, 1)
      const label = d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      return {
        month: m,
        label,
        logs_count: 0,
        start_date: `${m}-01`,
        end_date: `${m}-28`
      }
    })
    setDbMonths(fallbackMonths)
    setIsLoadingMonths(false)
  }

  useEffect(() => {
    fetchMonthsList()
  }, [])

  // Sync with store selectedMonth if changed externally
  useEffect(() => {
    if (store.selectedMonth && !selectedMonth) {
      setSelectedMonth(store.selectedMonth)
    }
  }, [store.selectedMonth])

  // Get active month metadata
  const activeMonthMeta = useMemo(() => {
    const found = dbMonths.find(m => m.month === selectedMonth)
    if (found) return found
    const [y, mon] = (selectedMonth || '2026-08').split('-')
    const d = new Date(parseInt(y || '2026'), parseInt(mon || '8') - 1, 1)
    return {
      month: selectedMonth,
      label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      logs_count: 0,
      start_date: `${selectedMonth}-01`,
      end_date: `${selectedMonth}-31`
    }
  }, [dbMonths, selectedMonth])

  // Calculate default filename based on selected month
  const defaultFileName = useMemo(() => {
    const formatted = (selectedMonth || '2026-08').replace('-', '_')
    return `Calculations_${formatted}.xlsx`
  }, [selectedMonth])

  // Trigger export from backend
  const handleExportCalculations = async () => {
    if (!selectedMonth) {
      showToast?.('Please select a target month to export', 'error')
      return
    }

    setIsExporting(true)
    setExportStep('Connecting to AUTOCRAT ENGINEERS PostgreSQL database...')

    try {
      // Step 1: Request export generator
      setExportStep('Querying biometric logs, active staff & compiling 5-sheet workbook...')
      
      const startTime = Date.now()
      const response = await fetch(`/api/export-calculations?month=${encodeURIComponent(selectedMonth)}`)
      
      if (!response.ok) {
        let errMsg = `Export generation failed (Status ${response.status})`
        try {
          const errData = await response.json()
          if (errData && errData.error) errMsg = errData.error
        } catch (_) {}
        throw new Error(errMsg)
      }

      setExportStep('Receiving file stream & packaging Calculations.xlsx...')
      const blob = await response.blob()
      
      // Calculate human readable file size
      const sizeMb = (blob.size / (1024 * 1024)).toFixed(2)
      const sizeKb = (blob.size / 1024).toFixed(0)
      const sizeStr = blob.size > 1024 * 1024 ? `${sizeMb} MB` : `${sizeKb} KB`

      // Determine final download file name
      const targetName = (customFileName.trim() ? customFileName.trim() : defaultFileName)
      const finalFileName = targetName.endsWith('.xlsx') ? targetName : `${targetName}.xlsx`

      // Trigger native browser download
      const downloadUrl = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = finalFileName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(downloadUrl)

      const durationSec = ((Date.now() - startTime) / 1000).toFixed(1)
      const nowStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      setLastExportedFile({
        name: finalFileName,
        time: nowStr,
        size: sizeStr
      })

      showToast?.(`✅ ${finalFileName} (${sizeStr}) downloaded successfully in ${durationSec}s!`, 'success')
    } catch (err: any) {
      console.error('Calculations Export Error:', err)
      showToast?.(`Export Error: ${err.message || 'Failed to generate workbook'}`, 'error')
    } finally {
      setIsExporting(false)
      setExportStep('')
    }
  }

  // Trigger Software Upload Template export from backend
  const handleExportUploadTemplate = async (templateOnly = false, formatOverride?: 'xlsx' | 'csv') => {
    if (!selectedMonth) {
      showToast?.('Please select a target month', 'error')
      return
    }

    const fmt = formatOverride || templateFormat
    setIsExportingTemplate(true)
    setTemplateExportStep(`Connecting to database & preparing Software Upload format (.${fmt})...`)

    try {
      setTemplateExportStep(`Querying leave records & formatting 10-column schema (.${fmt})...`)
      const startTime = Date.now()
      const url = `/api/export-upload-template?month=${encodeURIComponent(selectedMonth)}&format=${fmt}${templateOnly ? '&template_only=true' : ''}`
      const response = await fetch(url)

      if (!response.ok) {
        let errMsg = `Template generation failed (Status ${response.status})`
        try {
          const errData = await response.json()
          if (errData && errData.error) errMsg = errData.error
        } catch (_) {}
        throw new Error(errMsg)
      }

      setTemplateExportStep(`Generating Software_Upload_Template.${fmt}...`)
      const blob = await response.blob()

      const sizeMb = (blob.size / (1024 * 1024)).toFixed(2)
      const sizeKb = (blob.size / 1024).toFixed(0)
      const sizeStr = blob.size > 1024 * 1024 ? `${sizeMb} MB` : `${sizeKb} KB`

      const formattedMonth = (selectedMonth || '2026-08').replace('-', '_')
      const finalFileName = templateOnly 
        ? `Software_Upload_Template_Blank.${fmt}` 
        : `Software_Upload_Template_${formattedMonth}.${fmt}`

      const downloadUrl = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = finalFileName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      window.URL.revokeObjectURL(downloadUrl)

      const durationSec = ((Date.now() - startTime) / 1000).toFixed(1)
      const nowStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      setLastExportedTemplate({
        name: finalFileName,
        time: nowStr,
        size: sizeStr
      })

      showToast?.(`✅ ${finalFileName} (${sizeStr}) downloaded successfully in ${durationSec}s!`, 'success')
    } catch (err: any) {
      console.error('Software Upload Template Export Error:', err)
      showToast?.(`Export Error: ${err.message || 'Failed to export upload template'}`, 'error')
    } finally {
      setIsExportingTemplate(false)
      setTemplateExportStep('')
    }
  }

  // Handle month selection & optionally synchronize with store
  const handleSelectMonth = (mStr: string) => {
    setSelectedMonth(mStr)
    store.setSelectedMonth(mStr)
  }

  const sheetSpecs = [
    {
      sheet: 'Monthly_BasicReportForEmployee',
      icon: Table,
      color: 'from-blue-600 to-indigo-600',
      badge: 'Main Matrix',
      description: 'Daily attendance matrix with Day & Date header (Row 5 & 6) and auto-calculated formula counters: P, A, LOP, CL, PL, SL, COFF, H, HP, WO, WOP.'
    },
    {
      sheet: 'Attendance Export logs',
      icon: FileSpreadsheet,
      color: 'from-cyan-600 to-blue-600',
      badge: 'Raw Punches',
      description: 'Complete biometric punch logs including DOJ, Shift, In/Out punches, Duration, LateBy, EarlyBy, and Punch records strings.'
    },
    {
      sheet: 'Leave Summary',
      icon: Award,
      color: 'from-emerald-600 to-teal-600',
      badge: 'Quotas & Balances',
      description: 'Employee-wise leave quota balances for PL, CL, SL, RHO, COFF, and LOP.'
    },
    {
      sheet: 'Employees',
      icon: Users,
      color: 'from-purple-600 to-indigo-600',
      badge: 'Master List',
      description: 'Active staff directory with Employee Code, Employee Name, Department, Designation, DOJ, and Active Status.'
    },
    {
      sheet: 'File format to upload & Leave rules',
      icon: FileText,
      color: 'from-amber-600 to-orange-600',
      badge: 'Policies',
      description: 'Standard HR leave rules policy breakdown and upload structure template.'
    }
  ]

  return (
    <div className="w-full space-y-6 animate-fadeIn pb-12">
      {/* Top Banner / Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/20 p-6 md:p-8 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-16 w-64 h-64 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold backdrop-blur-md">
              <Database className="w-3.5 h-3.5 text-cyan-400" />
              <span>Live Database Export Engine</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-1" />
              <span className="text-[10px] text-emerald-400 uppercase font-mono">AUTOCRAT ENGINEERS DB</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
              <span>Export Calculations.xlsx</span>
              <span className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-lg bg-indigo-600/50 border border-indigo-400/40 text-white">
                5-Sheet Official Format
              </span>
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Generate the exact official multi-sheet <span className="font-semibold text-white font-mono">Calculations.xlsx</span> directly from live PostgreSQL database records. No manual Excel file upload is required as all punch logs, employees, and balances are already synchronized in the database.
            </p>
          </div>

          {/* Quick Action Badges */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 self-start md:self-center shrink-0">
            <button
              onClick={fetchMonthsList}
              disabled={isLoadingMonths}
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold border border-white/15 flex items-center justify-center gap-2 transition-all cursor-pointer"
              title="Refresh available months from database"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingMonths ? 'animate-spin text-cyan-400' : ''}`} />
              <span>Refresh Months</span>
            </button>
            {onNavigateToMatrix && (
              <button
                onClick={() => onNavigateToMatrix(selectedMonth)}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Table className="w-3.5 h-3.5" />
                <span>View in Matrix</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Month Selector & Export Action */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Month Selector (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white dark:bg-[#111726] rounded-3xl p-6 border border-slate-200/80 dark:border-white/10 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">Select Attendance Month</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Choose which month's attendance mathematics & logs to compile
                  </p>
                </div>
              </div>

              {/* Native Dropdown Selector for Fast Switching */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hidden sm:inline">Jump to:</span>
                <select
                  value={selectedMonth}
                  onChange={(e) => handleSelectMonth(e.target.value)}
                  className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
                >
                  {dbMonths.map((m) => (
                    <option key={m.month} value={m.month}>
                      {m.label} ({m.month})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Visual Month Selector Cards Grid */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                  Available Database Periods ({dbMonths.length})
                </span>
                {isLoadingMonths && (
                  <span className="text-xs text-indigo-500 flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Fetching DB records...
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {dbMonths.map((item) => {
                  const isSelected = selectedMonth === item.month
                  return (
                    <button
                      key={item.month}
                      onClick={() => handleSelectMonth(item.month)}
                      className={`relative text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'bg-gradient-to-br from-indigo-50 to-blue-50/80 dark:from-indigo-950/60 dark:to-blue-950/40 border-indigo-500 ring-2 ring-indigo-500/30 shadow-md shadow-indigo-500/10'
                          : 'bg-slate-50/70 hover:bg-slate-100/80 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 border-slate-200 dark:border-white/5 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className={`font-bold text-sm ${isSelected ? 'text-indigo-900 dark:text-indigo-200' : 'text-slate-800 dark:text-slate-200'}`}>
                            {item.label}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {item.month}
                          </div>
                        </div>
                        {isSelected ? (
                          <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                            <Check className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full border border-slate-300 dark:border-slate-700 shrink-0" />
                        )}
                      </div>

                      <div className="pt-2 border-t border-slate-200/60 dark:border-white/5 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">Biometric Logs:</span>
                        <span className={`font-mono font-semibold ${isSelected ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-700 dark:text-slate-300'}`}>
                          {item.logs_count > 0 ? Number(item.logs_count).toLocaleString() : 'Ready'}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Selected Month Summary Box */}
            <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shrink-0 shadow-md shadow-indigo-600/20">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold uppercase text-indigo-600 dark:text-indigo-400 tracking-wider">
                    Target Month Selected
                  </div>
                  <div className="text-base font-bold text-slate-900 dark:text-white">
                    {activeMonthMeta.label} ({selectedMonth})
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs">
                {activeMonthMeta.logs_count > 0 && (
                  <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 text-slate-700 dark:text-slate-300">
                    <span className="text-slate-400 font-mono mr-1.5">Logs:</span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 font-mono">
                      {Number(activeMonthMeta.logs_count).toLocaleString()}
                    </span>
                  </div>
                )}
                {activeMonthMeta.start_date && activeMonthMeta.end_date && (
                  <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-indigo-800 text-slate-700 dark:text-slate-300">
                    <span className="text-slate-400 font-mono mr-1.5">Span:</span>
                    <span className="font-semibold">{activeMonthMeta.start_date} to {activeMonthMeta.end_date}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Export Action & File Configuration Card (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white dark:bg-[#111726] rounded-3xl p-6 border border-slate-200/80 dark:border-white/10 shadow-sm space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-200/70 dark:border-white/10 pb-4">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Generate Workbook</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Exact Calculations.xlsx spreadsheet structure
                </p>
              </div>
            </div>

            {/* Target Output File Name Customizer */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>Output File Name (.xlsx)</span>
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono font-medium">Default: Auto</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={customFileName || defaultFileName}
                  onChange={(e) => setCustomFileName(e.target.value)}
                  placeholder={defaultFileName}
                  className="w-full text-xs font-mono font-semibold bg-slate-50 dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-3 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-emerald-500 transition-all pr-10"
                />
                <div className="absolute right-3 top-3 text-emerald-600 dark:text-emerald-400">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                The file will be delivered directly as an Excel attachment into your browser Downloads folder.
              </p>
            </div>

            {/* Export Button CTA */}
            <div className="pt-2 space-y-3">
              <LiquidMetalButton
                onClick={handleExportCalculations}
                theme="emerald"
                disabled={isExporting}
                fullWidth
                height={54}
                icon={isExporting ? (
                  <Loader2 className="w-5 h-5 animate-spin text-teal-400" />
                ) : (
                  <Download className="w-5 h-5 text-emerald-400" />
                )}
              >
                {isExporting ? 'Generating Calculations.xlsx...' : `Download Calculations.xlsx (${activeMonthMeta.label})`}
              </LiquidMetalButton>

              {/* Live Step Progress when exporting */}
              <AnimatePresence>
                {isExporting && exportStep && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="p-3 rounded-xl bg-slate-900 text-slate-200 text-xs font-mono border border-slate-800 flex items-center gap-2.5 shadow-inner"
                  >
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                    <span className="truncate">{exportStep}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Last Exported File Confirmation */}
              {lastExportedFile && !isExporting && (
                <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
                  <div className="flex items-center gap-2.5 truncate">
                    <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div className="truncate">
                      <div className="font-bold truncate">{lastExportedFile.name}</div>
                      <div className="text-[10px] opacity-75 font-mono">
                        Exported at {lastExportedFile.time} ({lastExportedFile.size || 'Saved'})
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={handleExportCalculations}
                    className="text-[11px] underline font-semibold hover:text-emerald-900 dark:hover:text-emerald-100 shrink-0 ml-2 cursor-pointer"
                  >
                    Re-export
                  </button>
                </div>
              )}

              {/* Secondary Action: Software Upload Template Export */}
              <div className="pt-2 space-y-2 border-t border-slate-200/70 dark:border-white/10">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      HRMS Upload
                    </span>
                    <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/40 hidden sm:inline">
                      10-Col Schema
                    </span>
                  </div>

                  {/* Format Toggle (.xlsx vs .csv) */}
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-white/10 text-[10px] font-mono font-bold">
                    <button
                      type="button"
                      onClick={() => setTemplateFormat('xlsx')}
                      className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                        templateFormat === 'xlsx'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      .XLSX
                    </button>
                    <button
                      type="button"
                      onClick={() => setTemplateFormat('csv')}
                      className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                        templateFormat === 'csv'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      .CSV
                    </button>
                  </div>
                </div>

                <LiquidMetalButton
                  onClick={() => handleExportUploadTemplate(false)}
                  theme="emerald"
                  disabled={isExporting || isExportingTemplate}
                  fullWidth
                  height={52}
                  icon={isExportingTemplate ? (
                    <Loader2 className="w-5 h-5 animate-spin text-teal-400" />
                  ) : (
                    <ArrowDownToLine className="w-5 h-5 text-emerald-400" />
                  )}
                >
                  {isExportingTemplate
                    ? 'Generating Upload Template...'
                    : `Download Software Upload Template (.${templateFormat.toUpperCase()})`}
                </LiquidMetalButton>

                {/* Optional Blank Template Link */}
                <div className="flex items-center justify-end px-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleExportUploadTemplate(true)}
                    disabled={isExporting || isExportingTemplate}
                    className="text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors underline cursor-pointer disabled:opacity-50"
                  >
                    Download blank template format only
                  </button>
                </div>

                {/* Live Step Progress when exporting template */}
                <AnimatePresence>
                  {isExportingTemplate && templateExportStep && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="p-3 rounded-xl bg-slate-900 text-slate-200 text-xs font-mono border border-slate-800 flex items-center gap-2.5 shadow-inner"
                    >
                      <span className="w-2 h-2 rounded-full bg-teal-400 animate-ping shrink-0" />
                      <span className="truncate">{templateExportStep}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Last Exported Template Confirmation */}
                {lastExportedTemplate && !isExportingTemplate && (
                  <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 flex items-center justify-between text-xs text-teal-800 dark:text-teal-300">
                    <div className="flex items-center gap-2.5 truncate">
                      <CheckCircle className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                      <div className="truncate">
                        <div className="font-bold truncate">{lastExportedTemplate.name}</div>
                        <div className="text-[10px] opacity-75 font-mono">
                          Template exported at {lastExportedTemplate.time} ({lastExportedTemplate.size || 'Saved'})
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleExportUploadTemplate(false)}
                      className="text-[11px] underline font-semibold hover:text-teal-900 dark:hover:text-teal-100 shrink-0 ml-2 cursor-pointer"
                    >
                      Re-download
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Information Notice */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-white/5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                <Info className="w-4 h-4 text-blue-500 shrink-0" />
                <span>Exact Template Compatibility</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                This export is 100% formatted to match the existing legacy <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">calculations.xlsx</span>, including the exact sheet names, column headers, navy blue color stylings, and daily attendance status codes.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 5-Sheet Specification Breakdown Cards */}
      <div className="bg-white dark:bg-[#111726] rounded-3xl p-6 border border-slate-200/80 dark:border-white/10 shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Included Worksheets in Calculations.xlsx</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Every exported file contains all 5 official worksheets pre-formatted and ready for payroll processing
              </p>
            </div>
          </div>

          <span className="text-xs font-mono px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            5 / 5 Sheets Generated
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sheetSpecs.map((item, idx) => {
            const Icon = item.icon
            return (
              <div
                key={item.sheet}
                className="p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-white/5 space-y-3 hover:border-indigo-400/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center text-white shrink-0 shadow-sm`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[10px] font-mono uppercase font-bold text-slate-400">
                        Sheet {idx + 1}
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white font-mono truncate max-w-[190px]" title={item.sheet}>
                        {item.sheet}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                    {item.badge}
                  </span>
                </div>

                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {/* Advanced / Manual Import Collapsible Accordion (Optional) */}
      {manualProps && (
        <div className="rounded-3xl border border-slate-200 dark:border-white/10 overflow-hidden bg-white dark:bg-[#111726] shadow-sm">
          <button
            onClick={() => setShowManualImport(!showManualImport)}
            className="w-full p-5 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400">
                <Upload className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <span>Advanced: Manual File Upload & Custom Scripts</span>
                  <span className="text-[10px] font-normal px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                    Optional Override
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Upload an offline Excel/CSV file manually if you need to process files outside the database
                </p>
              </div>
            </div>

            <div className="text-slate-400 p-1">
              <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${showManualImport ? 'rotate-180' : ''}`} />
            </div>
          </button>

          <AnimatePresence>
            {showManualImport && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="border-t border-slate-200 dark:border-white/10 p-6 bg-slate-50/50 dark:bg-slate-900/40 space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Card 1: Input 1 Excel */}
                  <div className="rounded-2xl p-5 space-y-4 bg-white border border-slate-200 dark:bg-slate-900 dark:border-white/5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-[12px] font-bold flex items-center justify-center">1</span>
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-[13px]">Manual Excel / CSV Attendance Input</h3>
                      </div>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded text-slate-600 dark:text-slate-400 font-mono">.XLSX / .CSV</span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-white/5 text-center space-y-3">
                      {manualProps.excelFile ? (
                        <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 text-[12px]">
                          <div className="flex items-center gap-2 truncate">
                            <FileSpreadsheet className="w-4 h-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span className="truncate font-medium">{manualProps.excelFile.name}</span>
                          </div>
                          <button onClick={manualProps.removeExcelFile} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-slate-500 dark:text-slate-400 text-[12px]">No file loaded (Database active)</div>
                      )}

                      <button
                        onClick={manualProps.handleSelectExcelFile}
                        className="w-full py-2.5 px-4 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 shadow-xs dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" /> Select File in Explorer
                      </button>
                      <input ref={manualProps.excelInputRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={e => manualProps.handleExcelFile(e.target.files![0])} />
                    </div>
                  </div>

                  {/* Card 2: Input Leave Balances */}
                  <div
                    className="rounded-2xl p-5 space-y-4 bg-white border border-slate-200 dark:bg-slate-900 dark:border-white/5 shadow-sm"
                    onDragOver={e => e.preventDefault()}
                    onDrop={manualProps.onDropLeave}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-amber-500 text-white text-[12px] font-bold flex items-center justify-center">2</span>
                        <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-[13px]">Leave Balances (Optional)</h3>
                      </div>
                      <span className="text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded text-slate-600 dark:text-slate-400 font-mono">.XLSX</span>
                    </div>

                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-white/5 text-center space-y-3">
                      {manualProps.leaveBalancesFile ? (
                        <div className="flex items-center justify-between p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-300 text-[12px]">
                          <div className="flex items-center gap-2 truncate">
                            <FileSpreadsheet className="w-4 h-4 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                            <span className="truncate font-medium">{manualProps.leaveBalancesFile.name}</span>
                          </div>
                          <button onClick={manualProps.removeLeaveBalancesFile} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="text-slate-500 dark:text-slate-400 text-[12px]">Optional (overrides internal limits)</div>
                      )}

                      <button
                        onClick={manualProps.handleSelectLeaveBalancesFile}
                        className="w-full py-2.5 px-4 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 shadow-xs dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Select File in Explorer
                      </button>
                      <input ref={manualProps.leaveBalancesInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={e => manualProps.handleLeaveBalancesFile(e.target.files![0])} />
                    </div>
                  </div>
                </div>

                {/* Legacy Process Buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={manualProps.openFolderNative}
                      className="py-2.5 px-4 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" /> Open Folder
                    </button>
                    {manualProps.pythonFile && (
                      <button
                        onClick={() => manualProps.setShowPyPreview(!manualProps.showPyPreview)}
                        className="py-2.5 px-4 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700 cursor-pointer"
                      >
                        <FileCode2 className="w-3.5 h-3.5 text-indigo-500" /> Toggle Python Preview
                      </button>
                    )}
                  </div>

                  <button
                    onClick={manualProps.processNow}
                    disabled={(!manualProps.workbook && !(manualProps.config as any)?.excel_path) || manualProps.isProcessing}
                    className="py-2.5 px-5 rounded-xl text-[12px] font-semibold flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" /> Process & Save Loaded File
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
