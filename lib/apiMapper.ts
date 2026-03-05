/**
 * API データ変換レイヤー
 * 外部APIレスポンス ↔ 内部型安全データの相互変換
 */

import {
  CountermeasurePackageSchema,
  CountermeasureSchema
} from '@/schema/countermeasure';
import type { Countermeasure, CountermeasurePackage } from '@/types';
import { z } from 'zod';
import { logger } from '@/lib/logger';

// 閾値の型変換関数
function parseThresholds(thresholds: any[]): Array<{ metric: string; warning: number; critical: number }> {
  if (!Array.isArray(thresholds)) return [];
  
  return thresholds.map(threshold => ({
    metric: String(threshold.metric || ''),
    warning: typeof threshold.warning === 'string' ? parseFloat(threshold.warning) || 0 : Number(threshold.warning) || 0,
    critical: typeof threshold.critical === 'string' ? parseFloat(threshold.critical) || 0 : Number(threshold.critical) || 0,
  }));
}

/**
 * 日本語優先度を英語に変換
 */
function normalizePriority(priority: string | undefined): 'high' | 'medium' | 'low' {
  if (!priority) return 'medium';
  
  const lowerPriority = priority.toLowerCase();
  
  // 日本語対応
  if (lowerPriority === '高' || lowerPriority === 'high' || lowerPriority === 'urgent') {
    return 'high';
  }
  if (lowerPriority === '低' || lowerPriority === 'low') {
    return 'low';
  }
  
  // デフォルト
  return 'medium';
}

/**
 * APIレスポンスの個別対策を内部形式に変換
 */
