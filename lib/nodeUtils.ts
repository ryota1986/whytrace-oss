/**
 * ノード操作のユーティリティ関数
 */

import { WhyNode } from '@/types';

// レイアウトモードの型定義
export type LayoutMode = 'centered' | 'hierarchical';

// レイアウト設定
const LAYOUT_CONFIG = {
  nodeWidth: 200,       // ノードの幅
  nodeHeight: 80,       // ノードの高さ
  horizontalGap: 40,    // ノード間の水平間隔
  verticalSpacing: 300, // 階層間の垂直間隔（線が見えるように十分な間隔）
  centerX: 400,         // 画面中央X座標
  topMargin: 100,       // 上部マージン（他レベル間隔とのバランス改善）
};

/**
 * ノード位置を計算する関数（中央揃え）
 * 深さに応じて階層的に配置し、各深度で中央揃えする
 */
export const calculateNodePosition = (
  depth: number,
  indexInDepth: number,
  totalInDepth: number
): { x: number; y: number } => {
  const verticalSpacing = LAYOUT_CONFIG.verticalSpacing;
  const horizontalSpacing = 280;  // ノード重なり防止のため拡大
  const centerX = LAYOUT_CONFIG.centerX;
  
  const y = depth * verticalSpacing + LAYOUT_CONFIG.topMargin;
  
  // 中央揃えの計算
  if (totalInDepth === 1) {
    // 単一ノードの場合は中央に配置
    return { x: centerX, y };
  }
  
  // 複数ノードの場合、中央を基準に左右に配置
  const totalWidth = (totalInDepth - 1) * horizontalSpacing;
  const startX = centerX - totalWidth / 2;
  const x = startX + indexInDepth * horizontalSpacing;
  
  return { x, y };
};

/**
 * ノード位置を再計算する
 * 同じ深さのノードを横に並べる
 */
export function recalculateNodePositions(
  nodes: WhyNode[],
  depth: number,
  horizontalSpacing: number = 280,
  verticalSpacing: number = LAYOUT_CONFIG.verticalSpacing
): WhyNode[] {
  // 指定された深さのノードを取得
  const nodesAtDepth = nodes.filter(n => n.data.depth === depth);
  const otherNodes = nodes.filter(n => n.data.depth !== depth);
  
  // 各親ノードごとにグループ化
  const nodesByParent = new Map<string | undefined, WhyNode[]>();
  nodesAtDepth.forEach(node => {
    const parentId = node.data.parentId;
    if (!nodesByParent.has(parentId)) {
      nodesByParent.set(parentId, []);
    }
    nodesByParent.get(parentId)!.push(node);
  });
  
  // 位置を再計算
  const repositionedNodes: WhyNode[] = [];
  let currentX = 0;
  
  nodesByParent.forEach((childNodes, parentId) => {
    // 親ノードの位置を取得
    const parentNode = nodes.find(n => n.id === parentId);
    const parentX = parentNode ? parentNode.position.x : 400; // デフォルトは中央
    
    // 子ノードを親の下に中央揃えで配置
    const totalWidth = (childNodes.length - 1) * horizontalSpacing;
    const startX = parentX - totalWidth / 2;
    
    childNodes.forEach((node, index) => {
      repositionedNodes.push({
        ...node,
        position: {
          x: startX + index * horizontalSpacing,
          y: depth * verticalSpacing + LAYOUT_CONFIG.topMargin
        }
      });
    });
  });
  
  return [...otherNodes, ...repositionedNodes];
}

/**
 * 選択されたノードから次の候補を生成するための情報を取得
 */
export function getSelectedNodesAtDepth(nodes: WhyNode[], depth: number): WhyNode[] {
  return nodes.filter(n => n.data.depth === depth && n.data.isSelected);
}

/**
 * ノードのパスを取得（ルートから指定ノードまで）
 */
export function getNodePath(nodes: WhyNode[], nodeId: string): WhyNode[] {
  const path: WhyNode[] = [];
  let currentNode = nodes.find(n => n.id === nodeId);
  
  while (currentNode) {
    path.unshift(currentNode);
    currentNode = nodes.find(n => n.id === currentNode?.data.parentId);
  }
  
  return path;
}

/**
 * ノード追加時の配置最適化（親ノード位置順の中央揃え整列）
 */
export function optimizeNodeLayout(nodes: WhyNode[]): WhyNode[] {
  // 各深さごとにノードをグループ化
  const nodesByDepth = new Map<number, WhyNode[]>();
  nodes.forEach(node => {
    const depth = node.data.depth;
    if (!nodesByDepth.has(depth)) {
      nodesByDepth.set(depth, []);
    }
    nodesByDepth.get(depth)!.push(node);
  });

  const optimizedNodes: WhyNode[] = [];
  
  // 深さ順にソートして処理
  const sortedDepths = Array.from(nodesByDepth.keys()).sort((a, b) => a - b);
  
  sortedDepths.forEach(depth => {
    const nodesAtDepth = nodesByDepth.get(depth)!;
    
    if (depth === 0) {
      // ルートノードは中央に配置
      optimizedNodes.push(...nodesAtDepth.map(node => ({
        ...node,
        position: { x: LAYOUT_CONFIG.centerX, y: LAYOUT_CONFIG.topMargin }
      })));
    } else {
      // 親ノードの位置順にソートしてから配置
      const sortedNodes = [...nodesAtDepth].sort((a, b) => {
        // 親ノードのX座標を取得
        const parentA = optimizedNodes.find(n => n.id === a.data.parentId);
        const parentB = optimizedNodes.find(n => n.id === b.data.parentId);
        const parentXA = parentA ? parentA.position.x : 400;
        const parentXB = parentB ? parentB.position.x : 400;
        
        // 親ノードが同じ場合は、作成時刻順にソート（既存の順序を保持）
        if (parentXA === parentXB) {
          return a.id.localeCompare(b.id);
        }
        
        // 親ノードの位置順（左から右へ）
        return parentXA - parentXB;
      });
      
      // この深度のすべてのノードを中央揃えで配置
      const totalNodes = sortedNodes.length;
      const horizontalSpacing = 280; // ノード重なり防止のため拡大
      const verticalSpacing = LAYOUT_CONFIG.verticalSpacing;
      const centerX = LAYOUT_CONFIG.centerX;
      const yPosition = depth * verticalSpacing + LAYOUT_CONFIG.topMargin;
      
      // 中央揃えの配置計算
      if (totalNodes === 1) {
        // 単一ノードは中央に配置
        optimizedNodes.push({
          ...sortedNodes[0],
          position: {
            x: centerX,
            y: yPosition
          }
        });
      } else {
        // 複数ノードは中央を基準に左右に配置
        const totalWidth = (totalNodes - 1) * horizontalSpacing;
        const startX = centerX - totalWidth / 2;
        
        sortedNodes.forEach((node, index) => {
          optimizedNodes.push({
            ...node,
            position: {
              x: startX + index * horizontalSpacing,
              y: yPosition
            }
          });
        });
      }
    }
  });

  return optimizedNodes;
}

