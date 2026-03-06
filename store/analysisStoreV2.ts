/**
 * 分析ストア V2
 * 新しい操作フローに対応
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import {
  WhyNode,
  WhyEdge,
  Industry,
  CauseCandidate,
  CauseCategory,
  AnalysisSession,
  HistoryEntry,
  convertJapaneseIndustryToKey
} from '@/types';
import { getDepthColor } from '@/lib/colors';
import { calculateNodePosition, optimizeNodeLayout, applyLayout, LayoutMode } from '@/lib/nodeUtils';
import { MAX_BRANCHES_PER_NODE, MAX_TOTAL_NODES } from '@/lib/constants/analysis';
import i18n from 'i18next';
import { logger } from '@/lib/logger';
import { causeGenerationDebouncer, UI_DEBOUNCE_CONFIG } from '@/lib/debounce';
import { saveAnalysis, createSavedAnalysisFromSession } from '@/lib/analysisStorage';

interface AnalysisStateV2 {
  // 現在の分析セッション
  currentSession: AnalysisSession | null;

  // UIの状態
  isLoading: boolean;
  error: string | null;
  isRetrying: boolean;

  // 候補リスト（アクティブノード用）
  currentCandidates: CauseCandidate[];

  // プライバシー保護の状態
  privacyProtectionEnabled: boolean;

  // レイアウトモード
  layoutMode: LayoutMode;

  // アクション
  startNewAnalysis: (industry: Industry, problem: string, frameworkId?: import('@/lib/frameworks').FrameworkId) => void;
  setActiveNode: (nodeId: string | null) => void;
  expandNode: (nodeId: string) => Promise<void>;
  addNodesFromCandidates: (candidateIds: string[]) => void;
  addUserCandidate: (text: string, category: CauseCategory) => void;
  updateNodeLabel: (nodeId: string, newLabel: string) => void;
  deleteNode: (nodeId: string) => void;
  toggleTerminalNode: (nodeId: string) => void;
  setNodeCountermeasureFlag: (nodeId: string, hasCountermeasure: boolean) => void;
  togglePrivacyProtection: () => void;
  autoGenerate: () => Promise<void>;
  undo: () => void;
  redo: () => void;
  completeAnalysis: () => void;
  resetAnalysis: () => void;
  saveSession: (showAlert?: boolean) => Promise<void>;
  loadSession: (sessionId: string) => Promise<void>;
  clearAllData: () => void;

  // 自動分析結果処理用
  setWhyTree: (whyTree: any) => void;
  setCountermeasures: (countermeasures: any[]) => void;

  // 直接ノード追加（NLコマンド用）
  addChildNode: (parentId: string, label: string, category: CauseCategory) => void;

  // レイアウト切り替え
  toggleLayoutMode: () => void;
}

/**
 * 履歴にスナップショットを追加
 */
const addToHistory = (session: AnalysisSession, action: string): AnalysisSession => {
  const newEntry: HistoryEntry = {
    nodes: [...session.nodes],
    edges: [...session.edges],
    timestamp: new Date().toISOString(),
    action
  };

  const history = session.history || [];
  const historyIndex = session.historyIndex ?? -1;

  // 現在位置より後の履歴を削除
  const newHistory = [...history.slice(0, historyIndex + 1), newEntry];

  // 履歴の上限を50に制限
  if (newHistory.length > 50) {
    newHistory.shift();
  }

  return {
    ...session,
    history: newHistory,
    historyIndex: newHistory.length - 1
  };
};

/**
 * 子孫ノードを全て取得
 */
const getDescendantNodes = (nodes: WhyNode[], nodeId: string): string[] => {
  const descendants: string[] = [];
  const queue = [nodeId];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const children = nodes.filter(n => n.data.parentId === currentId);
    children.forEach(child => {
      descendants.push(child.id);
      queue.push(child.id);
    });
  }

  return descendants;
};

/**
 * 自動分析のWhyTreeをWhyNodeとWhyEdge形式に変換
 */
