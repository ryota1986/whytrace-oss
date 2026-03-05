/**
 * フレームワーク関連の型定義
 * 複数の分析フレームワーク（4M, 5M1E, SHELL, 4P, SRE, 汎用）をサポート
 */

/**
 * サポートされるフレームワークID
 */
export type FrameworkId = '4m' | '5m1e' | 'shell' | '4p' | 'sre' | 'general';

/**
 * 分析モード
 * - why5: なぜなぜ分析（カテゴリ別一本道）
 * - fta: FTA（Fault Tree Analysis、AND/ORゲートによる分岐構造）
 */
export type AnalysisMode = 'why5' | 'fta';

/**
 * 分析アプローチ
 * - auto: おまかせ（業種から自動でフレームワークを選択）
 * - framework: フレームワーク指定（ユーザーが選択）
 * - custom: カスタム（ユーザー自由記述による分析）
 */
export type AnalysisApproach = 'auto' | 'framework' | 'custom';

/**
 * FTA専用: ゲートタイプ
 * - AND: 全ての子ノードが真の場合に親が真
 * - OR: いずれかの子ノードが真の場合に親が真
 */
export type FTAGateType = 'AND' | 'OR' | null;

/**
 * FTA専用: ノードタイプ
 * - top_event: 頂上事象（分析対象の問題）
 * - intermediate: 中間事象
 * - basic_event: 基本事象（これ以上分解不可）
 * - undeveloped: 未展開事象
 */
export type FTANodeType = 'top_event' | 'intermediate' | 'basic_event' | 'undeveloped' | null;

/**
 * 多言語対応のラベル
 */
export interface LocalizedLabel {
  ja: string;
  en: string;
  zh: string;
}

/**
 * カテゴリ定義
 */
export interface CategoryDefinition {
  /** カテゴリの一意キー */
  key: string;
  /** 多言語ラベル */
  label: LocalizedLabel;
  /** 表示色（Tailwind CSS クラス用） */
  color: string;
  /** 背景色（Tailwind CSS クラス用） */
  bgColor: string;
  /** アイコン名（lucide-react） */
  icon: string;
  /** 説明文 */
  description: LocalizedLabel;
  /** 使用例 */
  examples: LocalizedLabel;
}

/**
 * フレームワーク定義
 */
export interface Framework {
  /** フレームワークID */
  id: FrameworkId;
  /** フレームワーク名 */
  name: LocalizedLabel;
  /** 説明文 */
  description: LocalizedLabel;
  /** カテゴリ一覧 */
  categories: CategoryDefinition[];
  /** 推奨業界キー */
  applicableIndustries: string[];
  /** このフレームワーク用の最大分岐数 */
  maxBranches: number;
  /** 出典・参照 */
  source: string;
}

/**
 * フレームワーク選択オプション（UI用）
 */
export interface FrameworkOption {
  id: FrameworkId;
  name: string;
  description: string;
  categoryCount: number;
  recommended?: boolean;
}