/**
 * 階層型レイアウト: 各ノードを親ノードの直下に配置
 * 子ノードが重ならないようにサブツリーの幅を考慮
 */
export function calculateHierarchicalLayout(nodes: WhyNode[]): WhyNode[] {
  if (nodes.length === 0) return [];

  // ノードのマップを作成
  const nodeMap = new Map<string, WhyNode>();
  nodes.forEach(node => nodeMap.set(node.id, node));

  // 子ノードのマップを作成
  const childrenMap = new Map<string, string[]>();
  nodes.forEach(node => {
    const parentId = node.data.parentId;
    if (parentId) {
      if (!childrenMap.has(parentId)) {
        childrenMap.set(parentId, []);
      }
      childrenMap.get(parentId)!.push(node.id);
    }
  });

  // 各ノードのサブツリー幅を計算（メモ化）
  const subtreeWidths = new Map<string, number>();

  const getSubtreeWidth = (nodeId: string): number => {
    if (subtreeWidths.has(nodeId)) {
      return subtreeWidths.get(nodeId)!;
    }

    const children = childrenMap.get(nodeId) || [];
    if (children.length === 0) {
      // 葉ノードの幅
      const width = LAYOUT_CONFIG.nodeWidth;
      subtreeWidths.set(nodeId, width);
      return width;
    }

    // 子ノードのサブツリー幅の合計 + 間隔
    const childrenWidth = children.reduce((sum, childId) => {
      return sum + getSubtreeWidth(childId);
    }, 0) + (children.length - 1) * LAYOUT_CONFIG.horizontalGap;

    // 自身のノード幅と子ノードのサブツリー幅の大きい方
    const width = Math.max(LAYOUT_CONFIG.nodeWidth, childrenWidth);
    subtreeWidths.set(nodeId, width);
    return width;
  };

  // ルートノードを探す
  const rootNodes = nodes.filter(n => !n.data.parentId || n.data.depth === 0);

  // 位置計算結果
  const positionedNodes: WhyNode[] = [];

  // 再帰的に位置を計算
  const positionSubtree = (nodeId: string, centerX: number, y: number) => {
    const node = nodeMap.get(nodeId);
    if (!node) return;

    // このノードの位置を設定
    positionedNodes.push({
      ...node,
      position: {
        x: centerX - LAYOUT_CONFIG.nodeWidth / 2,
        y: y
      }
    });

    // 子ノードを配置
    const children = childrenMap.get(nodeId) || [];
    if (children.length === 0) return;

    const childY = y + LAYOUT_CONFIG.verticalSpacing;

    // 子ノードのサブツリー幅を計算
    const childWidths = children.map(childId => getSubtreeWidth(childId));
    const totalChildrenWidth = childWidths.reduce((sum, w) => sum + w, 0)
      + (children.length - 1) * LAYOUT_CONFIG.horizontalGap;

    // 子ノードの開始X座標（親の中央から左に寄せる）
    let currentX = centerX - totalChildrenWidth / 2;

    children.forEach((childId, index) => {
      const childWidth = childWidths[index];
      const childCenterX = currentX + childWidth / 2;

      positionSubtree(childId, childCenterX, childY);

      currentX += childWidth + LAYOUT_CONFIG.horizontalGap;
    });
  };

  // ルートノードから開始
  if (rootNodes.length > 0) {
    // 複数ルートがある場合は横に並べる
    const rootWidths = rootNodes.map(root => getSubtreeWidth(root.id));
    const totalRootWidth = rootWidths.reduce((sum, w) => sum + w, 0)
      + (rootNodes.length - 1) * LAYOUT_CONFIG.horizontalGap;

    let currentX = LAYOUT_CONFIG.centerX - totalRootWidth / 2;

    rootNodes.forEach((root, index) => {
      const rootWidth = rootWidths[index];
      const rootCenterX = currentX + rootWidth / 2;

      positionSubtree(root.id, rootCenterX, LAYOUT_CONFIG.topMargin);

      currentX += rootWidth + LAYOUT_CONFIG.horizontalGap;
    });
  }

  return positionedNodes;
}

/**
 * レイアウトモードに応じてノード位置を最適化
 */
export function applyLayout(nodes: WhyNode[], mode: LayoutMode): WhyNode[] {
  if (mode === 'hierarchical') {
    return calculateHierarchicalLayout(nodes);
  }
  return optimizeNodeLayout(nodes);
}