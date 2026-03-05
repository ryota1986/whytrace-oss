/**
 * 分析データのローカル保存管理
 * 直近5件の分析セッションをlocalStorageに保存
 */

import { AnalysisSession } from '@/types';

const STORAGE_KEY = 'quick5why_saved_analyses';
const MAX_SAVED_ANALYSES = 5;

export interface SavedAnalysis {
  id: string;
  industry: string;
  problem: string;
  framework: string;
  session: AnalysisSession;
  countermeasures?: Record<string, any>; // nodeId -> countermeasure data
  savedAt: string;
  isAutoAnalysis: boolean;
  nodeCount: number;
  maxDepth: number;
}

/**
 * 保存された分析一覧を取得
 */
export function getSavedAnalyses(): SavedAnalysis[] {
  if (typeof window === 'undefined') return [];

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const analyses = JSON.parse(stored) as SavedAnalysis[];
    // 日付でソート（新しい順）
    return analyses.sort((a, b) =>
      new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    );
  } catch (error) {
    console.error('Failed to load saved analyses:', error);
    return [];
  }
}

/**
 * 分析を保存（最大5件、古いものは自動削除）
 */
export function saveAnalysis(analysis: Omit<SavedAnalysis, 'savedAt'>): void {
  if (typeof window === 'undefined') return;

  try {
    const existing = getSavedAnalyses();

    // 同じIDの分析があれば更新、なければ追加
    const existingIndex = existing.findIndex(a => a.id === analysis.id);

    const newAnalysis: SavedAnalysis = {
      ...analysis,
      savedAt: new Date().toISOString(),
    };

    let updated: SavedAnalysis[];
    if (existingIndex >= 0) {
      // 既存の分析を更新
      updated = [...existing];
      updated[existingIndex] = newAnalysis;
    } else {
      // 新規追加（先頭に）
      updated = [newAnalysis, ...existing];
    }

    // 最大件数を超えたら古いものを削除
    if (updated.length > MAX_SAVED_ANALYSES) {
      updated = updated.slice(0, MAX_SAVED_ANALYSES);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Failed to save analysis:', error);
  }
}

/**
 * 特定の分析を削除
 */
export function deleteAnalysis(id: string): void {
  if (typeof window === 'undefined') return;

  try {
    const existing = getSavedAnalyses();
    const updated = existing.filter(a => a.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Failed to delete analysis:', error);
  }
}

/**
 * 特定の分析を取得
 */
export function getAnalysisById(id: string): SavedAnalysis | null {
  const analyses = getSavedAnalyses();
  return analyses.find(a => a.id === id) || null;
}

/**
 * セッションから保存用データを作成
 */
export function createSavedAnalysisFromSession(
  session: AnalysisSession,
  countermeasures?: Record<string, any>,
  isAutoAnalysis: boolean = false
): Omit<SavedAnalysis, 'savedAt'> {
  // session.nodesからノード数と最大深度を計算
  const nodeCount = session.nodes?.length || 0;
  const maxDepth = session.nodes?.reduce((max, node) => {
    const depth = node.data?.depth || 0;
    return Math.max(max, depth);
  }, 0) || 0;

  return {
    id: session.id,
    industry: session.industry,
    problem: session.problem,
    framework: session.frameworkId || 'general',
    session,
    countermeasures,
    isAutoAnalysis,
    nodeCount,
    maxDepth,
  };
}

/**
 * 保存データの合計サイズを取得（デバッグ用）
 */
export function getStorageSize(): number {
  if (typeof window === 'undefined') return 0;

  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? new Blob([stored]).size : 0;
}
