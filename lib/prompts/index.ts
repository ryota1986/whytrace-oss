/**
 * OpenAI プロンプト管理システム
 * プロンプトを外部ファイル化してメンテナンス性を向上
 * Phase 5: フレームワーク対応
 */

import { CauseCategory } from '@/types';
import {
  getFramework,
  type FrameworkId,
  type CategoryDefinition
} from '@/lib/frameworks';

// プロンプト設定インターface
export interface PromptConfig {
  model: string;
  temperature: number;
  maxTokens: number;
}

// 原因生成用プロンプト設定
export const CAUSE_GENERATION_CONFIG: PromptConfig = {
  model: process.env.OPENAI_MODEL_CAUSE_GENERATION || 'gpt-4o-mini',
  temperature: 0.7,
  maxTokens: 400,
};

// 対策生成用プロンプト設定
export const COUNTERMEASURE_CONFIG: PromptConfig = {
  model: process.env.OPENAI_MODEL_COUNTERMEASURE_GENERATION || 'gpt-4o',
  temperature: 0.7,
  maxTokens: 3000,
};

/**
 * 業界キーから多言語名への変換（プロンプト用）
 */
export const INDUSTRY_KEY_TO_NAME = {
  ja: {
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
  },
  en: {
    'manufacturing': 'Manufacturing',
    'construction': 'Construction',
    'food_beverage': 'Food & Beverage',
    'chemicals': 'Chemical Industry',
    'electronics': 'Electronics Manufacturing',
    'automotive': 'Automotive Manufacturing',
    'healthcare': 'Healthcare Equipment',
    'service': 'Service Industry',
    'finance': 'Financial Services',
    'education': 'Education',
    'retail': 'Retail',
    'transportation': 'Transportation',
    'energy': 'Energy',
    'agriculture': 'Agriculture',
    'government': 'Government',
    'nonprofit': 'Non-profit',
    'consulting': 'Consulting',
    'technology': 'IT & Technology',
    'real_estate': 'Real Estate',
    'media': 'Media',
    'hospitality': 'Hospitality',
    'aerospace': 'Aerospace',
    'pharmaceuticals': 'Pharmaceuticals',
    'textiles': 'Textiles',
    'mining': 'Mining',
    'other': 'Other'
  },
  zh: {
    'manufacturing': '制造业',
    'construction': '建筑业',
    'food_beverage': '食品饮料',
    'chemicals': '化工行业',
    'electronics': '电子制造',
    'automotive': '汽车制造',
    'healthcare': '医疗设备',
    'service': '服务业',
    'finance': '金融业',
    'education': '教育',
    'retail': '零售业',
    'transportation': '运输业',
    'energy': '能源',
    'agriculture': '农业',
    'government': '政府',
    'nonprofit': '非营利',
    'consulting': '咨询',
    'technology': 'IT技术',
    'real_estate': '房地产',
    'media': '媒体',
    'hospitality': '酒店餐饮',
    'aerospace': '航空航天',
    'pharmaceuticals': '制药业',
    'textiles': '纺织业',
    'mining': '采矿业',
    'other': '其他'
  }
} as const;

/**
 * 業界別の専門用語と着眼点（多言語対応）
 */
export const INDUSTRY_CONTEXT = {
  ja: {
    'Manufacturing': {
      terminology: ['品質管理', '製造工程', '検査', '作業標準', '設備保全', '安全管理'],
      focusAreas: ['工程管理', '品質保証', '設備効率', '作業環境', '人材育成'],
    },
    'Construction': {
      terminology: ['施工管理', '品質検査', '安全対策', '工程管理', '資材管理', '現場監督'],
      focusAreas: ['施工品質', '安全管理', '工程進捗', '資材調達', '技能向上'],
    },
    'Food & Beverage': {
      terminology: ['食品安全', 'HACCP', '衛生管理', '品質検査', '温度管理', '異物混入'],
      focusAreas: ['衛生管理', '品質保持', '工程制御', '設備清浄', '作業訓練'],
    },
  },
  en: {
    'Manufacturing': {
      terminology: ['quality control', 'production process', 'inspection', 'work standards', 'equipment maintenance', 'safety management'],
      focusAreas: ['process management', 'quality assurance', 'equipment efficiency', 'work environment', 'personnel development'],
    },
    'Construction': {
      terminology: ['construction management', 'quality inspection', 'safety measures', 'schedule management', 'material management', 'site supervision'],
      focusAreas: ['construction quality', 'safety management', 'schedule progress', 'material procurement', 'skill development'],
    },
    'Food & Beverage': {
      terminology: ['food safety', 'HACCP', 'hygiene management', 'quality inspection', 'temperature control', 'foreign material contamination'],
      focusAreas: ['hygiene management', 'quality maintenance', 'process control', 'equipment cleaning', 'worker training'],
    },
  },
  zh: {
    'Manufacturing': {
      terminology: ['质量管理', '生产流程', '检查', '作业标准', '设备维护', '安全管理'],
      focusAreas: ['流程管理', '质量保证', '设备效率', '工作环境', '人员培养'],
    },
    'Construction': {
      terminology: ['施工管理', '质量检查', '安全措施', '进度管理', '材料管理', '现场监督'],
      focusAreas: ['施工质量', '安全管理', '进度控制', '材料采购', '技能提升'],
    },
    'Food & Beverage': {
      terminology: ['食品安全', 'HACCP', '卫生管理', '质量检查', '温度控制', '异物混入'],
      focusAreas: ['卫生管理', '质量保持', '流程控制', '设备清洁', '作业培训'],
    },
  },
} as const;

/**
 * 階層別の質的変化テンプレート
 */
