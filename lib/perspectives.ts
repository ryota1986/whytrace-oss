/**
 * 階層別視点テンプレート
 * 各階層で着目すべき視点と質問を定義
 */

import { PerspectiveTemplate, Industry, IndustryKey } from '@/types';

// 業界キーから日本語名への変換（perspectives用）
const INDUSTRY_KEY_TO_JAPANESE = {
  'manufacturing': '製造業',
  'construction': '建設業',
  'food_beverage': '食品加工業',
  'chemicals': '化学工業',
  'electronics': '電子部品製造',
  'automotive': '自動車製造',
  'healthcare': '医療機器製造',
  'service': 'サービス業',
  'finance': '金融業',
  'education': '教育機関',
  'retail': '小売業',
  'transportation': '運輸業',
  'energy': 'エネルギー業',
  'agriculture': '農業',
  'government': '官公庁',
  'nonprofit': '非営利団体',
  'consulting': 'コンサルティング',
  'technology': 'IT・技術',
  'real_estate': '不動産業',
  'media': 'メディア業',
  'hospitality': '宿泊・飲食業',
  'aerospace': '航空宇宙産業',
  'pharmaceuticals': '製薬業',
  'textiles': '繊維業',
  'mining': '鉱業',
  'other': 'その他'
} as const;