const convertWhyTreeToNodes = (whyTree: any, sessionId: string): { nodes: WhyNode[], edges: WhyEdge[] } => {
  const nodes: WhyNode[] = [];
  const edges: WhyEdge[] = [];
  let nodeCounter = 0;

  const convertTreeNode = (treeNode: any, parentId: string | null, depth: number, x: number, y: number): string => {
    const nodeId = `node-auto-${sessionId}-${nodeCounter++}`;

    const hasChildren = treeNode.children && treeNode.children.length > 0;

    const mapFactorTypeToCategory = (factorType: string | undefined): CauseCategory | undefined => {
      if (!factorType) return undefined;
      if (factorType === 'environmental') return 'environment';

      const validCategories: CauseCategory[] = [
        'human', 'technical', 'process', 'environment', 'culture',
        'man', 'machine', 'material', 'method',
        'measurement',
        'software', 'hardware', 'liveware', 'liveware_self', 'liveware_others', 'procedures',
        'product', 'price', 'place', 'promotion',
        'code', 'configuration', 'infrastructure', 'dependencies', 'capacity',
        'automation', 'monitoring', 'people', 'organization'
      ];

      if (validCategories.includes(factorType as CauseCategory)) {
        return factorType as CauseCategory;
      }
      return undefined;
    };

    const hasValidCountermeasures = (cm: any): boolean => {
      if (!cm) return false;
      const hasValidItems = (arr: any): boolean => {
        if (!Array.isArray(arr) || arr.length === 0) return false;
        return arr.some((item: any) => {
          const str = typeof item === 'string' ? item : item?.description;
          return str && str.trim().length > 0;
        });
      };
      return (
        hasValidItems(cm.shortTerm) ||
        hasValidItems(cm.midTerm) ||
        hasValidItems(cm.longTerm) ||
        hasValidItems(cm.prevention)
      );
    };

    const countermeasuresData = treeNode.countermeasures || treeNode.actions;
    const hasActualCountermeasures = !hasChildren && hasValidCountermeasures(countermeasuresData);

    const whyNode: WhyNode = {
      id: nodeId,
      type: 'whyNode',
      data: {
        label: treeNode.answer || treeNode.question || '分析中',
        depth: depth,
        isActive: false,
        isExpanded: true,
        childCount: hasChildren ? treeNode.children.length : 0,
        childIds: [],
        isEdited: false,
        isTerminal: false,
        hasCountermeasure: hasActualCountermeasures,
        parentId: parentId || undefined,
        category: mapFactorTypeToCategory(treeNode.factorType),
        countermeasures: hasActualCountermeasures ? countermeasuresData : null
      },
      position: { x, y },
      style: {}
    };

    nodes.push(whyNode);

    if (parentId) {
      const edge: WhyEdge = {
        id: `edge-${parentId}-${nodeId}`,
        source: parentId,
        target: nodeId,
        animated: true,
        style: { stroke: getDepthColor(depth), strokeWidth: 2 }
      };
      edges.push(edge);
    }

    if (hasChildren) {
      const childIds: string[] = [];
      treeNode.children.forEach((child: any, index: number) => {
        const childX = x + (index - (treeNode.children.length - 1) / 2) * 280;
        const childY = y + 300;
        const childId = convertTreeNode(child, nodeId, depth + 1, childX, childY);
        childIds.push(childId);
      });
      whyNode.data.childIds = childIds;
    }

    return nodeId;
  };

  convertTreeNode(whyTree, null, whyTree.level ?? 0, 400, 50);

  return { nodes, edges };
};