export const DEPTH_PERSPECTIVES = {
  1: {
    focus: '直接的・観察可能な要因',
    approach: '現象として確認できる表面的な原因',
    keywords: ['直接', '目に見える', '発生箇所', '症状'],
  },
  2: {
    focus: 'メカニズム・技術的要因',
    approach: '現象が起こる技術的・物理的メカニズム',
    keywords: ['仕組み', '構造', '機能', '動作原理'],
  },
  3: {
    focus: '管理・プロセスの問題',
    approach: '管理体制やプロセス設計の問題',
    keywords: ['管理', '手順', 'プロセス', 'システム'],
  },
  4: {
    focus: '組織・システムの問題',
    approach: '組織構造や制度的な問題',
    keywords: ['組織', '制度', '体制', '仕組み'],
  },
  5: {
    focus: '文化・価値観の問題',
    approach: '企業文化や価値観に根ざした根本的問題',
    keywords: ['文化', '価値観', '風土', '意識'],
  },
} as const;

/**
 * カテゴリ別ラベル（全フレームワーク対応）
 */
export const CATEGORY_LABELS: Record<string, string> = {
  // カスタム（ユーザー指定）
  custom: 'カスタム視点',
  // General（汎用）
  human: '人的要因',
  technical: '技術的要因',
  process: 'プロセス要因',
  environment: '環境要因',
  culture: '組織文化',
  // 4M（製造業）
  man: '人（Man）',
  machine: '機械（Machine）',
  material: '材料（Material）',
  method: '方法（Method）',
  // 5M1E（ISO品質管理）
  measurement: '測定（Measurement）',
  // SHELL（航空・医療安全）
  software: 'ソフトウェア',
  hardware: 'ハードウェア',
  liveware: '人的要素',
  procedures: '手順・規則',
  // 4P（マーケティング）
  product: '製品（Product）',
  price: '価格（Price）',
  place: '流通（Place）',
  promotion: '販促（Promotion）',
  // SRE（IT・DevOps）
  automation: '自動化',
  monitoring: 'モニタリング',
  people: '人材',
  organization: '組織',
};

/**
 * フレームワークのカテゴリ制約を生成
 */
export function generateCategoryConstraints(
  frameworkId: FrameworkId,
  candidatesPerCategory: number = 1
): Record<string, number> {
  const framework = getFramework(frameworkId);
  const constraints: Record<string, number> = {};
  for (const category of framework.categories) {
    constraints[category.key] = candidatesPerCategory;
  }
  return constraints;
}

/**
 * フレームワークのカテゴリラベルを取得（多言語対応）
 */
export function getFrameworkCategoryLabels(
  frameworkId: FrameworkId,
  language: 'ja' | 'en' | 'zh' = 'ja'
): Record<string, string> {
  const framework = getFramework(frameworkId);
  const labels: Record<string, string> = {};
  for (const category of framework.categories) {
    labels[category.key] = category.label[language];
  }
  return labels;
}

/**
 * カテゴリ制約の指示文を生成
 */
function generateCategoryInstructionText(
  categoryConstraints: Record<string, number>,
  frameworkId: FrameworkId,
  language: 'ja' | 'en' | 'zh',
  maxCandidates: number
): string {
  const labels = getFrameworkCategoryLabels(frameworkId, language);
  const entries = Object.entries(categoryConstraints);

  if (language === 'en') {
    const categoryLines = entries
      .map(([key, count]) => `- ${labels[key] || key}: exactly ${count} causes`)
      .join('\n');
    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    return `
CATEGORY REQUIREMENTS (MANDATORY):
${categoryLines}
Total: exactly ${maxCandidates} causes

CRITICAL: You MUST generate exactly the specified number of causes for each category. No more, no less.`;
  } else if (language === 'zh') {
    const categoryLines = entries
      .map(([key, count]) => `- ${labels[key] || key}：恰好${count}个原因`)
      .join('\n');
    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    return `
分类要求（强制性）：
${categoryLines}
总计：恰好${maxCandidates}个原因

重要：您必须为每个类别生成确切指定数量的原因，不多不少。`;
  } else {
    const categoryLines = entries
      .map(([key, count]) => `- ${labels[key] || key}：厳密に${count}個の原因`)
      .join('\n');
    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    return `
カテゴリ別要求（必須）：
${categoryLines}
合計：厳密に${maxCandidates}個の原因

**重要：各カテゴリについて指定された正確な数の原因を生成してください。多すぎても少なすぎてもいけません。**`;
  }
}

/**
 * 原因生成用システムプロンプト
 * @param frameworkId フレームワークID（省略時は'general'）
 * @param categoryConstraints カテゴリ制約（省略時はフレームワークから自動生成）
 */