// 業種別の階層テンプレート（内部では日本語名を使用）
export const PERSPECTIVE_TEMPLATES: Record<string, PerspectiveTemplate[]> = {
  '製造業': [
    {
      level: 1,
      questions: [
        'analysis:perspectives.manufacturing.level_1.question_1',
        'analysis:perspectives.manufacturing.level_1.question_2',
        'analysis:perspectives.manufacturing.level_1.question_3',
      ],
      focusAreas: ['生産工程', '品質管理', '設備状態', '作業環境'],
      examples: ['機械の異音', '製品の寸法不良', '生産ラインの停止'],
    },
    {
      level: 2,
      questions: [
        'analysis:perspectives.manufacturing.level_2.question_1',
        'analysis:perspectives.manufacturing.level_2.question_2', 
        'analysis:perspectives.manufacturing.level_2.question_3',
      ],
      focusAreas: ['作業標準', '設備保全', '材料管理', '技能レベル'],
      examples: ['手順書の不備', '点検漏れ', '材料のばらつき'],
    },
    {
      level: 3,
      questions: [
        '管理システムに不備はありませんか？',
        '情報伝達に問題はありませんか？',
        '教育訓練は十分ですか？',
      ],
      focusAreas: ['管理体制', 'コミュニケーション', '教育システム', '標準化'],
      examples: ['管理基準の不明確さ', '連絡ミス', '教育不足'],
    },
    {
      level: 4,
      questions: [
        '組織文化や風土に問題はありませんか？',
        'リソース配分は適切ですか？',
        '意思決定プロセスに課題はありませんか？',
      ],
      focusAreas: ['組織文化', 'リソース管理', '意思決定', '優先順位'],
      examples: ['安全意識の欠如', '人員不足', '判断の遅れ'],
    },
    {
      level: 5,
      questions: [
        '経営方針や戦略に根本的な問題はありませんか？',
        '市場環境の変化への対応は適切ですか？',
        '組織の価値観と実際の行動にギャップはありませんか？',
      ],
      focusAreas: ['経営戦略', '市場適応', '企業理念', 'ガバナンス'],
      examples: ['戦略の不整合', '市場変化への対応遅れ', '理念と実践の乖離'],
    },
  ],
  
  '建設業': [
    {
      level: 1,
      questions: [
        '問題は現場のどの作業で発生しましたか？',
        '安全基準は遵守されていましたか？',
        '工程の遅延はどの程度ですか？',
      ],
      focusAreas: ['施工現場', '安全管理', '工程管理', '品質確認'],
      examples: ['施工ミス', '安全事故', '工期遅延'],
    },
    {
      level: 2,
      questions: [
        '施工計画に不備はありませんでしたか？',
        '作業員の技能は適切でしたか？',
        '資材や機材の管理は適切でしたか？',
      ],
      focusAreas: ['施工計画', '技能管理', '資材管理', '協力会社'],
      examples: ['計画の不備', '技能不足', '資材不足'],
    },
    {
      level: 3,
      questions: [
        '現場管理体制に問題はありませんか？',
        '設計と施工の連携は取れていますか？',
        '品質管理システムは機能していますか？',
      ],
      focusAreas: ['現場管理', '設計施工連携', '品質システム', '安全体制'],
      examples: ['管理不足', '設計変更の伝達ミス', '検査体制の不備'],
    },
    {
      level: 4,
      questions: [
        'プロジェクト管理に構造的な問題はありませんか？',
        'リスク管理は適切に行われていますか？',
        '組織間の連携に課題はありませんか？',
      ],
      focusAreas: ['プロジェクト管理', 'リスク管理', '組織連携', '契約管理'],
      examples: ['PM体制の不備', 'リスク評価の甘さ', '部門間の対立'],
    },
    {
      level: 5,
      questions: [
        '事業戦略と現場運営にギャップはありませんか？',
        '業界の変化への対応は適切ですか？',
        '企業文化が問題解決を妨げていませんか？',
      ],
      focusAreas: ['事業戦略', '業界動向', '企業文化', '経営判断'],
      examples: ['戦略と現場の乖離', '新技術への対応遅れ', '責任回避文化'],
    },
  ],
  
  '食品加工業': [
    {
      level: 1,
      questions: [
        '衛生管理のどの部分で問題が発生しましたか？',
        '温度管理や時間管理は適切でしたか？',
        '異物混入の可能性はありませんか？',
      ],
      focusAreas: ['衛生管理', '温度管理', '異物対策', '製造工程'],
      examples: ['細菌汚染', '温度逸脱', '異物混入'],
    },
    {
      level: 2,
      questions: [
        'HACCP管理は適切に実施されていますか？',
        '従業員の衛生教育は十分ですか？',
        '原材料の管理に問題はありませんか？',
      ],
      focusAreas: ['HACCP', '衛生教育', '原材料管理', '設備清掃'],
      examples: ['CCP管理の不備', '手洗い不足', '原材料の品質問題'],
    },
    {
      level: 3,
      questions: [
        '品質保証体制に不備はありませんか？',
        'サプライチェーン管理は適切ですか？',
        'トレーサビリティは確保されていますか？',
      ],
      focusAreas: ['品質保証', 'SCM', 'トレーサビリティ', '監査体制'],
      examples: ['QA体制の不備', 'サプライヤー管理不足', '記録の不備'],
    },
    {
      level: 4,
      questions: [
        '食品安全文化は醸成されていますか？',
        'リソース配分は食品安全を優先していますか？',
        '外部環境の変化に対応できていますか？',
      ],
      focusAreas: ['食品安全文化', 'リソース配分', '規制対応', '顧客要求'],
      examples: ['安全意識の低さ', '投資不足', '法規制への対応遅れ'],
    },
    {
      level: 5,
      questions: [
        '経営理念は食品安全を最優先していますか？',
        'ビジネスモデルに無理はありませんか？',
        'ステークホルダーとの関係は健全ですか？',
      ],
      focusAreas: ['経営理念', 'ビジネスモデル', 'ステークホルダー', 'リスク管理'],
      examples: ['利益優先の文化', '無理な価格競争', '信頼関係の欠如'],
    },
  ],
  
  // 他の業種も同様に定義（簡略化のため省略）
  '化学工業': generateDefaultTemplates('chemicals'),
  '電子部品製造': generateDefaultTemplates('electronics'),
  '自動車製造': generateDefaultTemplates('automotive'),
  '医療機器製造': generateDefaultTemplates('healthcare'),
  'その他': generateDefaultTemplates('other'),
};

