import {
  canUnlockGodNode,
  findSupremeSkillById,
  PANTHEON_GOD_MAX_TREE_LEVEL,
  PANTHEON_GOD_ORDER,
  PANTHEON_GOD_PORTRAIT_PATHS,
  PANTHEON_GOD_SECTOR_ANGLES_DEG,
  PANTHEON_GODS_CATALOG,
  PANTHEON_SUPREME_SKILLS,
  PantheonGodNodeDefinition,
  PantheonGodsStateResponse,
  resolveUnlockedGodNodeIds,
} from '@labrute/core';
import type { GodName } from '@labrute/prisma';
import {
  Add, AutoAwesome, Bolt, CheckCircle, LocalFireDepartment, Lock,
  PanTool, Remove, Shield, Spa, WaterDrop, WbSunny, Whatshot,
} from '@mui/icons-material';
import {
  Box, Button, Chip, LinearProgress, Stack, Tooltip, Typography,
} from '@mui/material';
import React, {
  useCallback, useMemo, useRef, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { PANTHEON_COLORS, PANTHEON_UI } from './pantheonUiTheme';

const CANVAS_SIZE = 1120;
const CENTER = CANVAS_SIZE / 2;
const CENTER_RING_RADIUS = 104;
const TREE_INNER_RADIUS = 148;
const TREE_SPAN = 310;
const PORTRAIT_RADIUS = 468;

const MIN_ZOOM = 0.55;
const MAX_ZOOM = 2.0;

const degToRad = (deg: number) => (deg * Math.PI) / 180;

const getNodePosition = (god: GodName, node: PantheonGodNodeDefinition) => {
  const sectorAngle = PANTHEON_GOD_SECTOR_ANGLES_DEG[god];
  const angleRad = degToRad(sectorAngle + node.angleOffsetDeg);
  const norm = Math.max(0, Math.min(1, (node.radiusNorm - 0.30) / 0.63));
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

const GodGlyph = ({ god, size = 18 }: { god: GodName; size?: number }) => {
  switch (god) {
    case 'zeus':
      return <Bolt sx={{ fontSize: size }} />;
    case 'ares':
      return <Whatshot sx={{ fontSize: size }} />;
    case 'gaia':
      return <Spa sx={{ fontSize: size }} />;
    case 'apollo':
      return <WbSunny sx={{ fontSize: size }} />;
    case 'hades':
      return <LocalFireDepartment sx={{ fontSize: size }} />;
    case 'athena':
      return <Shield sx={{ fontSize: size }} />;
    case 'poseidon':
      return <WaterDrop sx={{ fontSize: size }} />;
  }
};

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

  const [zoom, setZoom] = useState(0.78);

  const [pan, setPan] = useState({
    x: 0,
    y: 0,
  });

  const [showSupremePanel, setShowSupremePanel] = useState(false);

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

  const canSelectSelectedGod = isOwner
    && state.unlocked
    && state.activeGod !== selectedGod
    && !state.hasIncompleteActiveGod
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
    setZoom(0.78);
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
              r={525}
              fill="#2B231C"
              stroke="#7A5C38"
              strokeWidth={10}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={492}
              fill="#332921"
              stroke="#5A4329"
              strokeWidth={3}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={375}
              fill="none"
              stroke="#7A5C38"
              strokeWidth={2.5}
              strokeOpacity={0.5}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={262}
              fill="none"
              stroke="#7A5C38"
              strokeWidth={2.5}
              strokeOpacity={0.55}
            />
            <circle
              cx={CENTER}
              cy={CENTER}
              r={154}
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
              const x2 = CENTER + (Math.cos(angle) * 490);
              const y2 = CENTER + (Math.sin(angle) * 490);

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

                      return (
                        <line
                          key={`edge-root-${node.id}`}
                          x1={startX}
                          y1={startY}
                          x2={targetPos.x}
                          y2={targetPos.y}
                          stroke={targetUnlocked ? def.accentColor : '#6B563F'}
                          strokeWidth={targetUnlocked ? 4.5 : 2.5}
                          strokeOpacity={targetUnlocked ? 0.95 : 0.65}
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
                        && unlocked.has(parentId);

                      let stroke = '#634F3A';
                      let width = 2.5;
                      let opacity = 0.6;

                      if (bothUnlocked) {
                        stroke = def.accentColor;
                        width = 4.5;
                        opacity = 0.95;
                      } else if (nextAvail) {
                        stroke = '#FFD54F';
                        width = 3;
                        opacity = 0.85;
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
          <Tooltip title={t('pantheon.gods.tabSupreme')}>
            <Box
              data-radial-interactive="true"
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
          </Tooltip>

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

              let size = 24;

              if (node.kind === 'notable') {
                size = 30;
              } else if (node.kind === 'blue' || node.kind === 'red') {
                size = 44;
              } else if (node.kind === 'gold') {
                size = 50;
              }

              let borderColor = '#7A6248';
              let bg = '#3A3026';

              if (node.kind === 'blue') {
                borderColor = isUnlocked ? '#42A5F5' : '#4E6B88';
                bg = isUnlocked ? '#1565C0' : '#263547';
              } else if (node.kind === 'red') {
                borderColor = isUnlocked ? '#EF5350' : '#8A4E4E';
                bg = isUnlocked ? '#C62828' : '#422626';
              } else if (node.kind === 'gold') {
                borderColor = isUnlocked ? '#FFD700' : '#9B7D3B';
                bg = isUnlocked ? '#B8860B' : '#3E331D';
              } else if (isUnlocked) {
                borderColor = def.accentColor;
                bg = def.color;
              } else if (unlockCheck.ok) {
                borderColor = '#FFD54F';
                bg = '#4F3E28';
              }

              return (
                <Tooltip
                  key={node.id}
                  title={`${node.name[localeKey]} — ${def.name[localeKey]}`}
                >
                  <Box
                    data-radial-interactive="true"
                    onClick={() => {
                      setSelectedGod(god);
                      setSelectedNodeId(node.id);
                      setShowSupremePanel(false);
                    }}
                    sx={{
                      position: 'absolute',
                      left: pos.x - (size / 2),
                      top: pos.y - (size / 2),
                      width: size,
                      height: size,
                      borderRadius: isMilestone ? '10px' : '50%',
                      bgcolor: bg,
                      border: `${isMilestone ? 3.5 : 2.5}px solid ${isSelected ? '#FFFFFF' : borderColor}`,
                      boxShadow: isUnlocked || isSelected
                        ? `0 0 14px ${isSelected ? '#FFD54F' : borderColor}`
                        : '0 2px 6px rgba(0,0,0,0.55)',
                      color: isUnlocked || unlockCheck.ok ? '#FFF8E7' : '#A89680',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      transition: 'transform 120ms ease, box-shadow 120ms ease',
                      '&:hover': {
                        transform: 'scale(1.12)',
                        zIndex: 5,
                      },
                      zIndex: isSelected ? 6 : 3,
                    }}
                  >
                    {isMilestone ? (
                      <GodGlyph god={god} size={node.kind === 'gold' ? 28 : 24} />
                    ) : (
                      <Typography sx={{
                        fontSize: 10,
                        fontWeight: 800,
                        lineHeight: 1,
                      }}>
                        {node.level}
                      </Typography>
                    )}
                    {!isUnlocked && !unlockCheck.ok && isMilestone && (
                      <Lock
                        sx={{
                          position: 'absolute',
                          right: -6,
                          bottom: -6,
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
                </Tooltip>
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
            const portraitSize = 96;
            let portraitBorderColor = '#8C6239';

            if (completed) {
              portraitBorderColor = '#FFD700';
            } else if (active || isSelected) {
              portraitBorderColor = def.accentColor;
            }

            return (
              <Box
                key={`portrait-${god}`}
                data-radial-interactive="true"
                onClick={() => focusGod(god)}
                sx={{
                  position: 'absolute',
                  left: pos.x - (portraitSize / 2),
                  top: pos.y - (portraitSize / 2),
                  width: portraitSize,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  cursor: 'pointer',
                  zIndex: isSelected ? 8 : 4,
                  transition: 'transform 140ms ease',
                  '&:hover': { transform: 'scale(1.06)' },
                }}
              >
                <Box
                  sx={{
                    width: portraitSize,
                    height: portraitSize,
                    borderRadius: '50%',
                    border: `4px solid ${portraitBorderColor}`,
                    boxShadow: active || completed || isSelected
                      ? `0 0 22px ${completed ? 'rgba(255,215,0,0.65)' : def.accentColor}`
                      : '0 6px 16px rgba(0,0,0,0.6)',
                    overflow: 'hidden',
                    bgcolor: '#1E1813',
                  }}
                >
                  <Box
                    component="img"
                    src={PANTHEON_GOD_PORTRAIT_PATHS[god]}
                    alt={def.name[localeKey]}
                    draggable={false}
                    sx={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                </Box>
                <Box
                  sx={{
                    mt: -1.5,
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
                    color: PANTHEON_COLORS.textSecondary,
                    fontWeight: 800,
                    fontSize: 10,
                    lineHeight: 1.1,
                  }}>
                    {lvl}/{PANTHEON_GOD_MAX_TREE_LEVEL}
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
          <Tooltip title={t('pantheon.hub.centerTitle')}>
            <Button
              size="small"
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
          </Tooltip>
        </Stack>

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

                return (
                  <Box
                    key={supreme.id}
                    sx={{
                      p: 1.25,
                      borderRadius: 1.5,
                      bgcolor: PANTHEON_COLORS.parchment,
                      border: `2px solid ${equipped ? '#B8860B' : def.color}`,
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
                            width: 34,
                            height: 34,
                            borderRadius: '50%',
                            border: `2px solid ${def.color}`,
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
                      disabled={busy || !isOwner || !state.canChooseSupreme || equipped}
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
              width: 52,
              height: 52,
              borderRadius: '10px',
              border: `3px solid ${selectedGodDef.color}`,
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
