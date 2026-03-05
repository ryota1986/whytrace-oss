/**
 * フレームワークシステムのメインエントリーポイント
 * 型定義、フレームワーク定義、ヘルパー関数をエクスポート
 */

// 型定義のエクスポート
export type {
  FrameworkId,
  LocalizedLabel,
  CategoryDefinition,
  Framework,
  FrameworkOption,
  AnalysisMode,
  AnalysisApproach,
  FTAGateType,
  FTANodeType,
} from './types';

// フレームワーク定義のエクスポート
export {
  FRAMEWORK_4M,
  FRAMEWORK_5M1E,
  FRAMEWORK_SHELL,
  FRAMEWORK_4P,
  FRAMEWORK_SRE,
  FRAMEWORK_GENERAL,
  FRAMEWORKS,
  DEFAULT_FRAMEWORK_ID,
} from './definitions';

import { FRAMEWORKS, DEFAULT_FRAMEWORK_ID } from './definitions';
import type { FrameworkId, Framework, CategoryDefinition, FrameworkOption } from './types';

/**
 * フレームワークIDからフレームワーク定義を取得
 * @param id フレームワークID
 * @returns フレームワーク定義（存在しない場合はデフォルト）
 */
export function getFramework(id: FrameworkId): Framework {
  return FRAMEWORKS[id] || FRAMEWORKS[DEFAULT_FRAMEWORK_ID];
}

/**
 * フレームワークのカテゴリ一覧を取得
 * @param id フレームワークID
 * @returns カテゴリ定義の配列
 */
export function getFrameworkCategories(id: FrameworkId): CategoryDefinition[] {
  const framework = getFramework(id);
  return framework.categories;
}

/**
 * フレームワーク内の特定カテゴリを取得
 * @param frameworkId フレームワークID
 * @param categoryKey カテゴリキー
 * @returns カテゴリ定義（存在しない場合はundefined）
 */
export function getCategoryByKey(
  frameworkId: FrameworkId,
  categoryKey: string
): CategoryDefinition | undefined {
  const categories = getFrameworkCategories(frameworkId);
  return categories.find(cat => cat.key === categoryKey);
}

/**
 * 業界キーに推奨されるフレームワークを取得
 * @param industryKey 業界キー
 * @returns 推奨フレームワークIDの配列
 */
export function getFrameworksForIndustry(industryKey: string): FrameworkId[] {
  const recommendations: FrameworkId[] = [];

  for (const [id, framework] of Object.entries(FRAMEWORKS)) {
    if (framework.applicableIndustries.includes(industryKey)) {
      recommendations.push(id as FrameworkId);
    }
  }

  // 該当がなければデフォルトを返す
  if (recommendations.length === 0) {
    recommendations.push(DEFAULT_FRAMEWORK_ID);
  }

  return recommendations;
}

/**
 * 業種から自動的に最適なフレームワークを1つ選択（おまかせモード用）
 * @param industryKey 業界キー
 * @returns 最適なフレームワークID
 */
export function getAutoFramework(industryKey: string): FrameworkId {
  // 業種別に最も適したフレームワークをマッピング
  const industryFrameworkMap: Record<string, FrameworkId> = {
    // 製造業系 → 4M分析が最適
    manufacturing: '4m',
    automotive: '4m',
    electronics: '4m',

    // 医療・航空 → 5M1E（環境・測定重視）
    healthcare: '5m1e',
    aviation: 'shell', // 航空はSHELLモデルが標準

    // IT・SaaS → SREアプローチ
    it: 'sre',
    saas: 'sre',
    software: 'sre',

    // 物流・サービス業 → 汎用
    logistics: 'general',
    retail: '4p',
    marketing: '4p',
    service: 'general',

    // 建設・エネルギー → 5M1E
    construction: '5m1e',
    energy: '5m1e',

    // 金融・保険 → 汎用
    finance: 'general',
    insurance: 'general',
  };

  // マッピングに存在すればそれを返す
  if (industryFrameworkMap[industryKey]) {
    return industryFrameworkMap[industryKey];
  }

  // マッピングにない場合は既存のgetFrameworksForIndustryを使用
  const recommendations = getFrameworksForIndustry(industryKey);
  return recommendations[0] || DEFAULT_FRAMEWORK_ID;
}