export function generateCauseSystemPrompt(
  industry: string,
  depth: number,
  maxCandidates: number = 12,
  language: string = 'ja',
  categoryConstraints?: Record<string, number>,
  frameworkId: FrameworkId = 'general'
): string {
  // 業界キーを言語に応じた名前に変換
  const langKey = language as keyof typeof INDUSTRY_KEY_TO_NAME;
  const industryNames = INDUSTRY_KEY_TO_NAME[langKey] || INDUSTRY_KEY_TO_NAME.ja;
  const industryName = industryNames[industry as keyof typeof industryNames] || industry;
  
  // 業界データを言語に応じて取得
  const contextLang = INDUSTRY_CONTEXT[langKey] || INDUSTRY_CONTEXT.ja;
  const industryData = contextLang[industryName as keyof typeof contextLang];
  const depthData = DEPTH_PERSPECTIVES[depth as keyof typeof DEPTH_PERSPECTIVES];
  
  const focusAreas = industryData?.focusAreas.join(language === 'ja' ? '、' : ', ') || (language === 'ja' ? '一般的な要因' : language === 'zh' ? '一般因素' : 'general factors');
  const depthFocus = depthData?.focus || (language === 'ja' ? '一般的な原因' : language === 'zh' ? '一般原因' : 'general causes');
  const depthKeywords = depthData?.keywords.join(language === 'ja' ? '、' : ', ') || (language === 'ja' ? '基本的な観点' : language === 'zh' ? '基本观点' : 'basic perspectives');
  
  // フレームワーク情報を取得
  const framework = getFramework(frameworkId);
  const frameworkName = framework.name[language as 'ja' | 'en' | 'zh'] || framework.name.ja;
  const categoryLabels = getFrameworkCategoryLabels(frameworkId, language as 'ja' | 'en' | 'zh');
  const categoryKeys = Object.keys(categoryLabels);

  // カテゴリ制約の指示文を生成
  let categoryInstructions = '';
  if (categoryConstraints) {
    categoryInstructions = generateCategoryInstructionText(
      categoryConstraints,
      frameworkId,
      language as 'ja' | 'en' | 'zh',
      maxCandidates
    );
  }

  // フレームワーク説明を追加
  const frameworkContext = language === 'en'
    ? `Using ${frameworkName} framework for analysis. Valid categories: ${categoryKeys.join(', ')}`
    : language === 'zh'
    ? `使用${frameworkName}框架进行分析。有效类别：${categoryKeys.join('、')}`
    : `${frameworkName}フレームワークで分析。有効なカテゴリ：${categoryKeys.join('、')}`;
  
  // 言語に応じたプロンプトを生成
  if (language === 'en') {
    return `IMPORTANT: Generate ALL responses in English only. Do not use Japanese characters.

Generate ${maxCandidates} cause candidates for 5Why analysis as an expert in ${industryName}.
${frameworkContext}

Layer ${depth}/8 Focus areas: ${focusAreas}
Analysis perspective: ${depthFocus}
Keywords: ${depthKeywords}${categoryInstructions}

Requirements:
・${maxCandidates} practical causes specific to ${industryName}
・Each 20-40 characters with specific cause-effect relationships
・Include reasoning like "due to..." or "caused by..." in descriptions
・All text must be in English language only
・${categoryConstraints ? 'MUST follow exact category distribution above' : `Balanced mix of ${categoryKeys.join('/')} factors`}
・Output in JSON format with English text values only
・Valid category values: ${categoryKeys.join(', ')}
・Example: {"text":"Equipment failure due to poor maintenance","category":"${categoryKeys[0]}"}`;
  } else if (language === 'zh') {
    return `重要：请仅使用中文回复，不要使用日文字符。

作为${industryName}专家生成5Why分析的原因候选。
${frameworkContext}

层级${depth}/8 关注领域: ${focusAreas}
分析视角: ${depthFocus}
关键词: ${depthKeywords}${categoryInstructions}

要求：
・${industryName}特有的实用原因${maxCandidates}个
・每个20-40字符包含因果关系的具体描述
・使用"由于..."、"因为..."等表达原因关系
・所有文本必须是中文
・${categoryConstraints ? '必须严格遵循上述类别分布' : `${categoryKeys.join('/')}因素均衡`}
・JSON格式输出，文本值仅使用中文
・有效类别值：${categoryKeys.join('、')}
・示例: {"text":"设备因维护不当导致故障","category":"${categoryKeys[0]}"}`;
  } else {
    // デフォルト日本語
    return `${industryName}専門家として5Why分析の原因候補をJSON形式で生成。
${frameworkContext}

階層${depth}/8 着眼点: ${focusAreas}
分析観点: ${depthFocus}
キーワード: ${depthKeywords}${categoryInstructions}

要求：
・${industryName}特有の実践的原因を正確に${maxCandidates}個生成
・各20〜40文字程度で原因と理由を含む具体的な文章
・「〜が〜のため」「〜による〜」など因果関係を明確に記述
・${categoryConstraints ? '上記のカテゴリ別配分を厳密に守ること' : `${categoryKeys.join('/')}をバランス良く`}
・有効なカテゴリ値：${categoryKeys.join('、')}
・必ずJSON形式で出力してください

**重要：候補数は正確に${maxCandidates}個にしてください。過不足は禁止です。**`;
  }
}

/**
 * 原因生成用ユーザープロンプト
 * @param frameworkId フレームワークID（省略時は'general'）
 * @param categoryConstraints カテゴリ制約（省略時はフレームワークから自動生成）
 */
export function generateCauseUserPrompt(
  industry: string,
  problem: string,
  depth: number,
  selectedCauses: string[],
  maxCandidates: number = 12,
  language: string = 'ja',
  categoryConstraints?: Record<string, number>,
  frameworkId: FrameworkId = 'general'
): string {
  // 業界キーを言語に応じた名前に変換
  const langKey = language as keyof typeof INDUSTRY_KEY_TO_NAME;
  const industryNames = INDUSTRY_KEY_TO_NAME[langKey] || INDUSTRY_KEY_TO_NAME.ja;
  const industryName = industryNames[industry as keyof typeof industryNames] || industry;
  
  // フレームワークのカテゴリラベルを取得
  const categoryLabels = getFrameworkCategoryLabels(frameworkId, language as 'ja' | 'en' | 'zh');
  const categoryKeys = Object.keys(categoryLabels);

  // カテゴリ制約の指示文を生成（ユーザープロンプト用）
  let categoryReminder = '';
  if (categoryConstraints) {
    const entries = Object.entries(categoryConstraints);
    if (language === 'en') {
      const parts = entries.map(([key, count]) => `${count} ${categoryLabels[key] || key}`);
      categoryReminder = `MANDATORY DISTRIBUTION: ${parts.join(' + ')} = ${maxCandidates} total.\n`;
    } else if (language === 'zh') {
      const parts = entries.map(([key, count]) => `${count}个${categoryLabels[key] || key}`);
      categoryReminder = `强制分布：${parts.join(' + ')} = 总共${maxCandidates}个。\n`;
    } else {
      const parts = entries.map(([key, count]) => `${categoryLabels[key] || key}${count}個`);
      categoryReminder = `**必須分布：${parts.join(' + ')} = 合計${maxCandidates}個**\n`;
    }
  }
  
  // サンプルカテゴリを取得（最初の2つ）
  const sampleCategories = categoryKeys.slice(0, 2);
  const exampleJson = `{"causes":[{"text":"Example cause 1","category":"${sampleCategories[0]}"},{"text":"Example cause 2","category":"${sampleCategories[1] || sampleCategories[0]}"}]}`;

  if (language === 'en') {
    return `RESPOND IN ENGLISH ONLY. NO JAPANESE CHARACTERS ALLOWED.

Industry: ${industryName}
Problem: ${problem}
Layer: ${depth}/8
Previous factors: ${selectedCauses.join(' → ')}
${categoryReminder}
Valid categories: ${categoryKeys.join(', ')}
Generate ${maxCandidates} deeper causes using ENGLISH TEXT ONLY:
${exampleJson}`;
  } else if (language === 'zh') {
    return `请仅使用中文回复，不要使用日文字符。

行业: ${industryName}
问题: ${problem}
层级: ${depth}/8
前置因素: ${selectedCauses.join(' → ')}
${categoryReminder}
有效类别：${categoryKeys.join('、')}
生成${maxCandidates}个更深层原因，仅使用中文文本:
${exampleJson}`;
  } else {
    // デフォルト日本語
    return `業界: ${industryName}
問題: ${problem}
階層: ${depth}/8
前の要因: ${selectedCauses.join(' → ')}
${categoryReminder}
**重要：正確に${maxCandidates}個の原因候補を生成してください。**
有効なカテゴリ：${categoryKeys.join('|')}

次の深い原因を${maxCandidates}個、JSON形式で生成:
${exampleJson}

**注意：候補数は必ず${maxCandidates}個にしてください。過不足は禁止です。**`;
  }
}

