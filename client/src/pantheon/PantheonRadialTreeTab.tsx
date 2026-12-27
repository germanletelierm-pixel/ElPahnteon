import {
  canUnlockGodNode,
  findSupremeSkillById,
  PANTHEON_GOD_MAX_TREE_LEVEL,
  PANTHEON_GOD_ORDER,
  PANTHEON_GOD_PORTRAIT_PATHS,
  PANTHEON_GOD_SECTOR_ANGLES_DEG,
  PANTHEON_GODS_CATALOG,
  PANTHEON_DIVINE_AURAS,
  PANTHEON_MAX_GODS_PER_BRUTE,
  PANTHEON_SUPREME_SKILLS,
  PantheonGodNodeDefinition,
  PantheonGodsStateResponse,
  resolveUnlockedGodNodeIds,
} from '@labrute/core';
import type { GodName } from '@labrute/prisma';
import {
  Add, AutoAwesome, CheckCircle, Lock, PanTool, Remove,
} from '@mui/icons-material';
import {
  Box, Button, Chip, LinearProgress, Stack, Typography,
} from '@mui/material';
import React, {
  useCallback, useMemo, useRef, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { PantheonGodSeal } from './PantheonGodEmblems';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';

const CANVAS_SIZE = 1660;
const CENTER = CANVAS_SIZE / 2;
const CENTER_RING_RADIUS = 102;
const TREE_INNER_RADIUS = 148;
const TREE_SPAN = 450;
const PORTRAIT_RADIUS = 716;

const MIN_ZOOM = 0.42;
const MAX_ZOOM = 2.0;

const degToRad = (deg: number) => (deg * Math.PI) / 180;

const getNodePosition = (god: GodName, node: PantheonGodNodeDefinition) => {
  const sectorAngle = PANTHEON_GOD_SECTOR_ANGLES_DEG[god];
  const angleRad = degToRad(sectorAngle + node.angleOffsetDeg);
  const norm = Math.max(0, Math.min(1, (node.radiusNorm - 0.30) / 0.66));
  const radius = TREE_INNER_RADIUS + (norm * TREE_SPAN);

  return {
    x: CENTER + (Math.cos(angleRad) * radius),
    y: CENTER + (Math.sin(angleRad) * radius),
  };
};

const getPortraitPosition = (god: GodName) => {
  const angleRad = degToRad(PANTHEON_GOD_SECTOR_ANGLES_DEG[god]);

  return {
    x: CENTER + (Math.cos(angleRad) * PORTRAIT_RADIUS),
    y: CENTER + (Math.sin(angleRad) * PORTRAIT_RADIUS),
  };
};

const PARCHMENT_TOOLTIP_PROPS = {
  tooltip: {
    sx: {
      bgcolor: PANTHEON_COLORS.parchment,
      color: PANTHEON_COLORS.textPrimary,
      border: `2px solid ${PANTHEON_COLORS.wood}`,
      boxShadow: '0 8px 22px rgba(0, 0, 0, 0.55)',
      p: 1.25,
      maxWidth: 290,
      borderRadius: 1.5,
    },
  },
  arrow: {
    sx: {
      color: PANTHEON_COLORS.wood,
    },
  },
};

type HoverCardState =
  | {
    kind: 'node';
    god: GodName;
    nodeId: string;
  }
  | {
    kind: 'god';
    god: GodName;
  }
  | null;

type PantheonRadialTreeTabProps = {
  state: PantheonGodsStateResponse;
  localeKey: 'es' | 'en';
  isOwner: boolean;
  busy: boolean;
  onSelectGod: (god: GodName) => void;
  onUpgradeNode: (nodeId: string) => void;
  onChooseSupreme: (supremeSkillId: string) => void;
};

export const PantheonRadialTreeTab = ({
  state,
  localeKey,
  isOwner,
  busy,
  onSelectGod,
  onUpgradeNode,
  onChooseSupreme,
}: PantheonRadialTreeTabProps) => {
  const { t } = useTranslation();
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const [zoom, setZoom] = useState(0.58);

  const [pan, setPan] = useState({
    x: 0,
    y: 0,
  });

  const [showSupremePanel, setShowSupremePanel] = useState(false);
  const [hoverCard, setHoverCard] = useState<HoverCardState>(null);

  const [selectedGod, setSelectedGod] = useState<GodName>(
    () => (state.activeGod ?? 'zeus'),
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(() => {
    const god = state.activeGod ?? 'zeus';
    const row = state.progress.find((entry) => entry.god === god);
    const unlocked = resolveUnlockedGodNodeIds(god, row?.level ?? 0, row?.unlockedNodeIds);
    const def = PANTHEON_GODS_CATALOG[god];
    const nextNode = def.nodes.find((n) => !unlocked.includes(n.id));

    return nextNode?.id ?? def.nodes[def.nodes.length - 1]?.id ?? null;
  });

  const unlockedByGod = useMemo(() => {
    const map = {} as Record<GodName, Set<string>>;

    for (const god of PANTHEON_GOD_ORDER) {
      const row = state.progress.find((entry) => entry.god === god);
      const ids = resolveUnlockedGodNodeIds(god, row?.level ?? 0, row?.unlockedNodeIds);

      map[god] = new Set(ids);
    }

    return map;
  }, [state.progress]);

  const progressMap = useMemo(() => {
    const map = {} as Record<GodName, number>;

    for (const god of PANTHEON_GOD_ORDER) {
      const row = state.progress.find((entry) => entry.god === god);

      map[god] = row?.level ?? 0;
    }

    return map;
  }, [state.progress]);

  const selectedGodDef = PANTHEON_GODS_CATALOG[selectedGod];
  const selectedGodLevel = progressMap[selectedGod];
  const selectedGodUnlocked = unlockedByGod[selectedGod];

  const selectedNode = useMemo(() => (
    selectedGodDef.nodes.find((entry) => entry.id === selectedNodeId)
    ?? selectedGodDef.nodes[0]
    ?? null
  ), [selectedGodDef.nodes, selectedNodeId]);

  const startedGods = useMemo(
    () => state.progress.filter((entry) => entry.level > 0).map((entry) => entry.god),
    [state.progress],
  );

  const completedGods = useMemo(
    () => new Set(
      state.progress
        .filter((entry) => entry.level >= PANTHEON_GOD_MAX_TREE_LEVEL)
        .map((entry) => entry.god),
    ),
    [state.progress],
  );

  const atTwoGodCap = startedGods.length >= PANTHEON_MAX_GODS_PER_BRUTE;

  const isGodBlockedByCap = useCallback(
    (god: GodName) => atTwoGodCap && !startedGods.includes(god),
    [atTwoGodCap, startedGods],
  );

  const canSelectSelectedGod = isOwner
    && state.unlocked
    && state.activeGod !== selectedGod
    && !state.hasIncompleteActiveGod
    && !isGodBlockedByCap(selectedGod)
    && selectedGodLevel < PANTHEON_GOD_MAX_TREE_LEVEL;

  const selectedNodeCheck = useMemo(() => {
    if (!selectedNode) {
      return {
        ok: false,
        reason: '',
      };
    }

    return canUnlockGodNode(
      selectedGod,
      Array.from(selectedGodUnlocked),
      selectedNode.id,
    );
  }, [selectedGod, selectedGodUnlocked, selectedNode]);

  const canUpgradeSelectedNode = isOwner
    && state.unlocked
    && state.activeGod === selectedGod
    && state.availableDivinePoints > 0
    && selectedNodeCheck.ok;

  const handleWheel = useCallback((event: React.WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.12 : -0.12;

    setZoom((prev) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((prev + delta).toFixed(2)))));
  }, []);

  const handlePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement;

    if (target.closest('[data-radial-interactive="true"]')) {
      return;
    }

    dragStateRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }, [pan.x, pan.y]);

  const handlePointerMove = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) {
      return;
    }

    setPan({
      x: dragStateRef.current.originX + (event.clientX - dragStateRef.current.startX),
      y: dragStateRef.current.originY + (event.clientY - dragStateRef.current.startY),
    });
  }, []);

  const handlePointerUp = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) {
      return;
    }

    dragStateRef.current.active = false;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const resetView = useCallback(() => {
    setZoom(0.58);
    setPan({
      x: 0,
      y: 0,
    });
  }, []);

  const focusGod = useCallback((god: GodName) => {
    setSelectedGod(god);
    setShowSupremePanel(false);
    const def = PANTHEON_GODS_CATALOG[god];
    const unlocked = unlockedByGod[god];

    const firstAvailable = def.nodes.find(
      (n) => canUnlockGodNode(god, Array.from(unlocked), n.id).ok,
    );

    setSelectedNodeId(
      firstAvailable?.id ?? def.nodes[def.nodes.length - 1]?.id ?? null,
    );
  }, [unlockedByGod]);

  const promptSecondGod = isOwner
    && state.unlocked
    && completedGods.size === 1
    && !state.hasIncompleteActiveGod
    && state.availableDivinePoints > 0;

  React.useEffect(() => {
    const def = PANTHEON_GODS_CATALOG[selectedGod];
    const unlocked = unlockedByGod[selectedGod];

    if (selectedNodeId && !unlocked.has(selectedNodeId)) {
      const stillValid = def.nodes.some((n) => n.id === selectedNodeId);

      if (stillValid) {
        return;
      }
    }

    const nextAvailable = def.nodes.find(
      (n) => canUnlockGodNode(selectedGod, Array.from(unlocked), n.id).ok,
    );

    if (nextAvailable && nextAvailable.id !== selectedNodeId) {
      setSelectedNodeId(nextAvailable.id);
    }
  }, [selectedGod, selectedNodeId, unlockedByGod]);

  const activeSupreme = findSupremeSkillById(state.supremeSkill);

  const selectedNodePct = Math.round(
    (selectedGodLevel / PANTHEON_GOD_MAX_TREE_LEVEL) * 100,
  );

  return (
    <Box
      sx={{
        position: 'relative',
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        bgcolor: '#231C16',
      }}
    >
      {/* Interactive Stone Temple Radial Viewport */}
      <Box
        ref={viewportRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        sx={{
          position: 'relative',
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
          cursor: 'grab',
          userSelect: 'none',
          touchAction: 'none',
          backgroundImage: 'radial-gradient(circle at center, #3E3328 0%, #2D251E 54%, #1B1510 100%)',
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: CANVAS_SIZE,
            height: CANVAS_SIZE,
            transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            willChange: 'transform',
          }}
        >
          {/* Decorative concentric stone & bronze temple SVG layer */}
          <svg
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            viewBox={`0 0 ${CANVAS_SIZE} ${CANVAS_SIZE}`}
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
            }}
          >
            <defs>
              {PANTHEON_GOD_ORDER.map((god) => (
                <filter
                  key={`glow-${god}`}
                  id={`edge-glow-${god}`}
                  x="-40%"
                  y="-40%"
                  width="180%"
                  height="180%"
                >
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              ))}
            </defs>

            {/* Concentric stone arena rings */}
            <circle
              cx={CENTER}
              cy={CENTER}
              r={796}
              fill="#2B231C"
              stroke="#7A5C38"
              strokeWidth={10}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={758}
              fill="#332921"
              stroke="#5A4329"
              strokeWidth={3}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={598}
              fill="none"
              stroke="#7A5C38"
              strokeWidth={2.5}
              strokeOpacity={0.5}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={392}
              fill="none"
              stroke="#7A5C38"
              strokeWidth={2.5}
              strokeOpacity={0.55}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={152}
              fill="none"
              stroke="#7A5C38"
              strokeWidth={3}
              strokeOpacity={0.65}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={CENTER_RING_RADIUS + 10}
              fill="#261E16"
              stroke="#B8860B"
              strokeWidth={4}
            />

            {/* Radial stone sector dividers */}
            {PANTHEON_GOD_ORDER.map((god) => {
              const angle = degToRad(PANTHEON_GOD_SECTOR_ANGLES_DEG[god] + 25.714);
              const x1 = CENTER + (Math.cos(angle) * (CENTER_RING_RADIUS + 14));
              const y1 = CENTER + (Math.sin(angle) * (CENTER_RING_RADIUS + 14));
              const x2 = CENTER + (Math.cos(angle) * 754);
              const y2 = CENTER + (Math.sin(angle) * 754);

              return (
                <line
                  key={`div-${god}`}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#5A4329"
                  strokeWidth={2}
                  strokeOpacity={0.45}
                />
              );
            })}

            {/* Edges connecting center ring -> nodes -> outer portraits */}
            {PANTHEON_GOD_ORDER.map((god) => {
              const def = PANTHEON_GODS_CATALOG[god];
              const unlocked = unlockedByGod[god];
              const isGodActive = state.activeGod === god;
              const nodeById = new Map(def.nodes.map((n) => [n.id, n]));
              const portraitPos = getPortraitPosition(god);
              const apexNode = def.nodes[def.nodes.length - 1];

              return (
                <g key={`edges-${god}`}>
                  {def.nodes.map((node) => {
                    const targetPos = getNodePosition(god, node);
                    const targetUnlocked = unlocked.has(node.id);

                    if (node.edges.length === 0) {
                      const angle = degToRad(
                        PANTHEON_GOD_SECTOR_ANGLES_DEG[god] + (node.angleOffsetDeg * 0.65),
                      );

                      const startX = CENTER + (Math.cos(angle) * (CENTER_RING_RADIUS + 4));
                      const startY = CENTER + (Math.sin(angle) * (CENTER_RING_RADIUS + 4));

                      const stroke = targetUnlocked ? def.accentColor : '#534230';
                      const width = targetUnlocked ? 4.5 : 2.25;
                      const opacity = targetUnlocked ? 0.96 : 0.52;

                      return (
                        <line
                          key={`edge-root-${node.id}`}
                          x1={startX}
                          y1={startY}
                          x2={targetPos.x}
                          y2={targetPos.y}
                          stroke={stroke}
                          strokeWidth={width}
                          strokeOpacity={opacity}
                          filter={targetUnlocked ? `url(#edge-glow-${god})` : undefined}
                        />
                      );
                    }

                    return node.edges.map((parentId) => {
                      const parentNode = nodeById.get(parentId);

                      if (!parentNode) {
                        return null;
                      }

                      const parentPos = getNodePosition(god, parentNode);
                      const bothUnlocked = targetUnlocked && unlocked.has(parentId);

                      const nextAvail = !targetUnlocked
                        && isGodActive
                        && state.availableDivinePoints > 0
                        && unlocked.has(parentId);

                      let stroke = '#534230';
                      let width = 2.25;
                      let opacity = 0.52;

                      if (bothUnlocked) {
                        stroke = def.accentColor;
                        width = 4.5;
                        opacity = 0.96;
                      } else if (nextAvail) {
                        stroke = '#FFD54F';
                        width = 2.75;
                        opacity = 0.78;
                      }

                      return (
                        <line
                          key={`edge-${parentId}-${node.id}`}
                          x1={parentPos.x}
                          y1={parentPos.y}
                          x2={targetPos.x}
                          y2={targetPos.y}
                          stroke={stroke}
                          strokeWidth={width}
                          strokeOpacity={opacity}
                          filter={bothUnlocked ? `url(#edge-glow-${god})` : undefined}
                        />
                      );
                    });
                  })}

                  {/* Link apex milestone m20 to deity portrait */}
                  {apexNode && (
                    <line
                      x1={getNodePosition(god, apexNode).x}
                      y1={getNodePosition(god, apexNode).y}
                      x2={portraitPos.x}
                      y2={portraitPos.y}
                      stroke={unlocked.has(apexNode.id) ? '#FFD54F' : '#634F3A'}
                      strokeWidth={unlocked.has(apexNode.id) ? 5 : 2.5}
                      strokeOpacity={unlocked.has(apexNode.id) ? 0.95 : 0.6}
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {/* Center Warrior Medallion (opens Supreme / God State panel) */}
          <Box
            data-radial-interactive="true"
            role="button"
            aria-label={String(t('pantheon.gods.tabSupreme'))}
            title={String(t('pantheon.gods.tabSupreme'))}
            onClick={() => setShowSupremePanel((prev) => !prev)}
            sx={{
              position: 'absolute',
              left: CENTER - CENTER_RING_RADIUS,
              top: CENTER - CENTER_RING_RADIUS,
              width: CENTER_RING_RADIUS * 2,
              height: CENTER_RING_RADIUS * 2,
              borderRadius: '50%',
              border: state.isGodState && !state.isFallenGod
                ? '5px solid #FFD700'
                : '4px solid #A47C48',
              boxShadow: state.isGodState && !state.isFallenGod
                ? '0 0 36px rgba(255, 215, 0, 0.7)'
                : '0 8px 24px rgba(0, 0, 0, 0.65)',
              cursor: 'pointer',
              overflow: 'hidden',
              transition: 'transform 160ms ease',
              '&:hover': { transform: 'scale(1.04)' },
            }}
          >
            <Box
              component="img"
              src="/images/pantheon/center_warrior.png"
              alt={String(t('pantheon.hub.centerTitle'))}
              draggable={false}
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          </Box>

          {/* Interactive Tree Nodes across all 7 Gods */}
          {PANTHEON_GOD_ORDER.map((god) => {
            const def = PANTHEON_GODS_CATALOG[god];
            const unlocked = unlockedByGod[god];
            const isGodActive = state.activeGod === god;

            return def.nodes.map((node) => {
              const pos = getNodePosition(god, node);
              const isUnlocked = unlocked.has(node.id);
              const isSelected = selectedGod === god && selectedNode?.id === node.id;

              const unlockCheck = isGodActive && state.availableDivinePoints > 0
                ? canUnlockGodNode(god, Array.from(unlocked), node.id)
                : { ok: false };

              const isMilestone = node.kind === 'blue'
                || node.kind === 'red'
                || node.kind === 'gold';

              let size = 22;

              if (node.kind === 'notable') {
                size = 28;
              } else if (node.kind === 'blue' || node.kind === 'red') {
                size = 44;
              } else if (node.kind === 'gold') {
                size = 50;
              }

              let sealTier: 'blue' | 'red' | 'gold' = 'blue';

              if (node.kind === 'gold') {
                sealTier = 'gold';
              } else if (node.kind === 'red') {
                sealTier = 'red';
              }

              const socketBg = isUnlocked
                ? `radial-gradient(circle at 35% 30%, #FFFFFF 0%, ${def.accentColor} 38%, ${def.color} 88%)`
                : 'radial-gradient(circle at 35% 30%, #3A2F25 0%, #241C16 70%, #16100C 100%)';

              let socketBorder = '#5A4632';

              if (isSelected) {
                socketBorder = '#FFFFFF';
              } else if (isUnlocked) {
                socketBorder = def.accentColor;
              } else if (unlockCheck.ok) {
                socketBorder = '#FFD54F';
              }

              let nodeBoxShadow = 'inset 0 2px 5px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.5)';

              if (isMilestone) {
                nodeBoxShadow = isSelected ? '0 0 16px #FFD54F' : 'none';
              } else if (isUnlocked) {
                nodeBoxShadow = `0 0 12px ${def.accentColor}, inset 0 1px 4px rgba(255,255,255,0.65)`;
              } else if (unlockCheck.ok) {
                nodeBoxShadow = '0 0 10px rgba(255,213,79,0.7), inset 0 2px 4px rgba(0,0,0,0.6)';
              }

              return (
                <Box
                  key={node.id}
                  data-radial-interactive="true"
                  onMouseEnter={() => setHoverCard((prev) => (
                    prev?.kind === 'node' && prev.god === god && prev.nodeId === node.id
                      ? prev
                      : {
                        kind: 'node',
                        god,
                        nodeId: node.id,
                      }
                  ))}
                  onMouseLeave={() => setHoverCard(null)}
                  onClick={() => {
                    setSelectedGod(god);
                    setSelectedNodeId(node.id);
                    setShowSupremePanel(false);

                    if (isOwner && !busy && unlockCheck.ok) {
                      onUpgradeNode(node.id);
                    }
                  }}
                  sx={{
                    position: 'absolute',
                    left: pos.x - (size / 2),
                    top: pos.y - (size / 2),
                    width: size,
                    height: size,
                    borderRadius: isMilestone ? '10px' : '50%',
                    background: isMilestone ? 'transparent' : socketBg,
                    border: isMilestone ? 'none' : `${node.kind === 'notable' ? 3 : 2.5}px solid ${socketBorder}`,
                    boxShadow: nodeBoxShadow,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    transition: 'transform 120ms ease, box-shadow 120ms ease',
                    ...(unlockCheck.ok && !isUnlocked ? {
                      animation: 'pantheonSocketPulse 1.6s ease-in-out infinite',
                      '@keyframes pantheonSocketPulse': {
                        '0%': { transform: 'scale(1)' },
                        '50%': { transform: 'scale(1.1)' },
                        '100%': { transform: 'scale(1)' },
                      },
                    } : {}),
                    '&:hover': {
                      transform: 'scale(1.14)',
                      zIndex: 7,
                    },
                    zIndex: isSelected ? 6 : 3,
                  }}
                >
                  {isMilestone && (
                    <PantheonGodSeal
                      god={god}
                      tier={sealTier}
                      unlocked={isUnlocked}
                      size={size}
                    />
                  )}
                  {!isUnlocked && !unlockCheck.ok && isMilestone && (
                    <Lock
                      sx={{
                        position: 'absolute',
                        right: -5,
                        bottom: -5,
                        fontSize: 15,
                        bgcolor: '#231C16',
                        color: '#C7B8A1',
                        borderRadius: '50%',
                        p: '1px',
                        border: '1px solid #7A5C38',
                      }}
                    />
                  )}
                </Box>
              );
            });
          })}

          {/* 7 Outer Deity Portraits with Translated Parchment Ribbons */}
          {PANTHEON_GOD_ORDER.map((god) => {
            const def = PANTHEON_GODS_CATALOG[god];
            const pos = getPortraitPosition(god);
            const lvl = progressMap[god];
            const completed = lvl >= PANTHEON_GOD_MAX_TREE_LEVEL;
            const active = state.activeGod === god;
            const isSelected = selectedGod === god;
            const portraitSize = 112;
            const blockedByCap = isGodBlockedByCap(god);
            const eligibleForSecondGod = promptSecondGod && !completed && !blockedByCap;
            let portraitGlow = 'drop-shadow(0 6px 14px rgba(0,0,0,0.7))';

            if (completed) {
              portraitGlow = 'drop-shadow(0 0 14px rgba(255,215,0,0.85)) drop-shadow(0 6px 12px rgba(0,0,0,0.7))';
            } else if (eligibleForSecondGod) {
              portraitGlow = 'drop-shadow(0 0 18px rgba(255,215,0,0.95)) drop-shadow(0 6px 12px rgba(0,0,0,0.7))';
            } else if (active || isSelected) {
              portraitGlow = `drop-shadow(0 0 12px ${def.accentColor}) drop-shadow(0 6px 12px rgba(0,0,0,0.7))`;
            } else if (blockedByCap) {
              portraitGlow = 'grayscale(0.65) brightness(0.75) drop-shadow(0 6px 12px rgba(0,0,0,0.7))';
            }

            return (
              <Box
                key={`portrait-${god}`}
                data-radial-interactive="true"
                onMouseEnter={() => setHoverCard((prev) => (
                  prev?.kind === 'god' && prev.god === god
                    ? prev
                    : {
                      kind: 'god',
                      god,
                    }
                ))}
                onMouseLeave={() => setHoverCard(null)}
                onClick={() => focusGod(god)}
                sx={{
                  position: 'absolute',
                  left: pos.x - (portraitSize / 2),
                  top: pos.y - (portraitSize / 2),
                  width: portraitSize,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  overflow: 'visible',
                  cursor: 'pointer',
                  zIndex: isSelected ? 8 : 4,
                  transition: 'transform 140ms ease',
                  ...(eligibleForSecondGod ? {
                    animation: 'pantheonSecondGodPulse 1.7s ease-in-out infinite',
                    '@keyframes pantheonSecondGodPulse': {
                      '0%': { transform: 'scale(1)' },
                      '50%': { transform: 'scale(1.06)' },
                      '100%': { transform: 'scale(1)' },
                    },
                  } : {}),
                  '&:hover': { transform: 'scale(1.07)' },
                }}
              >
                <Box
                  component="img"
                  src={PANTHEON_GOD_PORTRAIT_PATHS[god]}
                  alt={def.name[localeKey]}
                  draggable={false}
                  sx={{
                    width: portraitSize,
                    height: portraitSize,
                    objectFit: 'contain',
                    overflow: 'visible',
                    filter: portraitGlow,
                  }}
                />
                <Box
                  sx={{
                    mt: -1.75,
                    px: 1.5,
                    py: 0.25,
                    bgcolor: PANTHEON_COLORS.parchment,
                    border: `2px solid ${PANTHEON_COLORS.wood}`,
                    borderRadius: 1,
                    boxShadow: '0 3px 8px rgba(0,0,0,0.5)',
                    textAlign: 'center',
                  }}
                >
                  <Typography sx={{
                    color: PANTHEON_COLORS.textPrimary,
                    fontWeight: 900,
                    fontSize: 12,
                    letterSpacing: 0.5,
                    textTransform: 'uppercase',
                    lineHeight: 1.15,
                  }}>
                    {def.name[localeKey]}
                  </Typography>
                  <Typography sx={{
                    color: blockedByCap ? '#8B1E1E' : PANTHEON_COLORS.textSecondary,
                    fontWeight: 800,
                    fontSize: 10,
                    lineHeight: 1.1,
                  }}>
                    {`${lvl}/${PANTHEON_GOD_MAX_TREE_LEVEL}`}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>

        {/* Floating Zoom & Pan Controls (bottom-right) */}
        <Stack
          data-radial-interactive="true"
          spacing={0.75}
          sx={{
            position: 'absolute',
            right: 16,
            bottom: 16,
            zIndex: 12,
          }}
        >
          <Button
            size="small"
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, Number((z + 0.15).toFixed(2))))}
            sx={{
              minWidth: 38,
              height: 38,
              p: 0,
              bgcolor: PANTHEON_COLORS.parchment,
              color: PANTHEON_COLORS.textPrimary,
              border: `2px solid ${PANTHEON_COLORS.wood}`,
              borderBottom: `3px solid ${PANTHEON_COLORS.woodDark}`,
              '&:hover': { bgcolor: PANTHEON_COLORS.slotEmpty },
            }}
          >
            <Add />
          </Button>
          <Button
            size="small"
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, Number((z - 0.15).toFixed(2))))}
            sx={{
              minWidth: 38,
              height: 38,
              p: 0,
              bgcolor: PANTHEON_COLORS.parchment,
              color: PANTHEON_COLORS.textPrimary,
              border: `2px solid ${PANTHEON_COLORS.wood}`,
              borderBottom: `3px solid ${PANTHEON_COLORS.woodDark}`,
              '&:hover': { bgcolor: PANTHEON_COLORS.slotEmpty },
            }}
          >
            <Remove />
          </Button>
          <Button
            size="small"
            aria-label={String(t('pantheon.hub.centerTitle'))}
            title={String(t('pantheon.hub.centerTitle'))}
            onClick={resetView}
            sx={{
              minWidth: 38,
              height: 38,
              p: 0,
              bgcolor: PANTHEON_COLORS.slotBg,
              color: PANTHEON_COLORS.textPrimary,
              border: `2px solid ${PANTHEON_COLORS.wood}`,
              borderBottom: `3px solid ${PANTHEON_COLORS.woodDark}`,
              '&:hover': { bgcolor: PANTHEON_COLORS.parchment },
            }}
          >
            <PanTool sx={{ fontSize: 18 }} />
          </Button>
        </Stack>

        {/* Prompt Banner when 1st God is completed at 20/20 */}
        {promptSecondGod && (
          <Box
            data-radial-interactive="true"
            sx={{
              position: 'absolute',
              top: 14,
              right: 14,
              zIndex: 14,
              px: 1.5,
              py: 0.9,
              borderRadius: 1.5,
              bgcolor: '#3E2723',
              border: '2px solid #FFD54F',
              boxShadow: '0 0 16px rgba(255, 213, 79, 0.45)',
              maxWidth: 320,
            }}
          >
            <Typography sx={{
              color: '#FFD54F',
              fontWeight: 900,
              fontSize: 12.5,
              lineHeight: 1.3,
            }}>
              {t('pantheon.gods.chooseSecondGodBanner')}
            </Typography>
          </Box>
        )}

        {/* Single Lightweight Parchment Hover Card (avoids 147 Popper instances inside zoom) */}
        {hoverCard && (() => {
          const hoveredDef = PANTHEON_GODS_CATALOG[hoverCard.god];

          if (hoverCard.kind === 'node') {
            const hoveredNode = hoveredDef.nodes.find((entry) => entry.id === hoverCard.nodeId);

            if (!hoveredNode) {
              return null;
            }

            return (
              <Box
                sx={{
                  ...PARCHMENT_TOOLTIP_PROPS.tooltip.sx,
                  position: 'absolute',
                  top: 14,
                  left: 14,
                  zIndex: 15,
                  pointerEvents: 'none',
                }}
              >
                <Typography sx={{
                  fontWeight: 900,
                  fontSize: 13,
                  color: PANTHEON_COLORS.textPrimary,
                }}>
                  {hoveredNode.name[localeKey]}
                </Typography>
                <Typography sx={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: hoveredDef.color,
                  mb: 0.4,
                }}>
                  {`${hoveredDef.name[localeKey]} · ${hoveredNode.branchLabel[localeKey]}`}
                </Typography>
                <Typography sx={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: PANTHEON_COLORS.textSecondary,
                  lineHeight: 1.35,
                }}>
                  {hoveredNode.description[localeKey]}
                </Typography>
              </Box>
            );
          }

          const goldMilestone = hoveredDef.divineSkills[2];
          const blocked = isGodBlockedByCap(hoverCard.god);

          return (
            <Box
              sx={{
                ...PARCHMENT_TOOLTIP_PROPS.tooltip.sx,
                position: 'absolute',
                top: 14,
                left: 14,
                zIndex: 15,
                pointerEvents: 'none',
                maxWidth: 320,
              }}
            >
              <Typography sx={{
                fontWeight: 900,
                fontSize: 14,
                color: hoveredDef.color,
              }}>
                {`${hoveredDef.name[localeKey]} — ${hoveredDef.title[localeKey]}`}
              </Typography>
              <Typography sx={{
                fontSize: 11.5,
                fontWeight: 700,
                color: PANTHEON_COLORS.textPrimary,
                mt: 0.4,
              }}>
                {`${goldMilestone.name[localeKey]}: `}
                <span style={{ fontWeight: 500 }}>{goldMilestone.description[localeKey]}</span>
              </Typography>
              <Typography sx={{
                fontSize: 11.5,
                fontWeight: 700,
                color: '#7A4924',
                mt: 0.4,
              }}>
                {`${hoveredDef.supremeSkill.name[localeKey]}: `}
                <span style={{ fontWeight: 500 }}>
                  {hoveredDef.supremeSkill.description[localeKey]}
                </span>
              </Typography>
              <Typography sx={{
                fontSize: 11.5,
                fontWeight: 700,
                color: '#1B5E20',
                mt: 0.4,
              }}>
                {`${PANTHEON_DIVINE_AURAS[hoverCard.god].name[localeKey]}: `}
                <span style={{ fontWeight: 500 }}>
                  {PANTHEON_DIVINE_AURAS[hoverCard.god].description[localeKey]}
                </span>
              </Typography>
              {blocked && (
                <Typography sx={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: '#B71C1C',
                  mt: 0.5,
                }}>
                  {t('pantheon.gods.twoGodCapNotice', { max: PANTHEON_MAX_GODS_PER_BRUTE })}
                </Typography>
              )}
            </Box>
          );
        })()}

        {/* Supreme Skill Ascension Overlay (Lv 1000 / 140/140) */}
        {showSupremePanel && (
          <Box
            data-radial-interactive="true"
            sx={{
              position: 'absolute',
              inset: 16,
              zIndex: 20,
              bgcolor: 'rgba(30, 21, 14, 0.94)',
              border: `3px solid ${PANTHEON_COLORS.wood}`,
              borderRadius: 2,
              p: 2,
              overflowY: 'auto',
            }}
          >
            <Box sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              mb: 1.5,
            }}>
              <Typography sx={{
                color: '#FFD54F',
                fontWeight: 900,
                fontSize: 18,
                display: 'flex',
                alignItems: 'center',
                gap: 0.75,
              }}>
                <AutoAwesome />
                {t('pantheon.gods.tabSupreme')}
              </Typography>
              <Button
                size="small"
                onClick={() => setShowSupremePanel(false)}
                sx={PANTHEON_UI.secondaryBtn}
              >
                {t('pantheon.close')}
              </Button>
            </Box>
            <Typography sx={{
              color: '#F6E7C1',
              fontSize: 13,
              mb: 1.5,
            }}>
              {t('pantheon.gods.supremeIntro')}
            </Typography>
            <Box sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: 'repeat(2, 1fr)',
                lg: 'repeat(4, 1fr)',
              },
              gap: 1.25,
            }}>
              {PANTHEON_SUPREME_SKILLS.map((supreme) => {
                const def = PANTHEON_GODS_CATALOG[supreme.god];
                const equipped = activeSupreme?.id === supreme.id;
                const godCompleted = completedGods.has(supreme.god);

                return (
                  <Box
                    key={supreme.id}
                    sx={{
                      p: 1.25,
                      borderRadius: 1.5,
                      bgcolor: PANTHEON_COLORS.parchment,
                      border: `2px solid ${equipped ? '#B8860B' : def.color}`,
                      opacity: godCompleted || equipped ? 1 : 0.65,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: 1,
                    }}
                  >
                    <Box>
                      <Stack direction="row" spacing={1} alignItems="center" mb={0.5}>
                        <Box
                          component="img"
                          src={PANTHEON_GOD_PORTRAIT_PATHS[supreme.god]}
                          alt={def.name[localeKey]}
                          sx={{
                            width: 40,
                            height: 40,
                            objectFit: 'contain',
                            flexShrink: 0,
                          }}
                        />
                        <Typography sx={{
                          color: PANTHEON_COLORS.textPrimary,
                          fontWeight: 800,
                          fontSize: 13.5,
                          lineHeight: 1.15,
                        }}>
                          {supreme.name[localeKey]}
                        </Typography>
                      </Stack>
                      <Typography sx={{
                        color: PANTHEON_COLORS.textSecondary,
                        fontSize: 12,
                        lineHeight: 1.35,
                      }}>
                        {supreme.description[localeKey]}
                      </Typography>
                    </Box>
                    <Button
                      size="small"
                      disabled={
                        busy
                        || !isOwner
                        || !state.canChooseSupreme
                        || !godCompleted
                        || equipped
                      }
                      onClick={() => onChooseSupreme(supreme.id)}
                      sx={equipped ? PANTHEON_UI.secondaryBtn : PANTHEON_UI.primaryGreenBtn}
                    >
                      {equipped
                        ? t('pantheon.gods.supremeEquipped')
                        : t('pantheon.gods.supremeEquip')}
                    </Button>
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </Box>

      {/* Bottom Parchment Node Inspector Bar */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1.5,
          px: 2,
          py: 1.25,
          bgcolor: PANTHEON_COLORS.parchment,
          borderTop: `3px solid ${PANTHEON_COLORS.wood}`,
          boxShadow: 'inset 0 2px 6px rgba(92, 58, 33, 0.25)',
        }}
      >
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{
          flex: 1,
          minWidth: 260,
        }}>
          <Box
            component="img"
            src={PANTHEON_GOD_PORTRAIT_PATHS[selectedGod]}
            alt={selectedGodDef.name[localeKey]}
            sx={{
              width: 56,
              height: 56,
              objectFit: 'contain',
              filter: `drop-shadow(0 0 6px ${selectedGodDef.accentColor})`,
              flexShrink: 0,
            }}
          />
          <Box sx={{
            flex: 1,
            minWidth: 0,
          }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography sx={{
                color: PANTHEON_COLORS.textPrimary,
                fontWeight: 900,
                fontSize: 16,
              }}>
                {selectedNode
                  ? `${selectedNode.name[localeKey]} — ${selectedGodDef.name[localeKey]} (${selectedGodLevel}/${PANTHEON_GOD_MAX_TREE_LEVEL})`
                  : selectedGodDef.name[localeKey]}
              </Typography>
              {selectedNode && (
                <Chip
                  size="small"
                  label={selectedNode.branchLabel[localeKey]}
                  sx={{
                    height: 20,
                    bgcolor: PANTHEON_COLORS.slotBg,
                    border: `1px solid ${PANTHEON_COLORS.slotBorder}`,
                    color: PANTHEON_COLORS.textPrimary,
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                />
              )}
              {selectedNode && selectedGodUnlocked.has(selectedNode.id) && (
                <CheckCircle sx={{
                  fontSize: 18,
                  color: '#2E7D32',
                }} />
              )}
            </Stack>
            <Typography sx={{
              color: PANTHEON_COLORS.textSecondary,
              fontSize: 12.5,
              fontWeight: 600,
              mt: 0.25,
            }}>
              {selectedNode?.description[localeKey] ?? selectedGodDef.lore[localeKey]}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={selectedNodePct}
              sx={{
                mt: 0.6,
                height: 7,
                borderRadius: 4,
                maxWidth: 420,
                bgcolor: '#D6BF8A',
                '& .MuiLinearProgress-bar': {
                  bgcolor: selectedGodDef.color,
                },
              }}
            />
          </Box>
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          {canSelectSelectedGod && (
            <Button
              disabled={busy}
              onClick={() => onSelectGod(selectedGod)}
              sx={{
                ...PANTHEON_UI.cellGoldBtn,
                px: 2.25,
                py: 0.9,
              }}
            >
              {t('pantheon.hub.selectGodBtn')}
            </Button>
          )}
          <Button
            disabled={busy || !canUpgradeSelectedNode || !selectedNode}
            onClick={() => {
              if (selectedNode) {
                onUpgradeNode(selectedNode.id);
              }
            }}
            sx={{
              ...PANTHEON_UI.primaryGreenBtn,
              px: 2.5,
              py: 1,
              fontSize: 14,
              '&.Mui-disabled': {
                bgcolor: '#C7B48D',
                color: '#6E5A3E',
                borderBottom: '3px solid #9B8662',
              },
            }}
          >
            {t('pantheon.hub.upgradeBtn')}
          </Button>
        </Stack>
      </Box>
    </Box>
  );
};