export const useAnalysisStoreV2 = create<AnalysisStateV2>()(
  devtools(
    persist(
      (set, get) => ({
        currentSession: null,
        isLoading: false,
        error: null,
        isRetrying: false,
        currentCandidates: [],
        privacyProtectionEnabled: true,
        layoutMode: 'hierarchical' as LayoutMode,

        /**
         * 新しい分析を開始
         */
        startNewAnalysis: (industry: Industry, problem: string, frameworkId: import('@/lib/frameworks').FrameworkId = 'general') => {
          const problemNode: WhyNode = {
            id: `node-problem-${Date.now()}`,
            type: 'whyNode',
            data: {
              label: problem,
              depth: 0,
              isActive: true,
              isExpanded: false,
              isTerminal: false,
              childCount: 0,
              childIds: [],
              isEdited: false,
              hasCountermeasure: false,
            },
            position: { x: 400, y: 50 },
            style: {}
          };

          const newSession: AnalysisSession = {
            id: `session-${Date.now()}`,
            createdAt: new Date().toISOString(),
            industry,
            problem,
            frameworkId,
            nodes: [problemNode],
            edges: [],
            completedDepth: 0,
            isCompleted: false,
            activeNodeId: problemNode.id,
            history: [],
            historyIndex: -1,
          };

          set({
            currentSession: newSession,
            error: null,
            currentCandidates: [],
            layoutMode: 'hierarchical' as LayoutMode,
          });
        },

        /**
         * ノードをアクティブ化
         */
        setActiveNode: (nodeId: string | null) => {
          const { currentSession } = get();
          if (!currentSession) return;

          const updatedNodes = currentSession.nodes.map(node => ({
            ...node,
            data: {
              ...node.data,
              isActive: node.id === nodeId
            }
          }));

          set({
            currentSession: {
              ...currentSession,
              nodes: updatedNodes,
              activeNodeId: nodeId || undefined
            }
          });
        },

        /**
         * ノードを展開（候補生成）- デバウンス対応
         */
        expandNode: async (nodeId: string) => {
          const { currentSession } = get();
          if (!currentSession) return;

          const node = currentSession.nodes.find(n => n.id === nodeId);
          if (!node) return;

          // 深度制限チェック（OSS版は固定値5）
          const depthLimit = 5;
          if (node.data.depth >= depthLimit) {
            set({ error: i18n.t('error.depth_limit_reached', { ns: 'common' }) });
            return;
          }

          if (node.data.isTerminal) {
            set({ error: i18n.t('error.terminal_node_error', { ns: 'common' }) });
            return;
          }

          set({ isLoading: true, error: null, currentCandidates: [] });

          const debounceKey = `expand_${nodeId}_${currentSession.id}`;

          try {
            const result = await causeGenerationDebouncer.call(
              debounceKey,
              async () => {
                const MAX_RETRIES = 3;
                const RETRY_DELAY = 1000;

                const executeWithRetry = async (retryCount = 0): Promise<any> => {
                  try {
                    const path: WhyNode[] = [];
                    let current: WhyNode | undefined = node;
                    while (current) {
                      path.unshift(current);
                      current = currentSession.nodes.find(n => n.id === current?.data.parentId);
                    }
                    const selectedCauses = path.map(n => n.data.label);

                    const currentLanguage = i18n.language || 'ja';

                    const apiPayload = {
                      industry: convertJapaneseIndustryToKey(currentSession.industry),
                      problem: currentSession.problem,
                      depth: node.data.depth + 1,
                      selectedCauses,
                      maxCandidates: 8,
                      language: currentLanguage,
                      frameworkId: currentSession.frameworkId || 'general',
                    };

                    const response = await fetch('/api/generate-causes', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(apiPayload),
                    });

                    if (!response.ok) {
                      let errorDetail = '';
                      try {
                        const errorData = await response.json();
                        errorDetail = errorData.error || errorData.message || '';
                      } catch (e) {
                        logger.error('Failed to parse error response', 'AnalysisStore', { error: e });
                      }

                      if ((response.status >= 500 || response.status === 429) && retryCount < MAX_RETRIES) {
                        const isRateLimit = response.status === 429;
                        const retryDelay = isRateLimit ? RETRY_DELAY * 3 : RETRY_DELAY;
                        set({ isRetrying: true, error: null });
                        await new Promise(resolve => setTimeout(resolve, retryDelay * (retryCount + 1)));
                        return executeWithRetry(retryCount + 1);
                      }

                      const errorMessage = errorDetail || i18n.t('error.generation_failed', { ns: 'common' });
                      throw new Error(errorMessage);
                    }

                    return await response.json();
                  } catch (error) {
                    if (retryCount < MAX_RETRIES) {
                      set({ isRetrying: true, error: null });
                      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * (retryCount + 1)));
                      return executeWithRetry(retryCount + 1);
                    }
                    throw error;
                  }
                };

                return executeWithRetry();
              },
              UI_DEBOUNCE_CONFIG.API_CALL
            );

            const data = result;

            const candidatesWithParent = data.causes.map((c: any, index: number) => ({
              id: c.id,
              text: c.label || c.text,
              category: c.category,
              confidence: c.confidence,
              reasoning: c.reasoning,
              isTerminal: c.isTerminal,
              parentNodeId: nodeId,
              isUserGenerated: false,
              privacyChecked: false
            }));

            const updatedNodes = currentSession.nodes.map(n =>
              n.id === nodeId ? { ...n, data: { ...n.data, isExpanded: true } } : n
            );

            set({
              currentCandidates: candidatesWithParent,
              currentSession: {
                ...currentSession,
                nodes: updatedNodes
              },
              isLoading: false,
              isRetrying: false,
              error: null
            });

          } catch (error) {
            set({
              error: error instanceof Error ? error.message : i18n.t('error.unknown_error', { ns: 'common' }),
              isLoading: false,
              isRetrying: false
            });
          }
        },

        /**
         * ユーザーによる候補追加
         */
        addUserCandidate: (text: string, category: CauseCategory) => {
          const { currentSession, currentCandidates } = get();
          if (!currentSession || !currentSession.activeNodeId) {
            set({ error: i18n.t('error.select_active_node', { ns: 'common' }) });
            return;
          }

          const activeNode = currentSession.nodes.find(n => n.id === currentSession.activeNodeId);
          if (!activeNode) return;

          const { privacyProtectionEnabled } = get();
          let processedText = text;
          let privacyChecked = false;

          if (privacyProtectionEnabled) {
            const { checkPrivacy } = require('@/lib/privacy');
            const privacyResult = checkPrivacy(text);
            if (privacyResult.hasPrivacyRisk) {
              processedText = privacyResult.maskedText;
              privacyChecked = true;
            }
          }

          const existingCandidateParentId = currentCandidates.length > 0
            ? currentCandidates.find(c => !c.isUserGenerated)?.parentNodeId
            : null;

          const parentNodeId = existingCandidateParentId || currentSession.activeNodeId;

          const newCandidate: CauseCandidate = {
            id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            text: processedText,
            category,
            parentNodeId,
            isUserGenerated: true,
            privacyChecked,
          };

          set({
            currentCandidates: [newCandidate, ...currentCandidates],
          });
        },

        /**
         * 候補からノードを追加
         */
        addNodesFromCandidates: (candidateIds: string[]) => {
          const { currentSession, currentCandidates } = get();
          if (!currentSession || candidateIds.length === 0) return;

          const candidates = currentCandidates.filter(c => candidateIds.includes(c.id));
          if (candidates.length === 0) return;

          const parentNodeIds = [...new Set(candidates.map(c => c.parentNodeId))];
          if (parentNodeIds.length > 1) {
            set({ error: i18n.t('error.candidate_parent_mismatch', { ns: 'common' }) });
            return;
          }

          const parentNodeId = candidates[0].parentNodeId;
          if (!parentNodeId) return;

          const parentNode = currentSession.nodes.find(n => n.id === parentNodeId);
          if (!parentNode) return;

          const totalNodeCount = currentSession.nodes.length;
          if (totalNodeCount + candidates.length > MAX_TOTAL_NODES) {
            set({ error: i18n.t('error.node_limit_reached', { current: totalNodeCount, ns: 'common' }) });
            return;
          }

          const currentChildCount = currentSession.nodes.filter(
            n => n.data.parentId === parentNodeId
          ).length;

          if (currentChildCount + candidates.length > MAX_BRANCHES_PER_NODE) {
            set({ error: i18n.t('error.child_limit_reached', { ns: 'common' }) });
            return;
          }

          const newDepth = parentNode.data.depth + 1;
          const newNodes: WhyNode[] = [];
          const newEdges: WhyEdge[] = [];

          const isCompletedValue = currentSession.isCompleted;
          const shouldBeTerminal = isCompletedValue === true || String(isCompletedValue) === 'true';

          candidates.forEach((candidate, index) => {
            const newNode: WhyNode = {
              id: `node-${Date.now()}-${candidate.id}-${index}`,
              data: {
                label: candidate.text,
                depth: newDepth,
                category: candidate.category,
                isActive: false,
                isExpanded: false,
                isTerminal: shouldBeTerminal,
                parentId: parentNodeId,
                childCount: 0,
                childIds: [],
                isEdited: false,
                hasCountermeasure: false,
              },
              position: calculateNodePosition(
                newDepth,
                currentChildCount + index,
                currentChildCount + candidates.length
              ),
              type: 'whyNode',
              style: {}
            };

            newNodes.push(newNode);

            newEdges.push({
              id: `edge-${parentNodeId}-${newNode.id}`,
              source: parentNodeId,
              target: newNode.id,
              animated: true,
              style: { stroke: getDepthColor(newDepth), strokeWidth: 2 }
            });
          });

          const newChildIds = newNodes.map(node => node.id);
          const updatedNodes = currentSession.nodes.map(n =>
            n.id === parentNodeId
              ? {
                  ...n,
                  data: {
                    ...n.data,
                    childCount: currentChildCount + candidates.length,
                    childIds: [...(n.data.childIds || []), ...newChildIds],
                    isTerminal: false,
                    hasCountermeasure: false,
                  }
                }
              : n
          );

          const allNodes = [...updatedNodes, ...newNodes];
          const { layoutMode } = get();
          const optimizedNodes = applyLayout(allNodes, layoutMode);

          const newSessionState = {
            ...currentSession,
            nodes: optimizedNodes,
            edges: [...currentSession.edges, ...newEdges],
            completedDepth: Math.max(currentSession.completedDepth, newDepth),
          };

          const sessionWithHistory = addToHistory(newSessionState, '追加');

          set({
            currentSession: sessionWithHistory,
            currentCandidates: []
          });
        },

        /**
         * 直接子ノード追加（NLコマンド用）
         */
        addChildNode: (parentId: string, label: string, category: CauseCategory) => {
          const { currentSession } = get();
          if (!currentSession) return;

          const parentNode = currentSession.nodes.find(n => n.id === parentId);
          if (!parentNode) return;

          const totalNodeCount = currentSession.nodes.length;
          if (totalNodeCount + 1 > MAX_TOTAL_NODES) {
            set({ error: i18n.t('error.node_limit_reached', { current: totalNodeCount, ns: 'common' }) });
            return;
          }

          const currentChildCount = currentSession.nodes.filter(
            n => n.data.parentId === parentId
          ).length;

          if (currentChildCount + 1 > MAX_BRANCHES_PER_NODE) {
            set({ error: i18n.t('error.child_limit_reached', { ns: 'common' }) });
            return;
          }

          const newDepth = parentNode.data.depth + 1;
          const newNodeId = `node-${Date.now()}-cmd-${Math.random().toString(36).substr(2, 9)}`;

          const newNode: WhyNode = {
            id: newNodeId,
            data: {
              label,
              depth: newDepth,
              category,
              isActive: false,
              isExpanded: false,
              isTerminal: false,
              parentId,
              childCount: 0,
              childIds: [],
              isEdited: false,
              hasCountermeasure: false,
            },
            position: calculateNodePosition(newDepth, currentChildCount, currentChildCount + 1),
            type: 'whyNode',
            style: {}
          };

          const newEdge: WhyEdge = {
            id: `edge-${parentId}-${newNodeId}`,
            source: parentId,
            target: newNodeId,
            animated: true,
            style: { stroke: getDepthColor(newDepth), strokeWidth: 2 }
          };

          const updatedNodes = currentSession.nodes.map(n =>
            n.id === parentId
              ? {
                  ...n,
                  data: {
                    ...n.data,
                    childCount: currentChildCount + 1,
                    childIds: [...(n.data.childIds || []), newNodeId],
                    isTerminal: false,
                    hasCountermeasure: false,
                  }
                }
              : n
          );

          const allNodes = [...updatedNodes, newNode];
          const { layoutMode } = get();
          const optimizedNodes = applyLayout(allNodes, layoutMode);

          const newSessionState = {
            ...currentSession,
            nodes: optimizedNodes,
            edges: [...currentSession.edges, newEdge],
            completedDepth: Math.max(currentSession.completedDepth, newDepth),
          };

          const sessionWithHistory = addToHistory(newSessionState, '追加');

          set({
            currentSession: sessionWithHistory,
          });
        },

        /**
         * ノードの削除（子孫も含む）
         */
        deleteNode: (nodeId: string) => {
          const { currentSession } = get();
          if (!currentSession) return;

          const nodeToDelete = currentSession.nodes.find(n => n.id === nodeId);
          if (!nodeToDelete || nodeToDelete.data.depth === 0) return;

          const nodesToDelete = [nodeId, ...getDescendantNodes(currentSession.nodes, nodeId)];

          const remainingNodes = currentSession.nodes.filter(n => !nodesToDelete.includes(n.id));
          const remainingEdges = currentSession.edges.filter(
            e => !nodesToDelete.includes(e.source) && !nodesToDelete.includes(e.target)
          );

          if (nodeToDelete.data.parentId) {
            const siblings = currentSession.nodes.filter(
              n => n.data.parentId === nodeToDelete.data.parentId && n.id !== nodeId && !nodesToDelete.includes(n.id)
            );
            remainingNodes.forEach((node, index) => {
              if (node.id === nodeToDelete.data.parentId) {
                const updatedChildIds = (node.data.childIds || []).filter(
                  childId => !nodesToDelete.includes(childId)
                );
                const becomesTerminal = updatedChildIds.length === 0;
                remainingNodes[index] = {
                  ...node,
                  data: {
                    ...node.data,
                    childCount: siblings.length,
                    childIds: updatedChildIds,
                    isTerminal: becomesTerminal ? true : node.data.isTerminal,
                    hasCountermeasure: becomesTerminal ? false : node.data.hasCountermeasure,
                  }
                };
              }
            });
          }

          const newSessionState = {
            ...currentSession,
            nodes: remainingNodes,
            edges: remainingEdges,
          };

          const sessionWithHistory = addToHistory(newSessionState, '削除');

          set({
            currentSession: sessionWithHistory
          });
        },

        /**
         * ノードのラベルを更新
         */
        updateNodeLabel: (nodeId: string, newLabel: string) => {
          const { currentSession } = get();
          if (!currentSession) return;

          const updatedNodes = currentSession.nodes.map(node =>
            node.id === nodeId
              ? {
                  ...node,
                  data: {
                    ...node.data,
                    label: newLabel,
                    isEditing: false,
                    isEdited: true
                  }
                }
              : node
          );

          const newSessionState = {
            ...currentSession,
            nodes: updatedNodes
          };

          const sessionWithHistory = addToHistory(newSessionState, '編集');

          set({
            currentSession: sessionWithHistory
          });
        },

        /**
         * プライバシー保護の切り替え
         */
        togglePrivacyProtection: () => {
          set((state) => ({
            privacyProtectionEnabled: !state.privacyProtectionEnabled,
          }));
        },

        /**
         * レイアウトモードの切り替え
         */
        toggleLayoutMode: () => {
          const { currentSession, layoutMode } = get();
          const newMode: LayoutMode = layoutMode === 'centered' ? 'hierarchical' : 'centered';

          if (currentSession && currentSession.nodes.length > 0) {
            const repositionedNodes = applyLayout(currentSession.nodes, newMode);

            set({
              layoutMode: newMode,
              currentSession: {
                ...currentSession,
                nodes: repositionedNodes
              }
            });
          } else {
            set({ layoutMode: newMode });
          }
        },

        /**
         * 末端指定の切り替え
         */
        toggleTerminalNode: (nodeId: string) => {
          const { currentSession } = get();
          if (!currentSession) return;

          const updatedNodes = currentSession.nodes.map(node => {
            if (node.id === nodeId) {
              const newIsTerminal = !node.data.isTerminal;
              return {
                ...node,
                data: {
                  ...node.data,
                  isTerminal: newIsTerminal,
                  hasCountermeasure: newIsTerminal ? node.data.hasCountermeasure : false,
                }
              };
            }
            return node;
          });

          set({
            currentSession: {
              ...currentSession,
              nodes: updatedNodes
            }
          });
        },

        /**
         * ノードの対策生成フラグを設定
         */
        setNodeCountermeasureFlag: (nodeId: string, hasCountermeasure: boolean) => {
          const { currentSession } = get();
          if (!currentSession) return;

          const updatedNodes = currentSession.nodes.map(node =>
            node.id === nodeId
              ? { ...node, data: { ...node.data, hasCountermeasure } }
              : node
          );

          const newSessionState = {
            ...currentSession,
            nodes: updatedNodes
          };

          const sessionWithHistory = addToHistory(newSessionState, '対策生成');

          set({
            currentSession: sessionWithHistory
          });
        },

        /**
         * 自動生成
         */
        autoGenerate: async () => {
          const { currentSession } = get();
          if (!currentSession) return;

          set({ isLoading: true, error: null });

          try {
            const depthLimit = 5;

            const expandableNodes = currentSession.nodes.filter(node =>
              !node.data.isTerminal &&
              !node.data.isExpanded &&
              node.data.depth < depthLimit &&
              (node.data.childCount || 0) < 3
            );

            if (expandableNodes.length === 0) {
              set({ error: i18n.t('error.expandable_nodes_none', { ns: 'common' }) });
              return;
            }

            const targetNode = expandableNodes.reduce((prev, curr) =>
              prev.data.depth < curr.data.depth ? prev : curr
            );

            await get().expandNode(targetNode.id);

            setTimeout(async () => {
              const { currentCandidates } = get();
              if (currentCandidates.length > 0) {
                get().addNodesFromCandidates([currentCandidates[0].id]);

                if (targetNode.data.depth < 4) {
                  setTimeout(() => {
                    get().autoGenerate();
                  }, 1000);
                }
              }
            }, 500);

          } catch (error) {
            set({
              error: error instanceof Error ? error.message : i18n.t('error.auto_generation_error', { ns: 'common' }),
              isLoading: false
            });
          } finally {
            set({ isLoading: false });
          }
        },

        /**
         * Undo
         */
        undo: () => {
          const { currentSession } = get();
          if (!currentSession || !currentSession.history || currentSession.historyIndex === undefined) return;

          const newIndex = currentSession.historyIndex - 1;
          if (newIndex < 0 || newIndex >= currentSession.history.length) return;

          const historyEntry = currentSession.history[newIndex];

          set({
            currentSession: {
              ...currentSession,
              nodes: historyEntry.nodes,
              edges: historyEntry.edges,
              historyIndex: newIndex
            }
          });
        },

        /**
         * Redo
         */
        redo: () => {
          const { currentSession } = get();
          if (!currentSession || !currentSession.history || currentSession.historyIndex === undefined) return;

          const newIndex = currentSession.historyIndex + 1;
          if (newIndex >= currentSession.history.length) return;

          const historyEntry = currentSession.history[newIndex];

          const currentCountermeasureFlags = new Map<string, boolean>();
          currentSession.nodes.forEach(node => {
            if (node.data.hasCountermeasure) {
              currentCountermeasureFlags.set(node.id, true);
            }
          });

          const restoredNodes = historyEntry.nodes.map(node => {
            const hasCountermeasure = currentCountermeasureFlags.has(node.id);
            if (hasCountermeasure && !node.data.hasCountermeasure) {
              return {
                ...node,
                data: {
                  ...node.data,
                  hasCountermeasure: true
                }
              };
            }
            return node;
          });

          set({
            currentSession: {
              ...currentSession,
              nodes: restoredNodes,
              edges: historyEntry.edges,
              historyIndex: newIndex
            }
          });
        },

        /**
         * 分析を完了
         */
        completeAnalysis: () => {
          const { currentSession } = get();
          if (!currentSession) return;

          const parentNodeIds = new Set<string>();
          currentSession.edges.forEach(edge => {
            parentNodeIds.add(edge.source);
          });

          const leafNodes = currentSession.nodes.filter(node => !parentNodeIds.has(node.id));

          const maxDepth = Math.max(...currentSession.nodes.map(node => node.data.depth));
          const deepestNodes = currentSession.nodes.filter(n => n.data.depth === maxDepth);
          const rootCause = deepestNodes
            .map(n => n.data.label)
            .join('、');

          const updatedNodes = currentSession.nodes.map(node => {
            if (leafNodes.some(ln => ln.id === node.id)) {
              return {
                ...node,
                data: {
                  ...node.data,
                  isTerminal: true,
                }
              };
            }
            return node;
          });

          set({
            currentSession: {
              ...currentSession,
              nodes: updatedNodes,
              rootCause,
              isCompleted: true,
            }
          });
        },

        /**
         * 分析をリセット
         */
        resetAnalysis: () => {
          set({
            currentSession: null,
            currentCandidates: [],
            error: null,
            isLoading: false,
          });
        },

        /**
         * セッションを保存
         */
        saveSession: async (showAlert = false) => {
          const { currentSession } = get();
          if (!currentSession) return;

          try {
            const localforage = (await import('localforage')).default;

            await localforage.setItem(currentSession.id, {
              ...currentSession,
              lastSavedAt: new Date().toISOString()
            });

            const history = (await localforage.getItem<string[]>('sessionHistory')) || [];
            if (!history.includes(currentSession.id)) {
              history.unshift(currentSession.id);
              await localforage.setItem('sessionHistory', history.slice(0, 20));
            }

            await localforage.setItem('lastSessionId', currentSession.id);

            const savedData = createSavedAnalysisFromSession(
              currentSession,
              undefined,
              false
            );
            saveAnalysis(savedData);

            if (showAlert) {
              const saveCompleteMessage = i18n.t('save_complete_message', {
                sessionId: currentSession.id,
                ns: 'common'
              });
              alert(saveCompleteMessage);
            }
          } catch (error) {
            logger.error('セッション保存エラー', 'AnalysisStore', { error });
            set({ error: i18n.t('error.session_save_failed', { ns: 'common' }) });
          }
        },

        /**
         * セッションを読み込み
         */
        loadSession: async (sessionId: string) => {
          try {
            set({ isLoading: true });

            const { getAnalysisById } = await import('@/lib/analysisStorage');
            const savedAnalysis = getAnalysisById(sessionId);

            if (savedAnalysis && savedAnalysis.session) {
              set({
                currentSession: savedAnalysis.session,
                isLoading: false
              });
              return;
            }

            const localforage = (await import('localforage')).default;
            const session = await localforage.getItem<AnalysisSession>(sessionId);

            if (session) {
              set({
                currentSession: session,
                isLoading: false
              });
            } else {
              throw new Error(i18n.t('error.session_not_found', { ns: 'common' }));
            }
          } catch (error) {
            set({
              error: error instanceof Error ? error.message : i18n.t('error.load_error', { ns: 'common' }),
              isLoading: false
            });
          }
        },

        /**
         * すべてのデータをクリア
         */
        clearAllData: () => {
          set({
            currentSession: null,
            currentCandidates: [],
            error: null,
            isLoading: false,
          });
        },

        /**
         * 自動分析結果のWhyTreeを設定
         */
        setWhyTree: (whyTree: any) => {
          const session = get().currentSession;
          if (!session) return;

          const { nodes, edges } = convertWhyTreeToNodes(whyTree, session.id);

          const { layoutMode } = get();
          const optimizedNodes = applyLayout(nodes, layoutMode);

          const maxDepth = nodes.length > 0
            ? Math.max(...nodes.map(n => n.data.depth))
            : 0;

          const updatedSession = {
            ...session,
            nodes: optimizedNodes,
            edges,
            completedDepth: maxDepth,
            isCompleted: false,
          };

          const sessionWithHistory = addToHistory(updatedSession, '自動分析ツリー設定');

          set({
            currentSession: sessionWithHistory,
            isLoading: false,
            error: null,
          });

          const savedData = createSavedAnalysisFromSession(
            sessionWithHistory,
            undefined,
            true
          );
          saveAnalysis(savedData);
        },

        /**
         * 自動分析結果の対策を設定
         */
        setCountermeasures: (countermeasures: any[]) => {
          const session = get().currentSession;
          if (!session) return;

          const countermeasuresByLevel = new Map();
          countermeasures.forEach(cm => {
            if (cm.nodeLevel) {
              countermeasuresByLevel.set(cm.nodeLevel, cm);
            }
          });

          const updatedNodes = session.nodes.map(node => {
            if (node.data.isTerminal) {
              const matchingCountermeasure = countermeasuresByLevel.get(node.data.depth);
              if (matchingCountermeasure || node.data.countermeasures) {
                const countermeasureData = matchingCountermeasure || node.data.countermeasures;
                if (countermeasureData && typeof window !== 'undefined') {
                  window.dispatchEvent(new CustomEvent('storeCountermeasure', {
                    detail: {
                      nodeId: node.id,
                      countermeasures: countermeasureData
                    }
                  }));
                }

                return {
                  ...node,
                  data: {
                    ...node.data,
                    hasCountermeasure: true,
                    countermeasures: countermeasureData
                  }
                };
              }
            }
            return node;
          });

          const updatedSession = {
            ...session,
            nodes: updatedNodes,
            metadata: {
              countermeasures
            }
          };

          set({
            currentSession: updatedSession
          });
        },
      }),
      { name: 'analysis-store-v2' }
    )
  )
);
