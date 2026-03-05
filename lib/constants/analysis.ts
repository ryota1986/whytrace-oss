/**
 * 分析関連の定数定義
 * フレームワーク拡張に対応するための一元管理
 */

/**
 * 1ノードあたりの最大分岐数
 * 6カテゴリフレームワーク（5M1E等）に対応するため8に設定
 */
export const MAX_BRANCHES_PER_NODE = 8;

/**
 * 分析ツリー全体の最大ノード数
 */
export const MAX_TOTAL_NODES = 40;

/**
 * 最大分析深度（5Why + 追加層）
 */
export const MAX_ANALYSIS_DEPTH = 8;

/**
 * デフォルトの原因候補生成数
 */
export const DEFAULT_CANDIDATES_COUNT = 8;