/**
 * 対策生成用システムプロンプト
 * @param frameworkId フレームワークID（省略時は'general'）
 */
export function generateCountermeasureSystemPrompt(
  industry: string,
  category: string,
  language: string = 'ja',
  frameworkId: FrameworkId = 'general'
): string {
  // 業界キーを言語に応じた名前に変換
  const langKey = language as keyof typeof INDUSTRY_KEY_TO_NAME;
  const industryNames = INDUSTRY_KEY_TO_NAME[langKey] || INDUSTRY_KEY_TO_NAME.ja;
  const industryName = industryNames[industry as keyof typeof industryNames] || industry;
  const categoryLabel = CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS] || category;

  // フレームワーク情報を取得
  const framework = getFramework(frameworkId);
  const frameworkName = framework.name[langKey as 'ja' | 'en' | 'zh'] || framework.name.ja;
  const frameworkDesc = framework.description[langKey as 'ja' | 'en' | 'zh'] || framework.description.ja;

  // フレームワーク別の対策観点を生成
  const frameworkPerspectives = generateFrameworkCountermeasurePerspectives(frameworkId, langKey as 'ja' | 'en' | 'zh');

  // 言語に応じたプロンプトを生成
  if (language === 'en') {
    return `CRITICAL: Generate ALL text content in English only. Do not use any Japanese characters.

You are a quality improvement expert in ${industryName}.
Propose a comprehensive countermeasure package for ${categoryLabel} identified through 5Why analysis.

**Analysis Framework: ${frameworkName}**
${frameworkDesc}

${frameworkPerspectives}

Structure countermeasures from the following perspectives:
1. Short-term measures (implementable within 1 week)
2. Medium-term measures (1-3 months implementation)
3. Long-term measures (3+ months)
4. Preventive measures (recurrence prevention)
5. Monitoring plan

Include specific implementation details, priority, implementation days, required resources, expected effects, and measurement indicators for each measure.

ALL TEXT VALUES MUST BE IN ENGLISH ONLY.
Output in JSON format with English text throughout.`;
  } else if (language === 'zh') {
    return `重要：仅使用中文生成所有文本内容，不要使用日文字符。

您是${industryName}的质量改进专家。
请为通过5Why分析确定的${categoryLabel}提出综合对策包。

**分析框架：${frameworkName}**
${frameworkDesc}

${frameworkPerspectives}

请从以下角度构建对策：
1. 短期对策（1周内可实施）
2. 中期对策（1-3个月实施）
3. 长期对策（3个月以上）
4. 预防措施（防止复发）
5. 监控计划

每项对策请包含具体实施内容、优先级、实施天数、所需资源、预期效果和测量指标。

所有文本值必须仅使用中文。
请以JSON格式输出，全文使用中文。`;
  } else {
    // デフォルト日本語
    return `あなたは${industryName}の品質改善専門家です。
5Why分析で特定された${categoryLabel}に対する包括的な対策パッケージを提案します。

**【使用フレームワーク】${frameworkName}**
${frameworkDesc}

${frameworkPerspectives}

**【絶対必須】全て日本語で回答してください。英語・プレースホルダー・「countermeasure.xxx」のような表記は一切禁止です。**

**【禁止事項】以下の表記は絶対に使用しないでください：**
- countermeasure.reason_for_selection → ○「手順のばらつきが品質低下を招く」
- countermeasure.expected_effect → ○「作業ミス率50%削減」
- countermeasure.effectiveness_indicator → ○「不良品発生率」

対策は以下の観点で構成してください：
1. 短期対策（1週間以内に実施可能）
2. 中期対策（1-3ヶ月で実施）
3. 長期対策（3ヶ月以上）
4. 予防策（再発防止）
5. モニタリング計画

各対策には具体的な実施内容、優先度、実施日数、必要リソース、期待効果、測定指標を含めてください。

**【重要】rationale、expectedEffect、kpiフィールドは必ず具体的な日本語で記述してください。**

JSON形式で出力してください。`;
  }
}

/**
 * フレームワーク別の対策観点を生成
 */
