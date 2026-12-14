import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import localforage from 'localforage';

export const DEFAULT_AVAILABLE_MONTHS = [
  '2026-01', '2026-02', '2026-03', '2026-04',
  '2026-05', '2026-06', '2026-07', '2026-08',
  '2026-09', '2026-10', '2026-11', '2026-12'
];

export interface AppState {
  employees: any[];
  attendanceLogs: any[];
  leaveBalances: any[];
  departments: Map<string, string>;
  selectedMonth: string;
  availableMonths: string[];
  isLoaded: boolean;
}

interface AttendanceContextType extends AppState {
  setGlobalData: (data: Partial<AppState>) => void;
  setSelectedMonth: (month: string) => void;
  clearData: () => void;
  isInitializing: boolean;
}

const defaultState: AppState = {
  employees: [],
  attendanceLogs: [],
  leaveBalances: [],
  departments: new Map(),
  selectedMonth: '2026-11',
  availableMonths: DEFAULT_AVAILABLE_MONTHS,
  isLoaded: false
};

const AttendanceContext = createContext<AttendanceContextType | undefined>(undefined);

export function AttendanceProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    async function loadCache() {
      try {
        const stored: any = await localforage.getItem('__autocrat_hms_state');
        if (stored) {
          if (stored.departments && Array.isArray(stored.departments)) {
            stored.departments = new Map(stored.departments);
          } else {
            stored.departments = new Map();
          }
          const mergedMonths = Array.from(new Set([...(stored.availableMonths || []), ...DEFAULT_AVAILABLE_MONTHS])).sort();
          setState({
            ...defaultState,
            ...stored,
            availableMonths: mergedMonths
          });
        }
      } catch (e) {
        console.warn('Failed to parse cached state from IndexedDB', e);
      } finally {
        setIsInitializing(false);
      }
    }
    loadCache();
  }, []);

  useEffect(() => {
    if (isInitializing) return;
    async function saveCache() {
      try {
        const serialized = {
          ...state,
          departments: Array.from(state.departments.entries())
        };
        await localforage.setItem('__autocrat_hms_state', serialized);
      } catch (e) {
        console.warn('Failed to save state to IndexedDB', e);
      }
    }
    saveCache();
  }, [state, isInitializing]);

  const setGlobalData = (data: Partial<AppState>) => {
    setState(prev => ({
      ...prev,
      ...data,
      availableMonths: (data.availableMonths && data.availableMonths.length > 0)
        ? data.availableMonths
        : (prev.availableMonths && prev.availableMonths.length > 0 ? prev.availableMonths : DEFAULT_AVAILABLE_MONTHS),
      isLoaded: true
    }));
  };

  const setSelectedMonth = (month: string) => {
    setState(prev => ({ ...prev, selectedMonth: month }));
  };

  const clearData = async () => {
    setState(defaultState);
    await localforage.removeItem('__autocrat_hms_state');
  };

  return (
    <AttendanceContext.Provider value={{ ...state, setGlobalData, setSelectedMonth, clearData, isInitializing }}>
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendanceStore() {
  const context = useContext(AttendanceContext);
  if (!context) {
    throw new Error('useAttendanceStore must be used within an AttendanceProvider');
  }
  return context;
}
