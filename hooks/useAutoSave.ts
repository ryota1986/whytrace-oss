/**
 * 自動保存フック
 * セッションデータの定期保存とページ離脱時の保護
 */

'use client';

import { useEffect, useRef } from 'react';
import { useAnalysisStoreV2 } from '@/store/analysisStoreV2';

interface UseAutoSaveOptions {
  interval?: number; // 保存間隔（ミリ秒）
  enabled?: boolean; // 自動保存の有効/無効
  showNotifications?: boolean; // 保存通知の表示
}

export const useAutoSave = (options: UseAutoSaveOptions = {}) => {
  const {
    interval = 5 * 60 * 1000, // デフォルト5分
    enabled = true,
    showNotifications = false
  } = options;

  const { currentSession, saveSession } = useAnalysisStoreV2();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastSaveRef = useRef<string>('');

  // セッションの変更を検出するための比較用文字列
  const sessionHash = currentSession ? 
    JSON.stringify({
      nodes: currentSession.nodes.length,
      edges: currentSession.edges.length,
      lastNodeUpdate: currentSession.nodes.map(n => ({ id: n.id, label: n.data.label })).join('|')
    }) : '';

  // 定期保存の設定
  useEffect(() => {
    if (!enabled || !currentSession) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      return;
    }

    const performAutoSave = async () => {
      // セッションに変更がない場合はスキップ
      if (sessionHash === lastSaveRef.current) {
        return;
      }

      try {
        await saveSession();
        lastSaveRef.current = sessionHash;
        
        if (showNotifications) {
          console.log('自動保存完了:', new Date().toLocaleTimeString());
        }
      } catch (error) {
        console.error('自動保存エラー:', error);
      }
    };

    // 初回保存
    performAutoSave();

    // 定期保存の開始
    intervalRef.current = setInterval(performAutoSave, interval);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, currentSession, sessionHash, interval, saveSession, showNotifications]);

  // ページ離脱時の保存
  useEffect(() => {
    if (!enabled || !currentSession) return;

    const handleBeforeUnload = async (event: BeforeUnloadEvent) => {
      // セッションに変更がある場合のみ保存
      if (sessionHash !== lastSaveRef.current) {
        try {
          await saveSession();
        } catch (error) {
          console.error('ページ離脱時の保存エラー:', error);
        }
        
        // ブラウザに確認ダイアログを表示
        event.preventDefault();
        event.returnValue = '作業中のデータがあります。ページを離れてもよろしいですか？';
        return event.returnValue;
      }
    };

    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'hidden' && sessionHash !== lastSaveRef.current) {
        try {
          await saveSession();
          lastSaveRef.current = sessionHash;
        } catch (error) {
          console.error('ページ非表示時の保存エラー:', error);
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, currentSession, sessionHash, saveSession]);

  // 手動保存関数
  const manualSave = async () => {
    if (!currentSession) return false;
    
    try {
      await saveSession();
      lastSaveRef.current = sessionHash;
      return true;
    } catch (error) {
      console.error('手動保存エラー:', error);
      return false;
    }
  };

  return {
    manualSave,
    isAutoSaveEnabled: enabled && !!currentSession,
    hasUnsavedChanges: sessionHash !== lastSaveRef.current && !!currentSession
  };
};

/**
 * セッション復元フック
 * ページ読み込み時に最後のセッションを復元
 */
export const useSessionRestore = () => {
  const { currentSession, loadSession } = useAnalysisStoreV2();

  useEffect(() => {
    // 既にセッションが読み込まれている場合はスキップ
    if (currentSession) return;

    const restoreLastSession = async () => {
      try {
        const localforage = (await import('localforage')).default;
        const lastSessionId = await localforage.getItem<string>('lastSessionId');
        
        if (lastSessionId) {
          const sessionExists = await localforage.getItem(lastSessionId);
          if (sessionExists) {
            console.log('前回のセッションを復元:', lastSessionId);
            await loadSession(lastSessionId);
          }
        }
      } catch (error) {
        console.error('セッション復元エラー:', error);
      }
    };

    // 少し遅延させて他の初期化処理が完了してから実行
    const timer = setTimeout(restoreLastSession, 1000);
    
    return () => clearTimeout(timer);
  }, [currentSession, loadSession]);
};