/**
 * 自動分析生成API（OSS版）
 * OpenAI APIを使用してなぜなぜ分析を自動生成
 */

import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { generateWhyTreeTS, convertNodesToWhyTree } from '@/lib/ai/generate-why-tree-ts';

function collectAllCountermeasures(whyTree: any): any[] {
  const countermeasures: any[] = [];

  function traverse(node: any) {
    if ((!node.children || node.children.length === 0)) {
      if (node.countermeasures) {
        countermeasures.push({
          nodeLevel: node.level,
          question: node.question,
          answer: node.answer,
          ...node.countermeasures
        });
      }
    }

    if (node.children && node.children.length > 0) {
      node.children.forEach((child: any) => traverse(child));
    }
  }

  traverse(whyTree);
  return countermeasures;
}

export async function POST(request: NextRequest) {
  try {
    const { industry, problem, frameworkId, analysisMode, customAnalysisFocus } = await request.json();

    if (!industry || !problem) {
      return NextResponse.json(
        { success: false, error: 'Industry and problem are required' },
        { status: 400 }
      );
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'OPENAI_API_KEY is not configured. Please set it in your .env.local file.' },
        { status: 500 }
      );
    }

    const effectiveAnalysisMode = analysisMode || 'why5';

    logger.info('Starting auto-analysis generation', 'AutoAnalysisAPI', {
      industry,
      problemLength: problem.length,
      analysisMode: effectiveAnalysisMode,
      frameworkId: frameworkId || 'general',
    });

    const result = await generateWhyTreeTS(
      industry,
      problem,
      frameworkId || 'general',
      effectiveAnalysisMode,
      customAnalysisFocus
    );

    if (result.error) {
      logger.error('Why tree generation returned error', 'AutoAnalysisAPI', {
        error: result.error,
      });
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 500 }
      );
    }

    if (!result.nodes || result.nodes.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No analysis nodes generated' },
        { status: 500 }
      );
    }

    const whyTree = convertNodesToWhyTree(result.nodes, frameworkId || 'general', effectiveAnalysisMode);
    if (!whyTree) {
      return NextResponse.json(
        { success: false, error: 'Failed to build analysis tree structure' },
        { status: 500 }
      );
    }

    const countermeasures = collectAllCountermeasures(whyTree);

    logger.info('Auto-analysis generation successful', 'AutoAnalysisAPI', {
      nodesGenerated: result.nodes.length,
      countermeasuresCollected: countermeasures.length,
    });

    return NextResponse.json({
      success: true,
      whyTree,
      countermeasures,
      analysisMode: effectiveAnalysisMode,
      meta: result._meta
    });

  } catch (error: any) {
    logger.error('Auto analysis API error', 'AutoAnalysisAPI', {
      error: error.message,
    });
    return NextResponse.json(
      { success: false, error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