function mapApiCountermeasureToInternal(apiData: any): Countermeasure {
  logger.debug('Individual countermeasure mapping', 'APIMapper', { apiData });
  logger.debug('Rationale field', 'APIMapper', { rationale: apiData.rationale });

  // 説明フィールドの統一（オブジェクト形式も対応）
  let description = '説明なし';

  // descriptionがオブジェクトの場合の処理
  if (typeof apiData.description === 'object' && apiData.description !== null) {
    logger.debug('Description object detected', 'APIMapper', { description: apiData.description });
    // オブジェクトから文字列を抽出（descriptionフィールド内のdescriptionをチェック）
    description = (apiData.description as any).description ||
                 apiData.description.text ||
                 apiData.description.content ||
                 apiData.description.title ||
                 apiData.description.value ||
                 JSON.stringify(apiData.description);
    logger.debug('Extracted description', 'APIMapper', { description });
  } else if (typeof apiData.description === 'string') {
    description = apiData.description;
  } else if (apiData.text) {
    description = apiData.text;
  } else if (apiData.title) {
    description = apiData.title;
  } else if (apiData.content) {
    description = apiData.content;
  }

  // 推定日数の統一（優先順位: estimatedDays > estimatedTime > duration）
  const estimatedDays = apiData.estimatedDays ||
                       apiData.estimatedTime ||
                       apiData.duration ||
                       0;

  // リソースの統一
  const requiredResources = apiData.requiredResources ||
                           apiData.resources ||
                           [];

  // 効果の統一（空文字列や未定義の場合はデフォルト値を設定）
  let expectedEffect = apiData.expectedEffect ||
                      apiData.effect ||
                      apiData.impact ||
                      '効果を測定中';
  
  // 空文字列や空白のみの場合はデフォルト値を設定
  if (typeof expectedEffect === 'string' && expectedEffect.trim() === '') {
    expectedEffect = '効果を測定中';
  } else if (typeof expectedEffect !== 'string') {
    expectedEffect = '効果を測定中';
  }

  // KPIの統一
  const kpi = apiData.kpi ||
             apiData.metrics;

  // rationaleフィールドの処理
  const rationale = apiData.rationale || apiData.reason || apiData.justification || undefined;

  // 内部形式の対策オブジェクトを構築（型注釈を削除）
  const internalCountermeasure = {
    id: apiData.id || `generated-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    description,
    rationale, // rationaleフィールドを追加
    priority: normalizePriority(apiData.priority as string),
    estimatedDays,
    requiredResources,
    expectedEffect,
    kpi,
  };

  // 最終検証 - safeParseでエラーを防ぐ
  const result = CountermeasureSchema.safeParse(internalCountermeasure);
  if (result.success) {
    return result.data as Countermeasure;
  }
  
  // エラー時はIDを確保して返す（必須フィールドを保証）
  return {
    id: internalCountermeasure.id || `countermeasure-${Date.now()}`,
    description: internalCountermeasure.description || '',
    priority: internalCountermeasure.priority || 'medium',
    estimatedDays: internalCountermeasure.estimatedDays || 0,
    requiredResources: internalCountermeasure.requiredResources || [],
    expectedEffect: internalCountermeasure.expectedEffect || '',
    rationale: internalCountermeasure.rationale,
    kpi: internalCountermeasure.kpi,
  } as Countermeasure;
}

/**
 * APIレスポンスの対策配列を内部形式に変換
 */
function mapApiCountermeasureArray(apiArray: any[]): Countermeasure[] {
  if (!Array.isArray(apiArray)) {
    logger.warn('Expected array for countermeasures', 'APIMapper', { type: typeof apiArray });
    return [];
  }

  const results: Countermeasure[] = [];

  for (const [index, item] of apiArray.entries()) {
    try {
      const mapped = mapApiCountermeasureToInternal(item);
      results.push(mapped);
    } catch (error) {
      logger.warn('Failed to map countermeasure', 'APIMapper', { index, error });
      logger.debug('Source data', 'APIMapper', { item });

      // エラーの場合はフォールバック対策を作成
      try {
        const fallbackCountermeasure: Countermeasure = {
          id: `fallback-${Date.now()}-${index}`,
          description: item?.description || item?.text || item?.title || `対策 ${index + 1}`,
          rationale: item?.rationale || item?.reason || undefined, // rationaleフィールドを追加
          priority: 'medium',
          estimatedDays: 0,
          requiredResources: [],
          expectedEffect: '効果を測定中',
          kpi: undefined,
        };

        // フォールバック対策もバリデーション
        const validationResult = CountermeasureSchema.safeParse(fallbackCountermeasure);
        if (validationResult.success) {
          results.push(validationResult.data as Countermeasure);
          logger.debug('Fallback countermeasure created', 'APIMapper', { description: validationResult.data.description });
        } else {
          // バリデーション失敗時でも最低限の対策を追加
          results.push(fallbackCountermeasure as Countermeasure);
          logger.debug('Fallback countermeasure created (validation skipped)', 'APIMapper', { description: fallbackCountermeasure.description });
        }
      } catch (fallbackError) {
        logger.error('Fallback countermeasure creation also failed', 'APIMapper', { index, error: fallbackError });
        // 完全に失敗した場合はスキップ
      }
    }
  }

  return results;
}

/**
 * APIレスポンスの対策パッケージを内部形式に変換
 */
export function mapApiCountermeasurePackage(apiResponse: any, nodeId: string): CountermeasurePackage {
  logger.debug('API response conversion started', 'APIMapper', { apiResponse });

  try {
    // 基本的な構造チェック
    if (!apiResponse || typeof apiResponse !== 'object') {
      throw new Error('Invalid API response: not an object');
    }

    // 各期間の対策を変換
    const shortTerm = mapApiCountermeasureArray(apiResponse.shortTerm || apiResponse.short_term || []);
    const mediumTerm = mapApiCountermeasureArray(apiResponse.mediumTerm || apiResponse.medium_term || []);
    const longTerm = mapApiCountermeasureArray(apiResponse.longTerm || apiResponse.long_term || []);
    const preventive = mapApiCountermeasureArray(apiResponse.preventive || apiResponse.prevention || []);

    // モニタリング計画の処理
    const monitoring = apiResponse.monitoring || {};

    // 内部形式の対策パッケージを構築
    const internalPackage: CountermeasurePackage = {
      id: apiResponse.id || `package-${nodeId}-${Date.now()}`,
      nodeId,
      category: apiResponse.category || 'process', // デフォルトカテゴリ
      shortTerm,
      mediumTerm,
      longTerm,
      preventive,
      monitoring: {
        frequency: monitoring.frequency || 'monthly',
        metrics: monitoring.metrics || [],
        thresholds: parseThresholds(monitoring.thresholds || []),
        reviewCycle: monitoring.reviewCycle || 30,
      },
    };

    logger.debug('Conversion successful', 'APIMapper', {
      shortTermCount: shortTerm.length,
      mediumTermCount: mediumTerm.length,
      longTermCount: longTerm.length,
      preventiveCount: preventive.length,
    });

    // 最終検証
    const validationResult = CountermeasurePackageSchema.safeParse(internalPackage);
    if (validationResult.success) {
      return validationResult.data as CountermeasurePackage;
    }
    
    // バリデーション失敗時はデフォルト値で補完
    return {
      id: internalPackage.id || `package-${Date.now()}`,
      nodeId: nodeId,
      category: internalPackage.category || 'process',
      shortTerm: internalPackage.shortTerm || [],
      mediumTerm: internalPackage.mediumTerm || [],
      longTerm: internalPackage.longTerm || [],
      preventive: internalPackage.preventive || [],
      monitoring: internalPackage.monitoring || {
        frequency: 'weekly',
        metrics: [],
        thresholds: [],
        reviewCycle: 7
      }
    } as CountermeasurePackage;
    
  } catch (error) {
    logger.error('API response conversion error', 'APIMapper', { error });
    logger.debug('Source data', 'APIMapper', { apiResponse });

    // フォールバック: 空のパッケージを返す
    const fallbackPackage: CountermeasurePackage = {
      id: `fallback-${nodeId}-${Date.now()}`,
      nodeId,
      category: 'process',
      shortTerm: [],
      mediumTerm: [],
      longTerm: [],
      preventive: [],
      monitoring: {
        frequency: 'monthly',
        metrics: [],
        thresholds: [],
        reviewCycle: 30,
      },
    };

    const validationResult = CountermeasurePackageSchema.safeParse(fallbackPackage);
    if (validationResult.success) {
      return validationResult.data as CountermeasurePackage;
    }
    return fallbackPackage as CountermeasurePackage;
  }
}

/**
 * 既存のデータを新しい形式に変換（後方互換性のため）
 */
export function convertExistingCountermeasureData(existingData: any): CountermeasurePackage | null {
  logger.debug('Existing data conversion', 'APIMapper', { existingData });

  try {
    if (!existingData || typeof existingData !== 'object') {
      return null;
    }

    // 既存データが既に正しい形式かチェック
    const result = CountermeasurePackageSchema.safeParse(existingData);
    if (result.success) {
      logger.debug('Existing data is already in correct format', 'APIMapper');
      return result.data as CountermeasurePackage;
    }

    // 既存データの形式を変換
    return mapApiCountermeasurePackage(existingData, existingData.nodeId || 'unknown');

  } catch (error) {
    logger.warn('Existing data conversion error', 'APIMapper', { error });
    return null;
  }
}