/**
 * UI選択用のフレームワークオプション一覧を取得
 * @param locale 言語コード ('ja' | 'en' | 'zh')
 * @param industryKey オプション：業界キー（推奨フラグ用）
 * @returns UI表示用オプション配列
 */
export function getFrameworkOptions(
  locale: 'ja' | 'en' | 'zh' = 'ja',
  industryKey?: string
): FrameworkOption[] {
  const recommendedIds = industryKey
    ? getFrameworksForIndustry(industryKey)
    : [];

  return Object.values(FRAMEWORKS).map(framework => ({
    id: framework.id,
    name: framework.name[locale],
    description: framework.description[locale],
    categoryCount: framework.categories.length,
    recommended: recommendedIds.includes(framework.id),
  }));
}

/**
 * フレームワークの最大分岐数を取得
 * @param id フレームワークID
 * @returns 最大分岐数
 */
export function getMaxBranches(id: FrameworkId): number {
  const framework = getFramework(id);
  return framework.maxBranches;
}

/**
 * カテゴリキーがフレームワーク内で有効かチェック
 * @param frameworkId フレームワークID
 * @param categoryKey カテゴリキー
 * @returns 有効な場合true
 */
export function isValidCategory(frameworkId: FrameworkId, categoryKey: string): boolean {
  const categories = getFrameworkCategories(frameworkId);
  return categories.some(cat => cat.key === categoryKey);
}

/**
 * フレームワーク間でカテゴリをマッピング（互換性用）
 * @param sourceFrameworkId 元のフレームワークID
 * @param targetFrameworkId 変換先のフレームワークID
 * @param categoryKey 元のカテゴリキー
 * @returns 変換先のカテゴリキー（マッピングできない場合は最初のカテゴリ）
 */
export function mapCategoryBetweenFrameworks(
  sourceFrameworkId: FrameworkId,
  targetFrameworkId: FrameworkId,
  categoryKey: string
): string {
  // 同じフレームワークならそのまま返す
  if (sourceFrameworkId === targetFrameworkId) {
    return categoryKey;
  }

  const targetCategories = getFrameworkCategories(targetFrameworkId);

  // 同じキーが存在すればそれを使用
  if (targetCategories.some(cat => cat.key === categoryKey)) {
    return categoryKey;
  }

  // マッピングテーブル（大まかな対応関係）
  const categoryMappings: Record<string, string[]> = {
    // 人的要因系
    human: ['man', 'liveware', 'people'],
    man: ['human', 'liveware', 'people'],
    liveware: ['human', 'man', 'people'],
    people: ['human', 'man', 'liveware'],

    // 技術/機械系
    technical: ['machine', 'hardware', 'product', 'software', 'automation'],
    machine: ['technical', 'hardware', 'product', 'software', 'automation'],
    hardware: ['machine', 'technical', 'product'],
    software: ['technical', 'machine', 'automation'],
    automation: ['software', 'technical', 'machine'],

    // プロセス/手法系
    process: ['method', 'procedures', 'place'],
    method: ['process', 'procedures'],
    procedures: ['process', 'method'],

    // 環境系
    environment: ['milieu', 'place', 'promotion'],
    milieu: ['environment', 'place'],
    place: ['environment', 'milieu', 'promotion'],

    // 材料/製品系
    material: ['product'],
    product: ['material'],

    // 組織/文化系
    culture: ['organization', 'promotion'],
    organization: ['culture'],

    // 測定系
    measurement: ['monitoring'],
    monitoring: ['measurement'],

    // 価格系
    price: ['process'],

    // マーケティング系
    promotion: ['environment', 'culture'],
  };

  // マッピングを試行
  const possibleMappings = categoryMappings[categoryKey] || [];
  for (const mapped of possibleMappings) {
    if (targetCategories.some(cat => cat.key === mapped)) {
      return mapped;
    }
  }

  // マッピングできない場合は最初のカテゴリを返す
  return targetCategories[0]?.key || categoryKey;
}

