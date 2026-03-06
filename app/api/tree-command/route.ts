/**
 * ツリーコマンドAPI
 * 自然言語の指示をツリー操作に変換
 */

import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { TreeCommandRequestSchema, formatZodError } from '@/lib/validation-schemas';
import { logger } from '@/lib/logger';
import {
  TREE_COMMAND_CONFIG,
  generateTreeCommandSystemPrompt,
  generateTreeCommandUserPrompt,
} from '@/lib/prompts';
import type { TreeCommandResponse } from '@/types';

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

export async function POST(request: NextRequest) {
  try {
    if (!openai) {
      return NextResponse.json(
        { error: 'OpenAI API key is not configured. Set OPENAI_API_KEY in .env' },
        { status: 500 }
      );
    }

    const body = await request.json();

    const validationResult = TreeCommandRequestSchema.safeParse(body);
    if (!validationResult.success) {
      const errorMessage = formatZodError(validationResult.error);
      return NextResponse.json(
        { error: `入力検証エラー: ${errorMessage}` },
        { status: 400 }
      );
    }

    const { instruction, tree, language, activeNodeId } = validationResult.data;

    const systemPrompt = generateTreeCommandSystemPrompt(language);
    const userPrompt = generateTreeCommandUserPrompt(instruction, tree, activeNodeId, language);

    const completion = await openai.chat.completions.create({
      model: TREE_COMMAND_CONFIG.model,
      temperature: TREE_COMMAND_CONFIG.temperature,
      max_tokens: TREE_COMMAND_CONFIG.maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      return NextResponse.json(
        { error: 'AI応答が空です' },
        { status: 500 }
      );
    }

    let parsed: TreeCommandResponse;
    try {
      parsed = JSON.parse(content);
    } catch {
      logger.error('Failed to parse tree command response', 'TreeCommand', { content });
      return NextResponse.json(
        { error: 'AI応答のパースに失敗しました' },
        { status: 500 }
      );
    }

    // 最低限のバリデーション
    if (!Array.isArray(parsed.operations)) {
      parsed.operations = [];
    }
    if (typeof parsed.confidence !== 'number') {
      parsed.confidence = 0.5;
    }
    if (typeof parsed.ambiguous !== 'boolean') {
      parsed.ambiguous = false;
    }

    return NextResponse.json(parsed);
  } catch (error) {
    logger.error('Tree command API error', 'TreeCommand', { error });
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
