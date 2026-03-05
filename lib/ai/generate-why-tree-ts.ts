/**
 * なぜなぜ分析ツリー生成（TypeScript版）
 * マルチフレームワーク対応（4M, 5M1E, SHELL, 4P, SRE, General）
 * マルチ分析モード対応（why5: なぜなぜ分析、fta: FTA）
 */

import OpenAI from 'openai';
import { logger } from '@/lib/logger';
import { getFramework, type FrameworkId, type AnalysisMode, type FTAGateType, type FTANodeType } from '@/lib/frameworks';

type FactorType = string;

interface CountermeasureItem {
  description: string;
  rationale: string;
  priority: 'high' | 'medium' | 'low';
  estimatedDays: number;
  requiredResources: string[];
  expectedEffect: string;
  kpi: string;
}

interface CountermeasurePackage {
  shortTerm: CountermeasureItem[];
  mediumTerm: CountermeasureItem[];
  longTerm: CountermeasureItem[];
  preventive: CountermeasureItem[];
}

interface WhyNode {
  id: string;
  parent_id: string | null;
  level: number;
  factor_type: FactorType;
  why_question: string | null;
  hypothesis: string;
  confidence: number;
  countermeasures: CountermeasurePackage | null;
  gate_type?: FTAGateType;
  node_type?: FTANodeType;
  probability?: number;
}

interface GenerateResult {
  nodes: WhyNode[];
  _meta: {
    prompt_tokens: number | null;
    completion_tokens: number | null;
    total_tokens: number | null;
    model: string;
  };
  error?: string;
  error_type?: string;
}

/**
 * なぜなぜ分析ツリーを生成
 */
