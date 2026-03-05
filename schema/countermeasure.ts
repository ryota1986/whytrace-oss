/**
 * 対策パッケージのスキーマ定義
 * Zod を使用したバリデーション用スキーマ
 */

import { z } from 'zod';
import type { CountermeasurePackage, Countermeasure, MonitoringPlan, CauseCategory } from '@/types';

// 個別対策のスキーマ
export const CountermeasureSchema = z.object({
  id: z.string(),
  description: z.string().min(1, '対策説明は必須です'),
  rationale: z.string().optional(), // この対策を選んだ理由・根拠
  priority: z.enum(['high', 'medium', 'low']),
  estimatedDays: z.number().int().min(0, '実施日数は0以上である必要があります'),
  requiredResources: z.array(z.string()),
  expectedEffect: z.string().default('効果を測定中').transform(val => val.trim() === '' ? '効果を測定中' : val),
  kpi: z.string().optional(),
});

// モニタリング計画のスキーマ
export const MonitoringPlanSchema = z.object({
  frequency: z.preprocess((val) => {
    // APIから任意の文字列が来る場合は適切な値にマッピング
    if (typeof val !== 'string') return 'weekly';
    const lowerVal = val.toLowerCase();
    if (lowerVal.includes('daily') || lowerVal.includes('day')) return 'daily';
    if (lowerVal.includes('monthly') || lowerVal.includes('month')) return 'monthly';
    return 'weekly'; // デフォルト
  }, z.enum(['daily', 'weekly', 'monthly'])),
  metrics: z.array(z.string()),
  thresholds: z.array(z.object({
    metric: z.string(),
    warning: z.number(),
    critical: z.number(),
  })),
  reviewCycle: z.number().min(1), // レビューサイクル（日数）
});

// 対策パッケージのスキーマ
export const CountermeasurePackageSchema = z.object({
  id: z.string(),
  nodeId: z.string(),
  category: z.enum(['human', 'technical', 'process', 'environment', 'culture']),
  shortTerm: z.array(CountermeasureSchema).default([]),
  mediumTerm: z.array(CountermeasureSchema).default([]),
  longTerm: z.array(CountermeasureSchema).default([]),
  preventive: z.array(CountermeasureSchema).default([]),
  monitoring: MonitoringPlanSchema,
});

// TypeScript型としてエクスポート
export type CountermeasureSchemaType = z.infer<typeof CountermeasureSchema>;
export type MonitoringPlanSchemaType = z.infer<typeof MonitoringPlanSchema>;
export type CountermeasurePackageSchemaType = z.infer<typeof CountermeasurePackageSchema>;

// バリデーション関数
export const validateCountermeasure = (data: unknown): Countermeasure => {
  const result = CountermeasureSchema.safeParse(data);
  if (result.success) {
    return result.data as Countermeasure;
  }
  throw new Error('Invalid Countermeasure data');
};

export const validateCountermeasurePackage = (data: unknown): CountermeasurePackage => {
  const result = CountermeasurePackageSchema.safeParse(data);
  if (result.success) {
    return result.data as CountermeasurePackage;
  }
  throw new Error('Invalid CountermeasurePackage data');
};

// デフォルトオブジェクト作成関数
export const createDefaultCountermeasure = (overrides: Partial<Countermeasure> = {}): Countermeasure => {
  return {
    id: '',
    description: '',
    rationale: undefined,
    priority: 'medium',
    estimatedDays: 1,
    requiredResources: [],
    expectedEffect: '効果を測定中',
    ...overrides,
  };
};

export const createDefaultMonitoringPlan = (overrides: Partial<MonitoringPlan> = {}): MonitoringPlan => {
  return {
    frequency: 'weekly',
    metrics: [],
    thresholds: [],
    reviewCycle: 7, // 7日間
    ...overrides,
  };
};

export const createDefaultCountermeasurePackage = (nodeId: string, category: CauseCategory): CountermeasurePackage => {
  return {
    id: `countermeasure-${nodeId}`,
    nodeId,
    category,
    shortTerm: [],
    mediumTerm: [],
    longTerm: [],
    preventive: [],
    monitoring: createDefaultMonitoringPlan(),
  };
};