/**
 * チュートリアル状態管理フック
 * 初回起動時の自動表示やユーザーの進行状況を管理
 */

'use client';

import { useState, useEffect } from 'react';

const TUTORIAL_STORAGE_KEY = 'whytrace-tutorial-completed';
const TUTORIAL_SKIPPED_KEY = 'whytrace-tutorial-skipped';

interface UseTutorialReturn {
  shouldShowTutorial: boolean;
  isTutorialOpen: boolean;
  openTutorial: () => void;
  closeTutorial: () => void;
  completeTutorial: () => void;
  skipTutorial: () => void;
  resetTutorial: () => void;
  isTutorialCompleted: boolean;
}

export function useTutorial(): UseTutorialReturn {
  const [shouldShowTutorial, setShouldShowTutorial] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [isTutorialCompleted, setIsTutorialCompleted] = useState(false);

  useEffect(() => {
    // クライアントサイドでのみ実行
    if (typeof window !== 'undefined') {
      const completed = localStorage.getItem(TUTORIAL_STORAGE_KEY) === 'true';
      const skipped = localStorage.getItem(TUTORIAL_SKIPPED_KEY) === 'true';
      
      setIsTutorialCompleted(completed);
      
      // 初回ユーザー（完了もスキップもしていない）の場合のみ自動表示
      if (!completed && !skipped) {
        setShouldShowTutorial(true);
        setIsTutorialOpen(true);
      }
    }
  }, []);

  const openTutorial = () => {
    setIsTutorialOpen(true);
  };

  const closeTutorial = () => {
    setIsTutorialOpen(false);
  };

  const completeTutorial = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, 'true');
      localStorage.removeItem(TUTORIAL_SKIPPED_KEY); // スキップ状態をクリア
    }
    setIsTutorialCompleted(true);
    setShouldShowTutorial(false);
    setIsTutorialOpen(false);
  };

  const skipTutorial = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem(TUTORIAL_SKIPPED_KEY, 'true');
    }
    setShouldShowTutorial(false);
    setIsTutorialOpen(false);
  };

  const resetTutorial = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TUTORIAL_STORAGE_KEY);
      localStorage.removeItem(TUTORIAL_SKIPPED_KEY);
    }
    setIsTutorialCompleted(false);
    setShouldShowTutorial(true);
  };

  return {
    shouldShowTutorial,
    isTutorialOpen,
    openTutorial,
    closeTutorial,
    completeTutorial,
    skipTutorial,
    resetTutorial,
    isTutorialCompleted,
  };
}

/**
 * 初回起動判定フック
 * アプリケーションの初回起動かどうかを判定
 */
export function useFirstTimeUser(): boolean {
  const [isFirstTime, setIsFirstTime] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasVisited = localStorage.getItem('whytrace-has-visited');
      if (!hasVisited) {
        setIsFirstTime(true);
        localStorage.setItem('whytrace-has-visited', 'true');
      }
    }
  }, []);

  return isFirstTime;
}