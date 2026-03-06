/**
 * グローバル型定義
 * 5 Whys分析アプリケーション全体で使用する型を定義
 */

// フレームワーク関連のエクスポート
export type { FrameworkId, LocalizedLabel, CategoryDefinition, Framework, FrameworkOption, AnalysisMode, FTAGateType, FTANodeType } from '@/lib/frameworks';

// 業種の定義
// 業種キーの定義（多言語対応）
export const INDUSTRY_KEYS = [
  'manufacturing',
  'construction', 
  'food_beverage',
  'chemicals',
  'electronics',
  'automotive',
  'healthcare',
  'service',
  'finance',
  'education',
  'retail',
  'transportation',
  'energy',
  'agriculture',
  'government',
  'nonprofit',
  'consulting',
  'technology',
  'real_estate',
  'media',
  'hospitality',
  'aerospace',
  'pharmaceuticals',
  'textiles',
  'mining',
  'other'
] as const;

// 業種キーから日本語名への変換（後方互換性のため）
export const INDUSTRIES = [
  '製造業',
  '建設業',
  '食品・飲料',
  '化学',
  '電子機器',
  '自動車',
  '医療・介護',
  'サービス業',
  '金融・保険',
  '教育',
  '小売業',
  '運輸・物流',
  'エネルギー',
  '農業・林業・漁業',
  '官公庁',
  '非営利団体',
  'コンサルティング',
  'IT・技術',
  '不動産',
  'メディア・広告',
  '宿泊・飲食',
  '航空宇宙',
  '医薬品',
  '繊維・アパレル',
  '鉱業',
  'その他'
] as const;

export type IndustryKey = typeof INDUSTRY_KEYS[number];
export type Industry = IndustryKey; // 新しい多言語対応システムではIndustryKeyを使用

// 日本語業種名からIndustryKeyへの変換マップ
export const JAPANESE_TO_ENGLISH_INDUSTRY_MAP: Record<string, IndustryKey> = {
  '製造業': 'manufacturing',
  '建設業': 'construction', 
  '食品・飲料': 'food_beverage',
  '化学': 'chemicals',
  '電子機器': 'electronics',
  '自動車': 'automotive',
  '医療・介護': 'healthcare',
  'サービス業': 'service',
  '金融・保険': 'finance',
  '教育': 'education',
  '小売業': 'retail',
  '運輸・物流': 'transportation',
  'エネルギー': 'energy',
  '農業・林業・漁業': 'agriculture',
  '官公庁': 'government',
  '非営利団体': 'nonprofit',
  'コンサルティング': 'consulting',
  'IT・技術': 'technology',
  '不動産': 'real_estate',
  'メディア・広告': 'media',
  '宿泊・飲食': 'hospitality',
  '航空宇宙': 'aerospace',
  '医薬品': 'pharmaceuticals',
  '繊維・アパレル': 'textiles',
  '鉱業': 'mining',
  'その他': 'other'
};

/**
 * 日本語業種名をIndustryKey（英語）に変換する関数
 * @param japaneseIndustry 日本語の業種名
 * @returns IndustryKey（英語）または元の値（既に英語の場合）
 */
export function convertJapaneseIndustryToKey(japaneseIndustry: string): IndustryKey {
  // 既に英語のキーの場合はそのまま返す
  if (INDUSTRY_KEYS.includes(japaneseIndustry as IndustryKey)) {
    return japaneseIndustry as IndustryKey;
  }
  
  // 日本語から英語に変換
  const englishKey = JAPANESE_TO_ENGLISH_INDUSTRY_MAP[japaneseIndustry];
  if (englishKey) {
    return englishKey;
  }
  
  // 見つからない場合はデフォルトで'other'を返す
  console.warn(`Unknown industry: ${japaneseIndustry}, defaulting to 'other'`);
  return 'other';
}

