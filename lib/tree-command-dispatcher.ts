/**
 * ツリーコマンドディスパッチャー
 * AI生成の操作をstoreアクションにマッピング
 */

import type { TreeOperation, TreeCommandResponse, WhyNode } from '@/types';

export interface DispatchResult {
  success: boolean;
  appliedCount: number;
  skippedCount: number;
  errors: string[];
}

/**
 * AI生成の操作をバリデーションして実行
 */
export function dispatchTreeOperations(
  response: TreeCommandResponse,
  nodes: WhyNode[],
  actions: {
    updateNodeLabel: (nodeId: string, newLabel: string) => void;
    deleteNode: (nodeId: string) => void;
    addChildNode: (parentId: string, label: string, category: any) => void;
    toggleTerminalNode: (nodeId: string) => void;
  }
): DispatchResult {
  const result: DispatchResult = {
    success: true,
    appliedCount: 0,
    skippedCount: 0,
    errors: [],
  };

  const nodeIds = new Set(nodes.map(n => n.id));

  for (const op of response.operations) {
    try {
      // nodeIdの存在チェック（AI hallucination対策）
      if (!nodeIds.has(op.nodeId)) {
        result.errors.push(`ノードが見つかりません: ${op.nodeId}`);
        result.skippedCount++;
        continue;
      }

      switch (op.type) {
        case 'updateLabel': {
          if (!op.newLabel) {
            result.errors.push('newLabelが指定されていません');
            result.skippedCount++;
            break;
          }
          actions.updateNodeLabel(op.nodeId, op.newLabel);
          result.appliedCount++;
          break;
        }
        case 'deleteNode': {
          // ルートノード削除防止
          const node = nodes.find(n => n.id === op.nodeId);
          if (node && node.data.depth === 0) {
            result.errors.push('ルートノードは削除できません');
            result.skippedCount++;
            break;
          }
          actions.deleteNode(op.nodeId);
          result.appliedCount++;
          break;
        }
        case 'addChild': {
          if (!op.childLabel) {
            result.errors.push('childLabelが指定されていません');
            result.skippedCount++;
            break;
          }
          actions.addChildNode(
            op.nodeId,
            op.childLabel,
            op.childCategory || 'process'
          );
          result.appliedCount++;
          break;
        }
        case 'toggleTerminal': {
          actions.toggleTerminalNode(op.nodeId);
          result.appliedCount++;
          break;
        }
        case 'replaceSubtree': {
          // 既存の子ノードを削除してから新しい子ノードを追加
          const parentNode = nodes.find(n => n.id === op.nodeId);
          if (!parentNode) break;

          // 子ノードを削除
          const childIds = parentNode.data.childIds || [];
          for (const childId of childIds) {
            if (nodeIds.has(childId)) {
              actions.deleteNode(childId);
            }
          }

          // 新しい子ノードを追加
          if (op.newChildren) {
            for (const child of op.newChildren) {
              actions.addChildNode(op.nodeId, child.label, child.category);
            }
          }
          result.appliedCount++;
          break;
        }
        default:
          result.errors.push(`不明な操作タイプ: ${(op as any).type}`);
          result.skippedCount++;
      }
    } catch (err) {
      result.errors.push(`操作実行エラー: ${err instanceof Error ? err.message : String(err)}`);
      result.skippedCount++;
    }
  }

  result.success = result.appliedCount > 0 && result.errors.length === 0;
  return result;
}

/**
 * 破壊的操作かどうかを判定
 */
export function isDestructiveOperation(operations: TreeOperation[]): boolean {
  return operations.some(
    op => op.type === 'deleteNode' || op.type === 'replaceSubtree'
  );
}