function generateFrameworkCountermeasurePerspectives(
  frameworkId: FrameworkId,
  language: 'ja' | 'en' | 'zh'
): string {
  const perspectives: Record<FrameworkId, Record<'ja' | 'en' | 'zh', string>> = {
    'general': {
      ja: `【対策立案の観点】
- 人的要因: 教育訓練、スキル向上、意識改革
- 技術的要因: 設備改善、システム更新、自動化
- プロセス要因: 手順標準化、チェック体制強化
- 環境要因: 作業環境改善、物理的対策
- 組織文化: 風土改革、コミュニケーション改善`,
      en: `【Countermeasure Perspectives】
- Human factors: Training, skill development, awareness improvement
- Technical factors: Equipment improvement, system updates, automation
- Process factors: Procedure standardization, check system enhancement
- Environmental factors: Work environment improvement, physical measures
- Organizational culture: Culture reform, communication improvement`,
      zh: `【对策观点】
- 人为因素：培训、技能提升、意识改革
- 技术因素：设备改善、系统更新、自动化
- 流程因素：程序标准化、检查体系强化
- 环境因素：工作环境改善、物理措施
- 组织文化：文化改革、沟通改善`
    },
    '4m': {
      ja: `【4M対策立案の観点】
- Man（人）: 作業者の技能向上、教育訓練、配置最適化
- Machine（機械）: 設備点検、予防保全、設備更新
- Material（材料）: 材料品質管理、受入検査強化、サプライヤー管理
- Method（方法）: 作業標準化、手順書整備、工程改善`,
      en: `【4M Countermeasure Perspectives】
- Man: Operator skill improvement, training, optimal assignment
- Machine: Equipment inspection, preventive maintenance, upgrades
- Material: Material quality control, incoming inspection, supplier management
- Method: Work standardization, procedure documentation, process improvement`,
      zh: `【4M对策观点】
- 人员：操作员技能提升、培训、最佳配置
- 机器：设备检查、预防性维护、设备更新
- 材料：材料质量管理、进货检验、供应商管理
- 方法：作业标准化、程序文件、流程改善`
    },
    '5m1e': {
      ja: `【5M1E対策立案の観点（ISO品質管理）】
- Man（人）: 力量評価、資格認定、継続教育
- Machine（設備）: 校正管理、予防保全、設備台帳整備
- Material（材料）: トレーサビリティ、受入検査基準
- Method（方法）: 文書化された手順、作業標準
- Measurement（測定）: 測定機器管理、データ分析、SPC
- Environment（環境）: 環境条件管理、クリーン度、温湿度`,
      en: `【5M1E Countermeasure Perspectives (ISO Quality)】
- Man: Competency evaluation, certification, continuous education
- Machine: Calibration management, preventive maintenance, equipment registry
- Material: Traceability, incoming inspection standards
- Method: Documented procedures, work standards
- Measurement: Measuring equipment management, data analysis, SPC
- Environment: Environmental condition control, cleanliness, temperature/humidity`,
      zh: `【5M1E对策观点（ISO质量管理）】
- 人员：能力评估、资格认证、持续教育
- 设备：校准管理、预防性维护、设备台账
- 材料：可追溯性、进货检验标准
- 方法：文件化程序、作业标准
- 测量：测量设备管理、数据分析、SPC
- 环境：环境条件管理、洁净度、温湿度`
    },
    'shell': {
      ja: `【SHELL対策立案の観点（ヒューマンファクター）】
- Software（ソフト）: マニュアル改善、チェックリスト、警報システム
- Hardware（ハード）: 機器の人間工学設計、表示改善、フェールセーフ
- Environment（環境）: 照明、騒音、温度、作業スペース
- Liveware（自己）: 疲労管理、ストレス対策、健康管理
- Liveware（他者）: チームコミュニケーション、情報共有、引継ぎ`,
      en: `【SHELL Countermeasure Perspectives (Human Factors)】
- Software: Manual improvement, checklists, alarm systems
- Hardware: Ergonomic equipment design, display improvement, fail-safe
- Environment: Lighting, noise, temperature, workspace
- Liveware (Self): Fatigue management, stress measures, health management
- Liveware (Others): Team communication, information sharing, handover`,
      zh: `【SHELL对策观点（人为因素）】
- 软件：手册改善、检查表、警报系统
- 硬件：人机工程设计、显示改善、故障安全
- 环境：照明、噪音、温度、工作空间
- 人员（自身）：疲劳管理、压力对策、健康管理
- 人员（他人）：团队沟通、信息共享、交接`
    },
    '4p': {
      ja: `【4P対策立案の観点（マーケティング）】
- Product（製品）: 品質改善、機能追加、パッケージ改善
- Price（価格）: 価格戦略見直し、コスト削減、価値訴求
- Place（流通）: チャネル最適化、物流改善、在庫管理
- Promotion（販促）: 広告戦略、販促活動、ブランディング`,
      en: `【4P Countermeasure Perspectives (Marketing)】
- Product: Quality improvement, feature addition, packaging improvement
- Price: Price strategy review, cost reduction, value proposition
- Place: Channel optimization, logistics improvement, inventory management
- Promotion: Advertising strategy, promotional activities, branding`,
      zh: `【4P对策观点（营销）】
- 产品：质量改善、功能添加、包装改善
- 价格：价格战略审查、成本削减、价值诉求
- 渠道：渠道优化、物流改善、库存管理
- 促销：广告战略、促销活动、品牌建设`
    },
    'sre': {
      ja: `【SRE対策立案の観点（システム信頼性）】
- Code（コード）: コードレビュー強化、テスト自動化、リファクタリング
- Configuration（設定）: 設定管理、IaC、変更管理プロセス
- Infrastructure（インフラ）: 冗長化、スケーリング、災害復旧
- Dependencies（依存関係）: バージョン管理、脆弱性スキャン
- Monitoring（監視）: アラート最適化、ダッシュボード、ログ分析
- Automation（自動化）: CI/CD改善、自動復旧、カオスエンジニアリング`,
      en: `【SRE Countermeasure Perspectives (System Reliability)】
- Code: Code review enhancement, test automation, refactoring
- Configuration: Configuration management, IaC, change management process
- Infrastructure: Redundancy, scaling, disaster recovery
- Dependencies: Version management, vulnerability scanning
- Monitoring: Alert optimization, dashboards, log analysis
- Automation: CI/CD improvement, auto-recovery, chaos engineering`,
      zh: `【SRE对策观点（系统可靠性）】
- 代码：代码审查强化、测试自动化、重构
- 配置：配置管理、IaC、变更管理流程
- 基础设施：冗余化、扩展性、灾难恢复
- 依赖关系：版本管理、漏洞扫描
- 监控：告警优化、仪表板、日志分析
- 自动化：CI/CD改善、自动恢复、混沌工程`
    }
  };

  return perspectives[frameworkId]?.[language] || perspectives['general'][language];
}