// 原因カテゴリの定義
// すべてのフレームワークのカテゴリキーを統合したユニオン型
export type CauseCategory =
  // General（汎用・現行システム）
  | 'human' | 'technical' | 'process' | 'environment' | 'culture'
  // 4M（製造業）
  | 'man' | 'machine' | 'material' | 'method'
  // 5M1E（ISO品質管理）
  | 'measurement' // man, machine, material, method, environmentは上記で定義済み
  // SHELL（航空・医療安全）
  | 'software' | 'hardware' | 'liveware' | 'liveware_self' | 'liveware_others' | 'procedures' // environmentは上記で定義済み
  // 4P（マーケティング）
  | 'product' | 'price' | 'place' | 'promotion'
  // SRE（IT・DevOps）
  | 'code' | 'configuration' | 'infrastructure' | 'dependencies' | 'capacity'
  | 'automation' | 'monitoring' | 'people' | 'organization'; // software, processは上記で定義済み

// 後方互換性のための汎用カテゴリ（general フレームワーク用）
export type GeneralCauseCategory = 'human' | 'technical' | 'process' | 'environment' | 'culture';

// AI生成の原因候補
export interface CauseCandidate {
  id: string;
  text: string;
  category: CauseCategory;
  parentNodeId?: string; // どのノードから生成されたか
  isUserGenerated?: boolean; // ユーザーが手動で追加したか
  privacyChecked?: boolean; // プライバシーチェック済みか
  // API互換性のためのフィールド
  label?: string; // APIがlabelフィールドで返す場合の互換性
  confidence?: number; // AI生成時の信頼度
  reasoning?: string; // AI生成時の理由
  isTerminal?: boolean; // 終端ノードかどうか
}

// GPT-5-nano戦略で使用される原因候補型（後方互換性）
export interface Cause {
  id: string;
  label: string;
  category: CauseCategory;
  confidence: number;
  reasoning: string;
  isTerminal: boolean;
}

// AIレスポンスの型
export interface AIResponse {
  causes: CauseCandidate[];
  insights?: string;
  cached?: boolean;
  // エラー復旧用の代替フィールド（型安全性のため）
  candidates?: CauseCandidate[];
  results?: CauseCandidate[];
  items?: CauseCandidate[];
}

// 分析コンテキスト
export interface AnalysisContext {
  industry: Industry;
  problem: string;
  depth: number;
  selectedCauses: string[];
  frameworkId?: import('@/lib/frameworks').FrameworkId; // 使用フレームワーク（デフォルト: 'general'）
}

// グラフのノード
export interface WhyNode {
  id: string;
  data: {
    label: string;
    depth: number;
    category?: CauseCategory;
    isSelected?: boolean; // 選択状態（非推奨）
    isActive?: boolean; // アクティブ状態
    isExpanded?: boolean; // 展開済み状態
    isTerminal?: boolean; // 末端指定
    parentId?: string; // 親ノードのID
    childIds: string[]; // 子ノードのIDリスト（新規追加）
    isEditing?: boolean; // 編集中フラグ
    isEdited: boolean; // 編集済みフラグ（新規追加）
    childCount?: number; // 子ノード数
    countermeasures?: CountermeasurePackage; // 対策データ（生成済みの場合）
    hasCountermeasure: boolean; // 対策生成済みフラグ（新規追加）
    // FTA（Fault Tree Analysis）専用フィールド
    gateType?: import('@/lib/frameworks').FTAGateType; // AND/ORゲートタイプ
    nodeType?: import('@/lib/frameworks').FTANodeType; // ノードタイプ（top_event/intermediate/basic_event/undeveloped）
    probability?: number; // 発生確率（0-1、オプション）
  };
  position: { x: number; y: number };
  type?: string;
  style?: React.CSSProperties;
}

// グラフのエッジ
export interface WhyEdge {
  id: string;
  source: string;
  target: string;
  animated?: boolean;
  style?: React.CSSProperties;
}

// 分析セッション
export interface AnalysisSession {
  id: string;
  createdAt: string; // ISO date string
  industry: Industry;
  problem: string;
  frameworkId: import('@/lib/frameworks').FrameworkId; // 使用フレームワーク（デフォルト: 'general'）
  nodes: WhyNode[];
  edges: WhyEdge[];
  rootCause?: string;
  completedDepth: number;
  isCompleted: boolean;
  activeNodeId?: string; // 現在アクティブなノード
  history?: HistoryEntry[]; // Undo/Redo用の履歴
  historyIndex?: number; // 現在の履歴位置
}

