/**
 * Debug Export Utilities
 * デバッグデータのエクスポート・保存機能
 */

export interface DebugData {
  timestamp: string;
  nodeId: string;
  causePath: string;
  requestData: any;
  responseData: any;
  generatedCountermeasures: any;
  processingTime?: number;
}

// デバッグデータをローカルストレージに保存
export const saveDebugToStorage = (debugData: DebugData): void => {
  try {
    if (typeof window === 'undefined') return;

    const key = `debug-${Date.now()}`;
    const dataWithMetadata = {
      ...debugData,
      savedAt: new Date().toISOString(),
      id: key,
    };

    localStorage.setItem(key, JSON.stringify(dataWithMetadata));
    
    // 古いデバッグデータのクリーンアップ（50件を超えた場合）
    const debugKeys = Object.keys(localStorage)
      .filter(k => k.startsWith('debug-'))
      .sort();
    
    if (debugKeys.length > 50) {
      const toRemove = debugKeys.slice(0, debugKeys.length - 50);
      toRemove.forEach(k => localStorage.removeItem(k));
    }

    console.log('🔍 Debug data saved:', key);
  } catch (error) {
    console.warn('Failed to save debug data:', error);
  }
};

// デバッグデータを取得
export const getDebugDataFromStorage = (): DebugData[] => {
  try {
    if (typeof window === 'undefined') return [];

    const debugKeys = Object.keys(localStorage)
      .filter(k => k.startsWith('debug-'))
      .sort((a, b) => b.localeCompare(a)); // 新しい順

    return debugKeys.map(key => {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    }).filter(Boolean);
  } catch (error) {
    console.warn('Failed to get debug data:', error);
    return [];
  }
};

// デバッグデータをクリア
export const clearDebugData = (): void => {
  try {
    if (typeof window === 'undefined') return;

    const debugKeys = Object.keys(localStorage).filter(k => k.startsWith('debug-'));
    debugKeys.forEach(key => localStorage.removeItem(key));
    
    console.log('🗑️ Debug data cleared');
  } catch (error) {
    console.warn('Failed to clear debug data:', error);
  }
};

// デバッグデータをJSONファイルとしてダウンロード
export const exportDebugDataAsJSON = (filename?: string): void => {
  try {
    const debugData = getDebugDataFromStorage();
    if (debugData.length === 0) {
      console.warn('No debug data to export');
      return;
    }

    const blob = new Blob([JSON.stringify(debugData, null, 2)], {
      type: 'application/json',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename || `debug-data-${new Date().toISOString().slice(0, 10)}.json`;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
    console.log('📁 Debug data exported');
  } catch (error) {
    console.warn('Failed to export debug data:', error);
  }
};