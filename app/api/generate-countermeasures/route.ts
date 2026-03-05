/**
 * 対策パッケージ生成API
 * OpenAIを使用して包括的な対策を生成
 */

import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { CauseCategory, CountermeasurePackage } from '@/types';
import { FrameworkId } from '@/lib/frameworks';
import {
  COUNTERMEASURE_CONFIG,
  generateCountermeasureSystemPrompt,
  generateCountermeasureUserPrompt
} from '@/lib/prompts';
import { validateNoPromptInjection, sanitizeText } from '@/lib/validation-schemas';
import { logger } from '@/lib/logger';

// OpenAI クライアントの初期化
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

/**
 * 英語プレースホルダーを日本語に変換する後処理関数
 */
function cleanPlaceholders(data: any): any {
  if (typeof data === 'string') {
    const placeholderMap: Record<string, string> = {
      'countermeasure.expected_effect': '期待される効果',
      'countermeasure.effectiveness_indicator': '効果測定指標',
      'countermeasure.reason_for_selection': '選定理由',
      'countermeasure.rationale': '根拠・理由',
      'countermeasure.description': '実施内容',
      'countermeasure.kpi': '成果指標',
      'effectiveness.indicator': '効果指標',
      'effectiveness.measurement': '効果測定',
      'measure.effectiveness': '対策効果',
      'placeholder': 'プレースホルダー',
      'expected_effect': '期待される効果',
      'effectiveness_indicator': '効果指標',
      'reason_for_selection': '選定理由'
    };

    let cleanedText = data;
    for (const [placeholder, replacement] of Object.entries(placeholderMap)) {
      const regex = new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      cleanedText = cleanedText.replace(regex, replacement);
    }

    cleanedText = cleanedText.replace(/\b[a-zA-Z_]+\.[a-zA-Z_]+\b/g, () => '具体的な内容');

    return cleanedText;
  } else if (Array.isArray(data)) {
    return data.map(item => cleanPlaceholders(item));
  } else if (data && typeof data === 'object') {
    const cleaned: any = {};
    for (const [key, value] of Object.entries(data)) {
      cleaned[key] = cleanPlaceholders(value);
    }
    return cleaned;
  }

  return data;
}

export async function POST(request: NextRequest) {
  try {
    if (!openai) {
      return NextResponse.json(
        { error: 'OpenAI API key is not configured. Set OPENAI_API_KEY in .env' },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { industry, problem, node, causePath } = body;
    const language = body.language || 'ja';
    const frameworkId: FrameworkId = body.frameworkId || 'general';

    // 入力検証
    if (!industry || !problem || !node || !causePath) {
      return NextResponse.json(
        { error: '必須パラメータが不足しています' },
        { status: 400 }
      );
    }

    // XSS対策とプロンプトインジェクション対策
    const safeProblem = sanitizeText(problem);
    const safeNodeLabel = sanitizeText(node.data.label);

    if (!validateNoPromptInjection(problem) || !validateNoPromptInjection(node.data.label)) {
      return NextResponse.json(
        { error: '不正な入力が検出されました' },
        { status: 400 }
      );
    }

    const category = node.data.category || 'process';

    // リトライ付き対策生成
    const generateWithRetry = async (retryCount = 0): Promise<any> => {
      const MAX_RETRY = 1;
      const model = COUNTERMEASURE_CONFIG.model;

      const completion = await openai.chat.completions.create({
        model,
        messages: [
          {
            role: 'system',
            content: generateCountermeasureSystemPrompt(industry, category, language, frameworkId),
          },
          {
            role: 'user',
            content: generateCountermeasureUserPrompt(
              industry,
              safeProblem,
              safeNodeLabel,
              category,
              node.data.depth,
              causePath,
              language,
              frameworkId
            ),
          },
        ],
        max_tokens: COUNTERMEASURE_CONFIG.maxTokens,
        temperature: COUNTERMEASURE_CONFIG.temperature,
        response_format: { type: 'json_object' },
      });

      const responseText = completion.choices[0]?.message?.content;

      if (!responseText) {
        if (retryCount < MAX_RETRY) {
          return await generateWithRetry(retryCount + 1);
        }
        throw new Error('AIからの応答が空です');
      }

      let countermeasureData;
      try {
        countermeasureData = JSON.parse(responseText);
      } catch {
        // JSONの抽出を試行
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            countermeasureData = JSON.parse(jsonMatch[0]);
          } catch {
            if (retryCount < MAX_RETRY) {
              return await generateWithRetry(retryCount + 1);
            }
            throw new Error('AI応答の解析に失敗しました');
          }
        } else {
          if (retryCount < MAX_RETRY) {
            return await generateWithRetry(retryCount + 1);
          }
          throw new Error('AI応答にJSONが含まれていません');
        }
      }

      if (!countermeasureData || typeof countermeasureData !== 'object') {
        throw new Error('対策データの構造が無効です');
      }

      const extractArray = (field: string, data = countermeasureData) => {
        const value = data[field];
        return Array.isArray(value) ? value : [];
      };

      const shortTerm = extractArray('shortTerm');
      const mediumTerm = extractArray('mediumTerm');
      const longTerm = extractArray('longTerm');
      const preventive = extractArray('preventive');

      // 空配列チェック
      const emptyFields = ['shortTerm', 'mediumTerm', 'longTerm', 'preventive']
        .filter(field => extractArray(field).length === 0);

      if (emptyFields.length > 0 && retryCount < MAX_RETRY) {
        return await generateWithRetry(retryCount + 1);
      }

      // プレースホルダー除去
      const cleanedData = cleanPlaceholders(countermeasureData);

      return {
        countermeasureData: cleanedData,
        shortTerm: extractArray('shortTerm', cleanedData),
        mediumTerm: extractArray('mediumTerm', cleanedData),
        longTerm: extractArray('longTerm', cleanedData),
        preventive: extractArray('preventive', cleanedData)
      };
    };

    const { countermeasureData, shortTerm, mediumTerm, longTerm, preventive } = await generateWithRetry();

    // CountermeasurePackageとして整形
    const countermeasurePackage: CountermeasurePackage = {
      id: `cm-${Date.now()}`,
      nodeId: node.id,
      category: category as CauseCategory,
      shortTerm,
      mediumTerm,
      longTerm,
      preventive,
      monitoring: countermeasureData.monitoring || {
        frequency: 'weekly',
        metrics: [],
        thresholds: [],
        reviewCycle: 30,
      },
    };

    // 各対策にIDを付与
    ['shortTerm', 'mediumTerm', 'longTerm', 'preventive'].forEach(termKey => {
      const term = termKey as keyof typeof countermeasurePackage;
      if (Array.isArray(countermeasurePackage[term])) {
        (countermeasurePackage[term] as any[]).forEach((measure, index) => {
          measure.id = `${termKey}-${index}-${Date.now()}`;
        });
      }
    });

    return NextResponse.json({ countermeasurePackage });
  } catch (error) {
    logger.error('Countermeasure generation failed', 'CountermeasuresAPI', { error });
    const message = error instanceof Error ? error.message : '対策の生成に失敗しました';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// OPTIONS メソッドのサポート（CORS対応）
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