// デフォルトテンプレート生成関数
function generateDefaultTemplates(industry: Industry): PerspectiveTemplate[] {
  return [
    {
      level: 1,
      questions: [
        '問題の直接的な現象は何ですか？',
        'いつ、どこで、どのように発生しましたか？',
        '影響範囲と深刻度はどの程度ですか？',
      ],
      focusAreas: ['現象把握', '発生状況', '影響評価', '緊急度'],
      examples: ['設備故障', '品質不良', '作業ミス'],
    },
    {
      level: 2,
      questions: [
        '作業方法や手順に問題はありませんか？',
        '使用している設備や道具は適切ですか？',
        '環境条件に問題はありませんか？',
      ],
      focusAreas: ['作業方法', '設備・道具', '環境要因', '人的要因'],
      examples: ['手順の不備', '設備の劣化', '環境の変化'],
    },
    {
      level: 3,
      questions: [
        '管理方法やシステムに問題はありませんか？',
        '情報共有や連携は適切ですか？',
        '教育や訓練は十分ですか？',
      ],
      focusAreas: ['管理システム', '情報共有', '教育訓練', '組織連携'],
      examples: ['管理の不備', '情報伝達ミス', '教育不足'],
    },
    {
      level: 4,
      questions: [
        '組織構造や文化に問題はありませんか？',
        'リソースの配分は適切ですか？',
        '意思決定プロセスは機能していますか？',
      ],
      focusAreas: ['組織構造', '企業文化', 'リソース管理', '意思決定'],
      examples: ['組織の硬直化', 'リソース不足', '意思決定の遅れ'],
    },
    {
      level: 5,
      questions: [
        '経営方針や戦略に根本的な問題はありませんか？',
        '外部環境への適応は適切ですか？',
        'ビジョンと現実にギャップはありませんか？',
      ],
      focusAreas: ['経営戦略', '環境適応', 'ビジョン', 'ガバナンス'],
      examples: ['戦略の不在', '環境変化への対応遅れ', 'ビジョンの形骸化'],
    },
  ];
}

/**
 * 特定の業種と階層に対する視点テンプレートを取得
 */
export function getPerspectiveTemplate(
  industry: Industry,
  level: number
): PerspectiveTemplate | undefined {
  // 業界キーを日本語名に変換
  const industryName = INDUSTRY_KEY_TO_JAPANESE[industry as keyof typeof INDUSTRY_KEY_TO_JAPANESE] || industry;
  const templates = PERSPECTIVE_TEMPLATES[industryName];
  return templates?.find(t => t.level === level);
}

/**
 * 特定の業種と階層に対する翻訳済み視点テンプレートを取得
 */
export function getTranslatedPerspectiveTemplate(
  industry: Industry,
  level: number,
  t: (key: string) => string
): PerspectiveTemplate | undefined {
  const template = getPerspectiveTemplate(industry, level);
  if (!template) return undefined;
  
  // 翻訳キーを実際のテキストに変換
  const translatedQuestions = template.questions.map(q => {
    // 翻訳キーかどうかチェック
    if (q.includes('analysis:perspectives')) {
      return t(q);
    }
    // 従来の直接テキストはそのまま返す
    return q;
  });
  
  return {
    ...template,
    questions: translatedQuestions
  };
}

/**
 * 現在の分析状況に基づいて関連する質問を生成
 */
export function generateContextualQuestions(
  industry: Industry,
  level: number,
  currentProblem: string,
  previousCauses: string[]
): string[] {
  const template = getPerspectiveTemplate(industry, level);
  if (!template) return [];
  
  // テンプレートの質問をベースに、文脈を考慮した質問を生成
  const contextualQuestions = template.questions.map(q => {
    // 前の原因を考慮して質問をカスタマイズ
    if (previousCauses.length > 0) {
      const lastCause = previousCauses[previousCauses.length - 1];
      return q.replace('問題', `「${lastCause}」という状況`);
    }
    return q;
  });
  
  return contextualQuestions;
}

/**
 * 分析の深さに基づいて推奨される焦点領域を取得
 */
export function getRecommendedFocusAreas(
  industry: Industry,
  level: number
): string[] {
  const template = getPerspectiveTemplate(industry, level);
  return template?.focusAreas || [];
}

/**
 * 階層に応じた分析の観点を提供
 * 現在は翻訳キーを返し、コンポーネント側で翻訳する
 */
export function getAnalysisPerspective(level: number): string {
  const perspectiveKeys = [
    'analysis:analysis_perspective.level_1',
    'analysis:analysis_perspective.level_2', 
    'analysis:analysis_perspective.level_3',
    'analysis:analysis_perspective.level_4',
    'analysis:analysis_perspective.level_5',
  ];
  
  return perspectiveKeys[level - 1] || 'analysis:analysis_perspective.deep_cause';
}