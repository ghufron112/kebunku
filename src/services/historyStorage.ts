import { HistoryRecord } from '../types/irrigation';

const HISTORY_STORAGE_KEY = 'kebunku_irrigation_history_v1';
const MAX_HISTORY_RECORDS = 100;

export function loadIrrigationHistory(): HistoryRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HistoryRecord[]) : [];
  } catch {
    return [];
  }
}

export function appendIrrigationHistory(record: HistoryRecord): HistoryRecord[] {
  const existing = loadIrrigationHistory();
  const updated = [record, ...existing].slice(0, MAX_HISTORY_RECORDS);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage quota errors
  }
  return updated;
}

export function clearIrrigationHistory(): void {
  try {
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