/**
 * すべてのフレームワークIDを取得
 * @returns フレームワークIDの配列
 */
export function getAllFrameworkIds(): FrameworkId[] {
  return Object.keys(FRAMEWORKS) as FrameworkId[];
}

/**
 * カテゴリキーからUI表示用の色クラスを取得
 * すべてのフレームワークのカテゴリを検索して色を返す
 * @param categoryKey カテゴリキー
 * @returns {bgColor, textColor, borderColor} Tailwindクラス
 */
export function getCategoryColorClasses(categoryKey: string | undefined): {
  bgColor: string;
  textColor: string;
  borderColor: string;
} {
  const defaultColors = {
    bgColor: 'bg-gray-100',
    textColor: 'text-gray-800',
    borderColor: 'border-gray-300',
  };

  if (!categoryKey) return defaultColors;

  // カスタムカテゴリ用の特別な色
  if (categoryKey === 'custom') {
    return {
      bgColor: 'bg-violet-100',
      textColor: 'text-violet-800',
      borderColor: 'border-violet-300',
    };
  }

  // すべてのフレームワークからカテゴリを検索
  for (const framework of Object.values(FRAMEWORKS)) {
    const category = framework.categories.find(c => c.key === categoryKey);
    if (category) {
      // bgColor: "bg-emerald-100" → borderColor: "border-emerald-300"
      const colorBase = category.bgColor.replace('bg-', '').replace('-100', '');
      return {
        bgColor: category.bgColor,
        textColor: category.color,
        borderColor: `border-${colorBase}-300`,
      };
    }
  }

  return defaultColors;
}

/**
 * カテゴリキーからUI表示用のラベルを取得
 * すべてのフレームワークのカテゴリを検索してラベルを返す
 * @param categoryKey カテゴリキー
 * @param locale 言語コード
 * @returns カテゴリラベル（見つからない場合は「未分類」）
 */
export function getCategoryDisplayLabel(
  categoryKey: string | undefined,
  locale: 'ja' | 'en' | 'zh' = 'ja'
): string {
  if (!categoryKey) {
    return locale === 'ja' ? '未分類' : locale === 'zh' ? '未分类' : 'Uncategorized';
  }

  // カスタムカテゴリ用のラベル
  if (categoryKey === 'custom') {
    return locale === 'ja' ? 'カスタム視点' : locale === 'zh' ? '自定义视角' : 'Custom Perspective';
  }

  // すべてのフレームワークからカテゴリを検索
  for (const framework of Object.values(FRAMEWORKS)) {
    const category = framework.categories.find(c => c.key === categoryKey);
    if (category) {
      return category.label[locale];
    }
  }

  // 見つからない場合はキーをそのまま返す
  return categoryKey;
}

/**
 * ノードカード用の色クラスを取得（border-X-500 bg-X-50形式）
 * @param categoryKey カテゴリキー
 * @returns Tailwindクラス文字列
 */
export function getNodeCardColorClass(categoryKey: string | undefined): string {
  if (!categoryKey) return 'border-gray-500 bg-gray-50';

  // カスタムカテゴリ用の色
  if (categoryKey === 'custom') {
    return 'border-violet-500 bg-violet-50';
  }

  // すべてのフレームワークからカテゴリを検索
  for (const framework of Object.values(FRAMEWORKS)) {
    const category = framework.categories.find(c => c.key === categoryKey);
    if (category) {
      // bgColor: "bg-emerald-100" → "border-emerald-500 bg-emerald-50"
      const colorBase = category.bgColor.replace('bg-', '').replace('-100', '');
      return `border-${colorBase}-500 bg-${colorBase}-50`;
    }
  }

  return 'border-gray-500 bg-gray-50';
}
