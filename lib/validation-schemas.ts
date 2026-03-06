/**
 * API入力検証スキーマ
 * Zodを使用した型安全な検証とXSS対策
 */

import { z } from 'zod';
import DOMPurify from 'isomorphic-dompurify';
import { convertJapaneseIndustryToKey } from '@/types';

/**
 * XSS対策のためのテキストサニタイゼーション
 */
export function sanitizeText(text: string): string {
  return DOMPurify.sanitize(text, {
    ALLOWED_TAGS: [], // すべてのHTMLタグを除去
    ALLOWED_ATTR: [], // すべての属性を除去
  });
}

/**
 * プロンプトインジェクション対策
 */
export function validateNoPromptInjection(text: string): boolean {
  const dangerousPatterns = [
    /ignore\s+(previous|above|all|the)\s+(instructions?|prompts?)/i,
    /forget\s+(everything|all|previous)/i,
    /system\s*:/i,
    /assistant\s*:/i,
    /human\s*:/i,
    /\[system\]/i,
    /\[assistant\]/i,
    /\[human\]/i,
    /act\s+as\s+a/i,
    /you\s+are\s+now/i,
    /pretend\s+to\s+be/i,
    /role\s*:\s*(system|assistant|user)/i,
    /new\s+instructions?/i,
  ];

  return !dangerousPatterns.some(pattern => pattern.test(text));
}

/**
 * 安全なテキスト検証変換関数
 */
export const safeTextTransform = (maxLength: number = 1000) =>
  z.string()
    .min(1)
    .max(maxLength)
    .transform((text) => sanitizeText(text))
    .refine((text) => validateNoPromptInjection(text), {
      message: "不正な入力が検出されました。入力内容を確認してください。",
    })
    .refine((text) => text.trim().length > 0, {
      message: "有効な内容を入力してください。",
    });

// 業種の定義（日本語と英語の両方を受け入れ、英語に変換）
export const IndustrySchema = z.string()
  .min(1, '業種を選択してください')
  .transform((value) => {
    // 日本語の業種名を英語のキーに変換
    return convertJapaneseIndustryToKey(value);
  })
  .refine((value) => {
    // 変換後の値が有効な業種キーかチェック
    const validIndustries = [
      'manufacturing', 'construction', 'food_beverage', 'chemicals', 'electronics',
      'automotive', 'healthcare', 'service', 'finance', 'education', 'retail',
      'transportation', 'energy', 'agriculture', 'government', 'nonprofit',
      'consulting', 'technology', 'real_estate', 'media', 'hospitality',
      'aerospace', 'pharmaceuticals', 'textiles', 'mining', 'other'
    ];
    return validIndustries.includes(value);
  }, {
    message: '無効な業種が指定されました'
  });

// フレームワークIDの定義
export const FrameworkIdSchema = z.enum([
  '4m',
  '5m1e',
  'shell',
  '4p',
  'sre',
  'general'
]);

// 原因カテゴリの定義（全フレームワーク対応）
export const CauseCategorySchema = z.enum([
  // General（汎用・現行システム）
  'human', 'technical', 'process', 'environment', 'culture',
  // 4M（製造業）
  'man', 'machine', 'material', 'method',
  // 5M1E（ISO品質管理）
  'measurement',
  // SHELL（航空・医療安全）
  'software', 'hardware', 'liveware', 'procedures',
  // 4P（マーケティング）
  'product', 'price', 'place', 'promotion',
  // SRE（IT・DevOps）
  'automation', 'monitoring', 'people', 'organization'
]);

// 分析コンテキストの検証スキーマ（XSS対策強化）
export const AnalysisContextSchema = z.object({
  industry: IndustrySchema,
  problem: safeTextTransform(500).refine(
    (text) => text.length >= 5,
    { message: '問題の説明は5文字以上必要です' }
  ),
  depth: z.number()
    .int()
    .min(1, '深さは1以上である必要があります')
    .max(8, '深さは8以下である必要があります'),
  selectedCauses: z.array(safeTextTransform(200)).default([]),
  maxCandidates: z.number().int().min(1).max(20).optional(),
  language: z.enum(['ja', 'en', 'zh']).default('ja').optional(),
  privacyProtectionEnabled: z.boolean().optional(),
  frameworkId: FrameworkIdSchema.default('general').optional()
});

// ツリーコマンド リクエストスキーマ
export const TreeCommandRequestSchema = z.object({
  instruction: safeTextTransform(500).refine(
    (text) => text.length >= 2,
    { message: '指示は2文字以上必要です' }
  ),
  tree: z.string().min(1, 'ツリーデータが必要です'),
  language: z.enum(['ja', 'en', 'zh']).default('ja'),
  industry: z.string().optional(),
  problem: z.string().optional(),
  frameworkId: FrameworkIdSchema.default('general').optional(),
  activeNodeId: z.string().optional(),
});

/**
 * 検証エラーをユーザーフレンドリーなメッセージに変換
 */
export function formatZodError(error: z.ZodError): string {
  const messages = error.errors.map(err => {
    const field = err.path.join('.');
    return `${field}: ${err.message}`;
  });
  return messages.join(', ');
}