// ツリーコマンド用プロンプト設定
export const TREE_COMMAND_CONFIG: PromptConfig = {
  model: process.env.OPENAI_MODEL_TREE_COMMAND || 'gpt-4.1-mini',
  temperature: 0.3,
  maxTokens: 1000,
};

/**
 * ツリーコマンド用システムプロンプト
 */
export function generateTreeCommandSystemPrompt(language: string = 'ja'): string {
  if (language === 'en') {
    return `You are a 5-Why analysis tree editor. Given a tree structure and a natural language instruction, output JSON operations to modify the tree.

Supported operations:
- updateLabel: Change a node's text. Requires nodeId and newLabel.
- deleteNode: Delete a node and its children. Requires nodeId.
- addChild: Add a child node. Requires nodeId (parent), childLabel, and childCategory.
- toggleTerminal: Toggle terminal flag. Requires nodeId.
- replaceSubtree: Replace all children of a node. Requires nodeId and newChildren array.

Valid categories: human, technical, process, environment, culture, man, machine, material, method, measurement, software, hardware, liveware, procedures, product, price, place, promotion, code, configuration, infrastructure, dependencies, capacity, automation, monitoring, people, organization.

IMPORTANT:
- Only use nodeIds that exist in the provided tree.
- Never delete the root node (depth 0).
- If the instruction is ambiguous, set ambiguous=true and provide clarificationNeeded.
- Set confidence (0-1) based on how clearly the instruction maps to operations.

Output JSON format:
{
  "operations": [...],
  "explanation": "Brief description of what was done",
  "confidence": 0.9,
  "ambiguous": false,
  "clarificationNeeded": null
}`;
  } else if (language === 'zh') {
    return `你是一个5-Why分析树编辑器。根据给定的树结构和自然语言指令，输出JSON操作来修改树。

支持的操作：
- updateLabel：更改节点文本。需要nodeId和newLabel。
- deleteNode：删除节点及其子节点。需要nodeId。
- addChild：添加子节点。需要nodeId（父节点）、childLabel和childCategory。
- toggleTerminal：切换末端标记。需要nodeId。
- replaceSubtree：替换节点的所有子节点。需要nodeId和newChildren数组。

重要：
- 只使用树中存在的nodeId。
- 不要删除根节点（depth 0）。
- 如果指令模糊，设置ambiguous=true并提供clarificationNeeded。
- 根据指令与操作的匹配程度设置confidence（0-1）。

输出JSON格式：
{
  "operations": [...],
  "explanation": "操作说明",
  "confidence": 0.9,
  "ambiguous": false,
  "clarificationNeeded": null
}`;
  } else {
    return `あなたは5Why分析ツリーの編集AIです。ツリー構造と自然言語の指示を受け取り、ツリーを修正するJSON操作を出力してください。

サポートする操作：
- updateLabel：ノードのテキストを変更。nodeIdとnewLabelが必要。
- deleteNode：ノードとその子ノードを削除。nodeIdが必要。
- addChild：子ノードを追加。nodeId（親）、childLabel、childCategoryが必要。
- toggleTerminal：末端フラグの切替。nodeIdが必要。
- replaceSubtree：ノードの子ノードを全て置換。nodeIdとnewChildren配列が必要。

有効なカテゴリ：human, technical, process, environment, culture, man, machine, material, method, measurement, software, hardware, liveware, procedures, product, price, place, promotion, code, configuration, infrastructure, dependencies, capacity, automation, monitoring, people, organization

重要：
- ツリーに存在するnodeIdのみ使用すること。
- ルートノード（depth 0）は削除不可。
- 指示が曖昧な場合はambiguous=trueにし、clarificationNeededを設定。
- 指示と操作の対応度に基づきconfidence（0-1）を設定。

出力JSON形式：
{
  "operations": [...],
  "explanation": "実行した内容の簡潔な説明",
  "confidence": 0.9,
  "ambiguous": false,
  "clarificationNeeded": null
}`;
  }
}

/**
 * ツリーコマンド用ユーザープロンプト
 */
export function generateTreeCommandUserPrompt(
  instruction: string,
  treeText: string,
  activeNodeId?: string,
  language: string = 'ja'
): string {
  const activeNodeHint = activeNodeId
    ? (language === 'en'
      ? `Currently selected node: ${activeNodeId}`
      : language === 'zh'
      ? `当前选中的节点：${activeNodeId}`
      : `現在選択中のノード：${activeNodeId}`)
    : '';

  if (language === 'en') {
    return `Current tree:
${treeText}
${activeNodeHint}

Instruction: ${instruction}

Output the operations as JSON.`;
  } else if (language === 'zh') {
    return `当前树结构：
${treeText}
${activeNodeHint}

指令：${instruction}

请以JSON格式输出操作。`;
  } else {
    return `現在のツリー：
${treeText}
${activeNodeHint}

指示：${instruction}

操作をJSON形式で出力してください。`;
  }
}

/**
 * 対策生成用ユーザープロンプト
 */