// 履歴エントリ
export interface HistoryEntry {
  nodes: WhyNode[];
  edges: WhyEdge[];
  timestamp: string;
  action: string; // '追加' | '削除' | '編集' など
}

// ユーザープラン
export type UserPlan = 'free' | 'starter' | 'pay-per-case';

// ユーザー設定
export interface UserSettings {
  plan: UserPlan;
  companyName?: string;
  companyLogo?: string;
  trialEndsAt?: string; // ISO date string
}

// 階層別視点テンプレート
export interface PerspectiveTemplate {
  level: number; // 階層レベル (1-5)
  questions: string[]; // その階層で問うべき質問
  focusAreas: string[]; // 注目すべき領域
  examples: string[]; // 例示
}

// 対策パッケージ
export interface CountermeasurePackage {
  id: string;
  nodeId: string; // 対象ノードID
  category: CauseCategory;
  shortTerm: Countermeasure[]; // 短期対策
  mediumTerm: Countermeasure[]; // 中期対策
  longTerm: Countermeasure[]; // 長期対策
  preventive: Countermeasure[]; // 予防策
  monitoring: MonitoringPlan; // モニタリング計画
}

// 個別対策
export interface Countermeasure {
  id: string;
  description: string;
  rationale?: string; // この対策を選んだ理由・根拠
  priority: 'high' | 'medium' | 'low';
  estimatedDays: number; // 実施予定日数
  requiredResources: string[]; // 必要なリソース
  expectedEffect: string; // 期待される効果
  kpi?: string; // 効果測定指標
}

// モニタリング計画
export interface MonitoringPlan {
  frequency: 'daily' | 'weekly' | 'monthly';
  metrics: string[]; // 監視する指標
  thresholds: { metric: string; warning: number; critical: number }[];
  reviewCycle: number; // レビューサイクル（日数）
}

// 並列処理用型定義（GPT-5アシスタント推奨の堅牢な型システム）

// バッチ生成リクエスト
export interface BatchGenerationRequest {
  industry: string;
  problem: string;
  nodes: WhyNode[];
  causePaths: string[][];
  language?: string;
}

// バッチ生成結果（個別ノード）
export interface BatchGenerationResult {
  nodeId: string;
  success: boolean;
  countermeasurePackage?: CountermeasurePackage;
  error?: string;
  debugData?: any;
  processingTimeMs?: number;
}

// バッチ生成レスポンス
export interface BatchGenerationResponse {
  results: BatchGenerationResult[];
  summary: {
    total: number;
    successful: number;
    failed: number;
    processingTimeMs: number;
  };
  fallbackUsed: boolean;
  requestId?: string;
}

// 進捗表示用状態
export interface BatchGenerationProgress {
  nodeId: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  progress: number; // 0-100
  result?: BatchGenerationResult;
  startTime?: number;
  endTime?: number;
}

// エラー種別（詳細なエラー分類）
export type BatchGenerationErrorType = 
  | 'network_error'
  | 'timeout_error'
  | 'api_rate_limit'
  | 'validation_error'
  | 'server_error'
  | 'unknown_error';

// 詳細エラー情報
export interface BatchGenerationError {
  type: BatchGenerationErrorType;
  message: string;
  nodeId: string;
  retryable: boolean;
  timestamp: number;
}

// ツリー修正操作の型定義
export type TreeOperationType =
  | 'updateLabel'
  | 'deleteNode'
  | 'addChild'
  | 'toggleTerminal'
  | 'replaceSubtree';

export interface TreeOperation {
  type: TreeOperationType;
  nodeId: string;
  // updateLabel
  newLabel?: string;
  // addChild
  childLabel?: string;
  childCategory?: CauseCategory;
  // replaceSubtree
  newChildren?: { label: string; category: CauseCategory }[];
}

export interface TreeCommandResponse {
  operations: TreeOperation[];
  explanation: string;
  confidence: number;
  ambiguous: boolean;
  clarificationNeeded?: string;
}