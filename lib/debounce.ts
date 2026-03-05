/**
 * デバウンス・スロットリングユーティリティ
 * UIの応答性向上と連続クリック防止
 */

/**
 * デバウンス関数 - 最後の呼び出しから指定時間後に実行
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    timeoutId = setTimeout(() => {
      func(...args);
    }, delay);
  };
}

/**
 * スロットル関数 - 指定期間内に最大1回だけ実行
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let isThrottled = false;
  let savedArgs: Parameters<T> | null = null;

  return (...args: Parameters<T>) => {
    if (isThrottled) {
      savedArgs = args;
      return;
    }

    func(...args);
    isThrottled = true;

    setTimeout(() => {
      isThrottled = false;
      if (savedArgs) {
        func(...savedArgs);
        savedArgs = null;
      }
    }, delay);
  };
}

/**
 * Promise対応デバウンス - 非同期関数用
 */
export function debounceAsync<T extends (...args: any[]) => Promise<any>>(
  func: T,
  delay: number
): (...args: Parameters<T>) => Promise<ReturnType<T>> {
  let timeoutId: NodeJS.Timeout | null = null;
  let currentPromise: Promise<ReturnType<T>> | null = null;

  return (...args: Parameters<T>): Promise<ReturnType<T>> => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    if (currentPromise) {
      return currentPromise;
    }

    currentPromise = new Promise<ReturnType<T>>((resolve, reject) => {
      timeoutId = setTimeout(async () => {
        try {
          const result = await func(...args);
          resolve(result);
        } catch (error) {
          reject(error);
        } finally {
          currentPromise = null;
        }
      }, delay);
    });

    return currentPromise;
  };
}

/**
 * APIコール専用デバウンス - 重複リクエスト防止
 */
export class ApiDebouncer {
  private pending: Map<string, Promise<any>> = new Map();
  private timeouts: Map<string, NodeJS.Timeout> = new Map();
  private resolvers: Map<string, Array<{ resolve: (value: any) => void; reject: (error: any) => void }>> = new Map();

  /**
   * APIコールをデバウンス
   * @param key 一意なキー（通常はAPIエンドポイント + パラメータのハッシュ）
   * @param apiCall API呼び出し関数
   * @param delay デバウンス遅延時間（ミリ秒）
   */
  async call<T>(
    key: string,
    apiCall: () => Promise<T>,
    delay: number = 300
  ): Promise<T> {
    // 既存のタイムアウトをクリア（デバウンス効果）
    const existingTimeout = this.timeouts.get(key);
    if (existingTimeout) {
      clearTimeout(existingTimeout);
    }

    // 新しいPromiseを作成し、resolverを保存
    return new Promise<T>((resolve, reject) => {
      // このキーのresolversリストを取得または作成
      let keyResolvers = this.resolvers.get(key);
      if (!keyResolvers) {
        keyResolvers = [];
        this.resolvers.set(key, keyResolvers);
      }
      keyResolvers.push({ resolve, reject });

      const timeout = setTimeout(async () => {
        try {
          const result = await apiCall();
          // すべてのペンディングPromiseを同じ結果で解決
          const resolversToResolve = this.resolvers.get(key) || [];
          resolversToResolve.forEach(r => r.resolve(result));
        } catch (error) {
          // すべてのペンディングPromiseを同じエラーで拒否
          const resolversToReject = this.resolvers.get(key) || [];
          resolversToReject.forEach(r => r.reject(error));
        } finally {
          this.pending.delete(key);
          this.timeouts.delete(key);
          this.resolvers.delete(key);
        }
      }, delay);

      this.timeouts.set(key, timeout);
    });
  }

  /**
   * 特定のキーのデバウンスをキャンセル
   */
  cancel(key: string): void {
    const timeout = this.timeouts.get(key);
    if (timeout) {
      clearTimeout(timeout);
      this.timeouts.delete(key);
    }
    this.pending.delete(key);
    this.resolvers.delete(key);
  }

  /**
   * すべてのデバウンスをクリア
   */
  clear(): void {
    this.timeouts.forEach(timeout => clearTimeout(timeout));
    this.timeouts.clear();
    this.pending.clear();
    this.resolvers.clear();
  }

  /**
   * ペンディング中のリクエスト数を取得
   * resolversの総数を返す（同じキーに対する複数のPromise呼び出しをカウント）
   */
  getPendingCount(): number {
    let count = 0;
    this.resolvers.forEach(resolvers => {
      count += resolvers.length;
    });
    return count;
  }

  /**
   * ペンディング中のキー数を取得
   */
  getPendingKeyCount(): number {
    return this.resolvers.size;
  }
}

/**
 * 要因生成API専用のデバウンサー
 */
export const causeGenerationDebouncer = new ApiDebouncer();

/**
 * ボタンクリック防止用のデバウンス設定
 */
export const UI_DEBOUNCE_CONFIG = {
  // ボタンクリック間隔
  BUTTON_CLICK: 300, // 300ms
  // API呼び出し間隔
  API_CALL: 500, // 500ms
  // 検索入力
  SEARCH_INPUT: 300, // 300ms
  // フォーム送信
  FORM_SUBMIT: 1000, // 1秒
} as const;

/**
 * React Hook用デバウンス - 別ファイルに移動推奨
 * この関数は使用時にReact Hooksの制約に注意してください
 */
export function createDebounceHook() {
  // この関数は使用時にimport { useState, useEffect } from 'react'が必要
  return function useDebounce<T>(value: T, delay: number): T {
    // SSRチェック
    if (typeof window === 'undefined') {
      return value;
    }
    
    // 注意: この関数を使用する際は、React Componentの中で呼び出してください
    throw new Error('useDebounce hook should be imported and used separately in React components');
  };
}