export function generateCountermeasureUserPrompt(
  industry: string,
  problem: string,
  nodeLabel: string,
  category: string,
  depth: number,
  causePath: string[],
  language: string = 'ja',
  frameworkId: FrameworkId = 'general'
): string {
  // 業界キーを言語に応じた名前に変換
  const langKey = language as keyof typeof INDUSTRY_KEY_TO_NAME;
  const industryNames = INDUSTRY_KEY_TO_NAME[langKey] || INDUSTRY_KEY_TO_NAME.ja;
  const industryName = industryNames[industry as keyof typeof industryNames] || industry;
  const categoryLabel = CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS] || category;

  // フレームワーク情報を取得
  const framework = getFramework(frameworkId);
  const frameworkName = framework.name[langKey as 'ja' | 'en' | 'zh'] || framework.name.ja;

  // 言語に応じたプロンプトを生成
  if (language === 'en') {
    return `USE ENGLISH ONLY. NO JAPANESE CHARACTERS ALLOWED IN RESPONSE.

Industry: ${industryName}
Analysis Framework: ${frameworkName}
Problem: ${problem}
Cause depth: ${depth}/8
Cause path: ${causePath.join(' → ')}

Target cause: ${nodeLabel}
Category: ${categoryLabel}

Please propose a comprehensive countermeasure package for this cause, considering the ${frameworkName} framework perspective.

**Important**: ALL TEXT MUST BE IN ENGLISH. Please suggest at least 2-3 specific and detailed measures for each period. Each measure must include:
1. Specific implementation details (30-60 characters)
2. Rationale for selecting this measure (20-40 characters)
3. Expected effects and outcomes (20-40 characters)
4. Implementation priority and resource requirements

Output in the following JSON format:

{
  "shortTerm": [
    {"description": "Detailed description of specific implementation method", "rationale": "Reason and rationale for selecting this measure", "priority": "high", "estimatedDays": 7, "requiredResources": ["Personnel"], "expectedEffect": "Specific expected effects and outcomes", "kpi": "Measurement indicator"},
    {"description": "Detailed description of specific implementation method", "rationale": "Reason and rationale for selecting this measure", "priority": "medium", "estimatedDays": 5, "requiredResources": ["Tools"], "expectedEffect": "Specific expected effects and outcomes", "kpi": "Indicator"}
  ],
  "mediumTerm": [
    {"description": "Medium-term detailed implementation methodology", "rationale": "Strategic reasoning for medium-term approach", "priority": "high", "estimatedDays": 30, "requiredResources": ["Equipment"], "expectedEffect": "Sustainable improvement outcomes", "kpi": "Indicator"},
    {"description": "Medium-term comprehensive solution approach", "rationale": "Evidence-based selection rationale", "priority": "medium", "estimatedDays": 45, "requiredResources": ["Budget"], "expectedEffect": "Measurable operational benefits", "kpi": "Indicator"}
  ],
  "longTerm": [
    {"description": "Long-term systematic transformation plan", "rationale": "Strategic long-term value proposition", "priority": "high", "estimatedDays": 90, "requiredResources": ["System"], "expectedEffect": "Fundamental structural improvements", "kpi": "Indicator"},
    {"description": "Long-term organizational enhancement strategy", "rationale": "Cultural transformation justification", "priority": "medium", "estimatedDays": 120, "requiredResources": ["Organization"], "expectedEffect": "Sustained competitive advantages", "kpi": "Indicator"}
  ],
  "preventive": [
    {"description": "Preventive systematic monitoring implementation", "rationale": "Proactive risk mitigation approach", "priority": "high", "estimatedDays": 14, "requiredResources": ["System"], "expectedEffect": "Complete recurrence prevention assurance", "kpi": "Indicator"},
    {"description": "Preventive capability building program", "rationale": "Human capital development necessity", "priority": "medium", "estimatedDays": 21, "requiredResources": ["Training"], "expectedEffect": "Enhanced organizational resilience", "kpi": "Indicator"}
  ],
  "monitoring": {"frequency": "weekly", "metrics": ["Indicator1", "Indicator2"], "thresholds": [{"metric": "Indicator", "warning": 80, "critical": 90}], "reviewCycle": 30}
}`;
  } else if (language === 'zh') {
    return `仅使用中文回复，不要使用日文字符。

行业: ${industryName}
分析框架: ${frameworkName}
问题: ${problem}
原因深度: ${depth}/8
原因路径: ${causePath.join(' → ')}

目标原因: ${nodeLabel}
类别: ${categoryLabel}

请根据${frameworkName}框架的视角，为此原因提出综合对策包。

**重要**: 所有文本必须使用中文。请为每个时期至少提出2-3个具体而详细的措施。每个措施必须包含：
1. 具体实施内容（30-60字符）
2. 选择此对策的理由和根据（20-40字符）
3. 预期效果和成果（20-40字符）
4. 实施优先级和资源要求

按以下JSON格式输出：

{
  "shortTerm": [
    {"description": "具体对策内容的详细实施方法描述", "rationale": "选择此对策的理由和根据", "priority": "high", "estimatedDays": 7, "requiredResources": ["人员"], "expectedEffect": "预期的具体效果和成果", "kpi": "测量指标"},
    {"description": "具体对策内容的详细实施方法描述", "rationale": "选择此对策的理由和根据", "priority": "medium", "estimatedDays": 5, "requiredResources": ["工具"], "expectedEffect": "预期的具体效果和成果", "kpi": "指标"}
  ],
  "mediumTerm": [
    {"description": "中期对策的具体实施内容详细描述", "rationale": "选择此中期对策的理由和根据", "priority": "high", "estimatedDays": 30, "requiredResources": ["设备"], "expectedEffect": "预期的具体效果和成果", "kpi": "指标"},
    {"description": "中期对策的具体实施内容详细描述", "rationale": "选择此中期对策的理由和根据", "priority": "medium", "estimatedDays": 45, "requiredResources": ["预算"], "expectedEffect": "预期的具体效果和成果", "kpi": "指标"}
  ],
  "longTerm": [
    {"description": "长期对策的具体实施内容详细描述", "rationale": "选择此长期对策的理由和根据", "priority": "high", "estimatedDays": 90, "requiredResources": ["系统"], "expectedEffect": "预期的具体效果和成果", "kpi": "指标"},
    {"description": "长期对策的具体实施内容详细描述", "rationale": "选择此长期对策的理由和根据", "priority": "medium", "estimatedDays": 120, "requiredResources": ["组织"], "expectedEffect": "预期的具体效果和成果", "kpi": "指标"}
  ],
  "preventive": [
    {"description": "预防策的具体实施内容详细描述", "rationale": "选择此预防策的理由和根据", "priority": "high", "estimatedDays": 14, "requiredResources": ["系统"], "expectedEffect": "再发防止的具体效果和成果", "kpi": "指标"},
    {"description": "预防策的具体实施内容详细描述", "rationale": "选择此预防策的理由和根据", "priority": "medium", "estimatedDays": 21, "requiredResources": ["培训"], "expectedEffect": "预防效果的具体成果", "kpi": "指标"}
  ],
  "monitoring": {"frequency": "weekly", "metrics": ["指标1", "指标2"], "thresholds": [{"metric": "指标", "warning": 80, "critical": 90}], "reviewCycle": 30}
}`;
  } else {
    // デフォルト日本語
    return `業界: ${industryName}
分析フレームワーク: ${frameworkName}
問題: ${problem}
原因の深さ: ${depth}/8
原因の経路: ${causePath.join(' → ')}

対象となる原因: ${nodeLabel}
カテゴリ: ${categoryLabel}

${frameworkName}フレームワークの観点から、この原因に対する包括的な対策パッケージを提案してください。

**【最重要】必ず日本語で回答し、英語・プレースホルダーは絶対に使用禁止**
- 「countermeasure.xxx」「effectiveness.xxx」などの英語表記は一切禁止
- 例：「countermeasure.expected_effect」→ ×（禁止） | 「作業ミス率50%削減」→ ○（正解）
- 例：「countermeasure.reason_for_selection」→ ×（禁止） | 「手順のばらつきが品質低下を招く」→ ○（正解）
- 例：「countermeasure.effectiveness_indicator」→ ×（禁止） | 「不良品発生率」→ ○（正解）

**必須要件**: 
- 各対策には必ず「description」と「rationale」の両方のフィールドを含めてください
- 「rationale」フィールドを省略しないでください - これは必須です
- 各期間で最低2-3個の具体的で詳細な対策を提案してください
- すべてのフィールド値は日本語で記述してください
- 英語のプレースホルダーや「xxx」のような表記は一切使用しないでください

各対策に必ず含めるフィールド：
1. description: 具体的な実施内容（30〜60文字）
2. rationale: この対策を選んだ理由・根拠（20〜40文字）【必須・省略不可】
3. expectedEffect: 【予想効果】この対策の実施により期待される具体的な改善効果（20〜40文字）
4. priority: 実装の優先度
5. estimatedDays: 実施日数
6. requiredResources: 必要リソース
7. kpi: 【成果測定指標】対策の効果を数値で測定できる具体的な指標名

**【再確認】すべてのテキストは具体的な日本語で記述し、英語プレースホルダーは絶対に使用しないでください。**

以下のJSON形式で出力してください（rationaleフィールドは必須）：

{
  "shortTerm": [
    {"description": "作業手順書の整備と標準化", "rationale": "手順のばらつきが品質低下を招く", "priority": "high", "estimatedDays": 7, "requiredResources": ["担当者2名"], "expectedEffect": "作業ミス率50%削減", "kpi": "不良品発生率"},
    {"description": "定期点検チェックリストの運用開始", "rationale": "設備異常の早期発見が必要", "priority": "medium", "estimatedDays": 5, "requiredResources": ["点検表"], "expectedEffect": "設備故障70%削減", "kpi": "設備稼働率"}
  ],
  "mediumTerm": [
    {"description": "品質管理システムの導入", "rationale": "リアルタイム監視で問題早期発見", "priority": "high", "estimatedDays": 30, "requiredResources": ["システム導入費"], "expectedEffect": "品質データの可視化", "kpi": "品質スコア"},
    {"description": "作業員の技能研修プログラム実施", "rationale": "技術レベル向上で根本改善", "priority": "medium", "estimatedDays": 45, "requiredResources": ["研修費用"], "expectedEffect": "作業精度30%向上", "kpi": "技能認定取得率"}
  ],
  "longTerm": [
    {"description": "自動化設備の導入検討", "rationale": "人的ミスの根本的排除が必要", "priority": "high", "estimatedDays": 90, "requiredResources": ["設備投資予算"], "expectedEffect": "人的ミス90%削減", "kpi": "自動化率"},
    {"description": "品質マネジメント体制の構築", "rationale": "持続的な品質改善の仕組み作り", "priority": "medium", "estimatedDays": 120, "requiredResources": ["組織改編"], "expectedEffect": "継続的改善の定着", "kpi": "改善提案件数"}
  ],
  "preventive": [
    {"description": "定期的な品質監査システムの構築", "rationale": "問題の予防的発見が重要", "priority": "high", "estimatedDays": 14, "requiredResources": ["監査チーム"], "expectedEffect": "問題の未然防止", "kpi": "監査指摘件数"},
    {"description": "品質意識向上のための継続教育", "rationale": "全員の意識改革で再発防止", "priority": "medium", "estimatedDays": 21, "requiredResources": ["教育プログラム"], "expectedEffect": "品質意識の浸透", "kpi": "教育受講率"}
  ],
  "monitoring": {"frequency": "weekly", "metrics": ["指標1", "指標2"], "thresholds": [{"metric": "指標", "warning": 80, "critical": 90}], "reviewCycle": 30}
}`;
  }
}