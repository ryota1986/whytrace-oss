/**
 * 原因候補生成API
 * OpenAIを使用して5 Whysの原因候補を生成
 */

import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { AnalysisContextSchema, formatZodError } from '@/lib/validation-schemas';
import { checkPrivacy, generateSafeAnalysisText } from '@/lib/privacy';
import { logger } from '@/lib/logger';
import {
  CAUSE_GENERATION_CONFIG,
  generateCauseSystemPrompt,
  generateCauseUserPrompt
} from '@/lib/prompts';

// OpenAI クライアント初期化
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

export async function POST(request: NextRequest) {
  try {
    // OpenAIクライアントのチェック
    if (!openai) {
      return NextResponse.json(
        { error: 'OpenAI API key is not configured. Set OPENAI_API_KEY in .env' },
        { status: 500 }
      );
    }

    const body = await request.json();

    // Zodによる入力検証
    const validationResult = AnalysisContextSchema.safeParse(body);
    if (!validationResult.success) {
      const errorMessage = formatZodError(validationResult.error);
      return NextResponse.json(
        { error: `入力検証エラー: ${errorMessage}` },
        { status: 400 }
      );
    }

    const validatedData = validationResult.data;

    // プライバシー保護の適用
    const privacyProtectionEnabled = body.privacyProtectionEnabled ?? true;
    let safeContext = { ...validatedData };

    if (privacyProtectionEnabled) {
      safeContext.problem = generateSafeAnalysisText(validatedData.problem);
      safeContext.selectedCauses = validatedData.selectedCauses.map(
        (cause: string) => generateSafeAnalysisText(cause)
      );
    }

    const maxCandidates = body.maxCandidates || 8;
    const language = body.language || 'ja';
    const frameworkId = body.frameworkId || safeContext.frameworkId || 'general';

    const analysisContext = {
      industry: safeContext.industry || 'other',
      problem: safeContext.problem || '',
      depth: safeContext.depth || 1,
      selectedCauses: safeContext.selectedCauses || [],
      maxCandidates,
      language,
      frameworkId,
    };

    logger.info('Generating causes', 'GenerateCausesAPI', {
      industry: analysisContext.industry,
      depth: analysisContext.depth,
      maxCandidates,
      language,
      frameworkId,
    });

    // OpenAI API呼び出し
    const model = CAUSE_GENERATION_CONFIG.model;
    const completion = await openai.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: generateCauseSystemPrompt(
            analysisContext.industry,
            analysisContext.depth,
            language,
            frameworkId
          ),
        },
        {
          role: 'user',
          content: generateCauseUserPrompt(
            analysisContext.industry,
            analysisContext.problem,
            analysisContext.depth,
            analysisContext.selectedCauses,
            maxCandidates,
            language,
            frameworkId
          ),
        },
      ],
      temperature: CAUSE_GENERATION_CONFIG.temperature,
      max_tokens: CAUSE_GENERATION_CONFIG.maxTokens,
      response_format: { type: 'json_object' },
    });

    const responseText = completion.choices[0]?.message?.content;
    if (!responseText) {
      throw new Error('AIからの応答が空です');
    }

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error('AI応答の解析に失敗しました');
    }

    // レスポンスの正規化
    const causes = Array.isArray(data.causes) ? data.causes : [];
    if (causes.length === 0) {
      throw new Error('有効な原因候補を生成できませんでした。再度お試しください。');
    }

    const normalizedCauses = causes.map((cause: any, index: number) => ({
      ...cause,
      id: cause.id || `cause-${Date.now()}-${index}`,
    }));

    return NextResponse.json({
      causes: normalizedCauses,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Cause generation failed', 'GenerateCausesAPI', { error });
    const message = error instanceof Error ? error.message : '原因候補の生成に失敗しました';
    const status = (error as any)?.status || 500;
    return NextResponse.json({ error: message }, { status });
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