export async function generateWhyTreeTS(
  industry: string,
  problem: string,
  frameworkId: FrameworkId = 'general',
  analysisMode: AnalysisMode = 'why5',
  customAnalysisFocus?: string
): Promise<GenerateResult> {
  const startTime = Date.now();

  if (!process.env.OPENAI_API_KEY) {
    return {
      nodes: [],
      _meta: { prompt_tokens: null, completion_tokens: null, total_tokens: null, model: 'none' },
      error: 'OPENAI_API_KEY is not configured',
      error_type: 'config_error'
    };
  }

  const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const framework = getFramework(frameworkId);
  const categoryKeys = framework.categories.map(c => c.key);
  const categoryDescriptions = framework.categories.map(c =>
    `- ${c.key}: ${c.label.ja}（${c.description.ja}）`
  ).join('\n');

  const isCustomMode = !!customAnalysisFocus && customAnalysisFocus.trim().length > 0;

  logger.info('Analysis started', 'WhyTreeTS', {
    frameworkId,
    frameworkName: framework.name.ja,
    categoryCount: framework.categories.length,
    analysisMode,
    isCustomMode,
    industry,
    problemLength: problem.length,
  });

  let systemPrompt: string;
  let userPrompt: string;

  if (analysisMode === 'fta') {
    systemPrompt = `あなたは${industry}のFTA（Fault Tree Analysis / 故障の木解析）エキスパートです。

【FTAの本質】
頂上事象から「なぜその事象が発生するか」を論理的に分解し、
各分岐を**自然な終端（基本事象）に到達するまで**展開します。
重要: 全ての分岐を同じ深さにする必要はありません。

【要因カテゴリ（${framework.name.ja}）】
${categoryDescriptions}

【ノードタイプ】
- top_event: 頂上事象（レベル0、1つのみ）
- intermediate: 中間事象（さらに分解可能）
- basic_event: 基本事象（これ以上分解不要な根本原因）
- undeveloped: 未展開事象（情報不足で展開できない）

【ゲートタイプ】
- AND: 全ての子事象が発生した場合に親事象が発生
- OR: いずれかの子事象が発生した場合に親事象が発生

【自然な終端条件】
以下の場合、そのノードは基本事象(basic_event)として終端とする:
1. 具体的で直接対策可能な原因に到達した
2. これ以上「なぜ」を問うても意味のある回答が得られない
3. 人の行動・判断・スキルなど、それ自体が原因の最小単位
4. 外部要因・環境条件など、コントロール困難な要素

【構造の指針】
- 頂上事象（レベル0）: 1つ、gate_type必須
- 中間事象: gate_type必須、子は0-3個
- 基本事象: gate_type: null、node_type: "basic_event"、子なし
- 最大深度: 8
- 合計ノード数: 50-80個

【JSON形式】
{"nodes":[
  {"id":"top","parent_id":null,"level":0,"factor_type":null,"why_question":null,"hypothesis":"頂上事象","confidence":1.0,"countermeasures":null,"gate_type":"OR","node_type":"top_event","probability":null},
  {"id":"L1_1","parent_id":"top","level":1,"factor_type":"${categoryKeys[0] || 'human'}","why_question":"なぜ発生するか？","hypothesis":"原因A","confidence":0.9,"countermeasures":null,"gate_type":"AND","node_type":"intermediate","probability":0.3},
  {"id":"L2_1","parent_id":"L1_1","level":2,"factor_type":"${categoryKeys[0] || 'human'}","why_question":"なぜAが発生するか？","hypothesis":"具体的な根本原因","confidence":0.85,"countermeasures":null,"gate_type":null,"node_type":"basic_event","probability":0.5}
]}`;

    userPrompt = `業界: ${industry}
問題（頂上事象）: ${problem}
フレームワーク: ${framework.name.ja}

【FTA分析の実行指示】
頂上事象「${problem}」について、FTAツリーを構築してください。

【重要】
1. FTAツリーは非対称が自然
2. 各分岐は「自然な終端」に到達したら止める
3. ノード数は50-80個を目安
4. factor_type: ${categoryKeys.join('、')}から選択

JSONのみを出力してください。`;

  } else if (isCustomMode) {
    systemPrompt = `あなたは${industry}の問題解決エキスパートです。ユーザー指定の視点でなぜなぜ分析を実施します。

【ユーザー指定の分析視点】
${customAnalysisFocus}

【必須の構造】
1. レベル0: 問題ノード（1つのみ）
2. レベル1: 指定視点に基づく最初の「なぜ」（2-5個）
3. レベル2以降: 各視点の深掘り（一本道で接続）

【深さの指針】
- 最低5レベル、最大8レベルまで掘り下げ可能
- 根本原因に到達したら自然に終端してよい（全ブランチが同じ深さである必要はない）
- 単純な原因: レベル5で終端OK
- 複雑な原因: レベル6〜8まで深掘りする

【重要な制約】
- 各視点の分析は絶対に分岐しない（一本道）
- factor_type は "custom" を使用

【JSON形式の例】
{"nodes":[
  {"id":"problem","parent_id":null,"level":0,"factor_type":null,"why_question":null,"hypothesis":"問題文","confidence":1.0,"countermeasures":null},
  {"id":"custom_1_1","parent_id":"problem","level":1,"factor_type":"custom","why_question":"なぜ〜か？","hypothesis":"〜のため","confidence":0.9,"countermeasures":null}
]}`;

    userPrompt = `業界: ${industry}
問題: ${problem}
分析モード: カスタム分析

【ユーザー指定の分析視点】
${customAnalysisFocus}

視点から2-5個の分析ブランチを作成し、各ブランチを深掘りしてください。

【制約】
- 各ブランチは一本道（分岐しない）
- 各ブランチは最低レベル5、根本原因に未到達ならレベル8まで深掘り
- 根本原因に到達したら自然に終端してよい
- factor_type は全て "custom" を使用
- 全ノードのcountermeasuresはnull

JSONのみを出力してください。`;

  } else {
    systemPrompt = `あなたは${industry}の品質管理エキスパートです。「カテゴリ別深掘り」のなぜなぜ分析を実施します。

【使用する分析フレームワーク】
${framework.name.ja}: ${framework.description.ja}

【カテゴリ別深掘り分析とは】
各カテゴリ（${categoryKeys.join('、')}）について、分岐せずに一本道で「なぜ」を繰り返す手法です。
根本原因の深さはカテゴリにより異なります。

【factor_type の意味（${framework.name.ja}フレームワーク）】
${categoryDescriptions}

【必須の構造】
1. レベル0: 問題ノード（1つのみ）
2. レベル1: 各カテゴリの最初の「なぜ」（${categoryKeys.length}個、各カテゴリ1つずつ）
3. レベル2以降: 各カテゴリの深掘り（一本道で接続）

【深さの指針】
- 最低5レベル、最大8レベルまで掘り下げ可能
- 根本原因に到達したら自然に終端してよい（全カテゴリが同じ深さである必要はない）
- 単純な原因チェーン: レベル5で終端OK
- 複雑な原因チェーン: レベル6〜8まで深掘りする

【各レベルの思考の深さ】
- レベル1: 直接的な原因（表層的な「なぜ」）
- レベル2: 方法・プロセスの問題
- レベル3: 管理・システムの問題
- レベル4: 組織・文化の問題
- レベル5: 根本的・構造的な問題
- レベル6: 業界慣行・外部環境の影響
- レベル7: 経営判断・リソース配分の問題
- レベル8: 本質的・根源的な原因

【JSON形式の例】
{"nodes":[
  {"id":"problem","parent_id":null,"level":0,"factor_type":null,"why_question":null,"hypothesis":"問題文","confidence":1.0,"countermeasures":null},
  {"id":"${categoryKeys[0]}_1","parent_id":"problem","level":1,"factor_type":"${categoryKeys[0]}","why_question":"なぜ〜か？","hypothesis":"〜のため","confidence":0.9,"countermeasures":null}
]}`;

    userPrompt = `業界: ${industry}
問題: ${problem}
フレームワーク: ${framework.name.ja}
カテゴリ: ${categoryKeys.join('、')}

各カテゴリについて一本道で分析してください。

【制約】
- 絶対に分岐しない（各カテゴリは一本道）
- 各カテゴリ最低レベル5まで到達すること
- 根本原因に未到達の場合はレベル6〜8まで深掘りすること
- 根本原因に到達したら自然に終端してよい（全カテゴリ同じ深さにしない）
- why_questionは「なぜ〜か？」の形式
- hypothesisは「〜のため」の形式
- 全ノードのcountermeasuresはnull
- 合計ノード数の目安: 40〜80個

JSONのみを出力してください。`;
  }

  try {
    logger.info('OpenAI API call started', 'WhyTreeTS', {
      industry,
      problemLength: problem.length,
      analysisMode,
      frameworkId,
    });

    const response = await openai.chat.completions.create({
      model: 'gpt-4.1-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      max_tokens: 32000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const elapsedMs = Date.now() - startTime;
    logger.info('OpenAI API call completed', 'WhyTreeTS', {
      elapsedMs,
      promptTokens: response.usage?.prompt_tokens,
      completionTokens: response.usage?.completion_tokens,
    });

    const parsed = JSON.parse(content);

    if (!parsed.nodes || !Array.isArray(parsed.nodes)) {
      throw new Error('Invalid response format: nodes array not found');
    }

    return {
      nodes: parsed.nodes,
      _meta: {
        prompt_tokens: response.usage?.prompt_tokens || null,
        completion_tokens: response.usage?.completion_tokens || null,
        total_tokens: response.usage?.total_tokens || null,
        model: 'gpt-4.1-mini'
      }
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('OpenAI API call failed', 'WhyTreeTS', { error: errorMessage });

    return {
      nodes: [],
      _meta: { prompt_tokens: null, completion_tokens: null, total_tokens: null, model: 'gpt-4.1-mini' },
      error: errorMessage,
      error_type: error instanceof OpenAI.APIError ? 'api_error' : 'unknown_error'
    };
  }
}

/**
 * ノードをフロントエンド形式のツリー構造に変換
 */
export function convertNodesToWhyTree(
  nodes: WhyNode[],
  frameworkId: FrameworkId = 'general',
  analysisMode: AnalysisMode = 'why5'
): any {
  if (!nodes || nodes.length === 0) {
    return null;
  }

  const framework = getFramework(frameworkId);
  const factorTypeLabels: Record<string, string> = {};
  framework.categories.forEach(cat => {
    factorTypeLabels[cat.key] = cat.label.ja;
  });

  const defaultCategory = framework.categories[0]?.key || 'unknown';
  const defaultLabel = framework.categories[0]?.label.ja || '未分類';

  const nodeMap = new Map<string, WhyNode>();
  nodes.forEach(node => nodeMap.set(node.id, node));

  const rootNode = nodes.find(n => n.level === 0 || n.parent_id === null);
  if (!rootNode) {
    return null;
  }

  function buildTree(node: WhyNode): any {
    const children = nodes
      .filter(n => n.parent_id === node.id)
      .map(child => buildTree(child));

    const factorType = node.factor_type || defaultCategory;
    const factorTypeLabel = factorTypeLabels[factorType] || defaultLabel;

    const result: any = {
      level: node.level,
      question: node.why_question || node.hypothesis,
      answer: node.hypothesis,
      confidence: node.confidence,
      factorType: factorType,
      factorTypeLabel: factorTypeLabel,
      children: children,
      countermeasures: undefined
    };

    if (analysisMode === 'fta') {
      result.gateType = node.gate_type || null;
      result.nodeType = node.node_type || null;
      result.probability = node.probability ?? null;
    }

    return result;
  }

  return buildTree(rootNode);
}
