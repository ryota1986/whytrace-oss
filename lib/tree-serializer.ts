/**
 * ツリーシリアライザ
 * WhyNodeツリーをAI向けテキスト形式に変換
 */

import type { WhyNode, WhyEdge } from '@/types';

/**
 * ツリーをAI向けのテキスト表現に変換
 * 出力例:
 * [0] 製品の不良率が上昇 (id: node-problem-xxx)
 *   [1] 設備劣化 [machine] (id: node-xxx-1)
 *     [2] 定期点検の未実施 [method] (id: node-xxx-2) *terminal
 */
export function serializeTree(nodes: WhyNode[], edges: WhyEdge[]): string {
  if (nodes.length === 0) return '';

  // 親→子のマップを構築
  const childMap = new Map<string, string[]>();
  for (const edge of edges) {
    const children = childMap.get(edge.source) || [];
    children.push(edge.target);
    childMap.set(edge.source, children);
  }

  // ノードIDマップ
  const nodeMap = new Map<string, WhyNode>();
  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  // ルートノードを特定（どのエッジのtargetにもなっていないノード）
  const targetIds = new Set(edges.map(e => e.target));
  const rootNodes = nodes.filter(n => !targetIds.has(n.id));

  const lines: string[] = [];

  function walk(nodeId: string, indent: number) {
    const node = nodeMap.get(nodeId);
    if (!node) return;

    const prefix = '  '.repeat(indent);
    const depth = node.data.depth;
    const label = node.data.label;
    const category = node.data.category ? ` [${node.data.category}]` : '';
    const terminal = node.data.isTerminal ? ' *terminal' : '';

    lines.push(`${prefix}[${depth}] ${label}${category} (id: ${node.id})${terminal}`);

    const children = childMap.get(nodeId) || [];
    for (const childId of children) {
      walk(childId, indent + 1);
    }
  }

  for (const root of rootNodes) {
    walk(root.id, 0);
  }

  return lines.join('\n');
}

/**
 * ノードIDからルートまでのパスを取得
 */
export function getNodePath(nodeId: string, nodes: WhyNode[], edges: WhyEdge[]): string[] {
  const parentMap = new Map<string, string>();
  for (const edge of edges) {
    parentMap.set(edge.target, edge.source);
  }

  const nodeMap = new Map<string, WhyNode>();
  for (const node of nodes) {
    nodeMap.set(node.id, node);
  }

  const path: string[] = [];
  let currentId: string | undefined = nodeId;
  while (currentId) {
    const node = nodeMap.get(currentId);
    if (node) {
      path.unshift(node.data.label);
    }
    currentId = parentMap.get(currentId);
  }

  return path;
}
