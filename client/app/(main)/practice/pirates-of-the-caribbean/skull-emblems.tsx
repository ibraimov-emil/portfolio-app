"use client";

import { motion } from "framer-motion";
import { Check, Compass, Lock, Skull } from "lucide-react";
import { useGame, actLockReason, isActDone, isActUnlocked, type PotcState } from "./state";
import { usePotcT } from "./i18n";
import styles from "./pirates.module.css";

/**
 * Engraved Aztec Gold Medallion with Skull & Mesoamerican Sun Rays.
 * Can render static (Hero/HUD) or with independently rotated concentric rings (Act I Cipher).
 */
export function AztecSkullMedallion({
    cursed = true,
    rings = [0, 0, 0],
    className,
}: {
    cursed?: boolean;
    rings?: [number, number, number];
    className?: string;
}) {
    const strokeGold = cursed ? "#7ea895" : "#d8bc7c";
    const fillDark = "#12100d";

    return (
        <svg viewBox="0 0 300 300" className={className} aria-hidden>
            <defs>
                <radialGradient id="aztecGoldGrad" cx="40%" cy="32%" r="68%">
                    <stop offset="0%" stopColor={cursed ? "#9fc2b1" : "#f1dca4"} />
                    <stop offset="48%" stopColor={cursed ? "#4e7c69" : "#b89144"} />
                    <stop offset="88%" stopColor={cursed ? "#243d33" : "#5e451b"} />
                    <stop offset="100%" stopColor="#1b150c" />
                </radialGradient>
                <linearGradient id="cutlassSteel" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#e8e2d5" />
                    <stop offset="55%" stopColor="#8d8a84" />
                    <stop offset="100%" stopColor="#353432" />
                </linearGradient>
            </defs>

            {/* Crossed Pirate Cutlasses behind medallion */}
            <g opacity="0.88">
                <path
                    d="M36 254 L244 46 C252 38 262 34 268 38 C262 50 250 64 236 78 L58 256 Z"
                    fill="url(#cutlassSteel)"
                    stroke="#241f18"
                    strokeWidth="1.5"
                />
                <path
                    d="M264 254 L56 46 C48 38 38 34 32 38 C38 50 50 64 64 78 L242 256 Z"
                    fill="url(#cutlassSteel)"
                    stroke="#241f18"
                    strokeWidth="1.5"
                />
                {/* Brass handguards */}
                <path d="M52 224 C36 234 38 258 64 264" fill="none" stroke="#c5a059" strokeWidth="4" strokeLinecap="round" />
                <path d="M248 224 C264 234 262 258 236 264" fill="none" stroke="#c5a059" strokeWidth="4" strokeLinecap="round" />
            </g>

            {/* Ring 1: Outer Aztec Sun Rays */}
            <g transform={`rotate(${rings[0]} 150 150)`} style={{ transition: "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)" }}>
                <circle cx="150" cy="150" r="106" fill={fillDark} stroke="url(#aztecGoldGrad)" strokeWidth="5" />
                {Array.from({ length: 16 }, (_, i) => i * 22.5).map((deg) => (
                    <g key={deg} transform={`rotate(${deg} 150 150)`}>
                        <path
                            d="M144 46 L150 32 L156 46 Z"
                            fill="url(#aztecGoldGrad)"
                            stroke="#1a150c"
                            strokeWidth="1"
                        />
                        <rect x="147" y="52" width="6" height="10" fill={strokeGold} opacity="0.55" />
                    </g>
                ))}
                {/* Alignment notch at 12 o'clock */}
                <polygon points="150,42 145,54 155,54" fill="#b82c25" />
            </g>

            {/* Ring 2: Middle Mesoamerican Glyph Ring */}
            <g transform={`rotate(${rings[1]} 150 150)`} style={{ transition: "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)" }}>
                <circle cx="150" cy="150" r="82" fill="#18140e" stroke="url(#aztecGoldGrad)" strokeWidth="3.5" />
                <circle cx="150" cy="150" r="72" fill="none" stroke={strokeGold} strokeWidth="1" strokeDasharray="5 4" opacity="0.65" />
                {Array.from({ length: 8 }, (_, i) => i * 45).map((deg) => (
                    <g key={deg} transform={`rotate(${deg} 150 150)`}>
                        <path d="M144 72 h12 v7 h-12 z" fill="none" stroke={strokeGold} strokeWidth="1.2" opacity="0.7" />
                    </g>
                ))}
                <polygon points="150,67 146,77 154,77" fill="#b82c25" />
            </g>

            {/* Ring 3: Inner Engraved Skull */}
            <g transform={`rotate(${rings[2]} 150 150)`} style={{ transition: "transform 360ms cubic-bezier(0.22, 1, 0.36, 1)" }}>
                <circle cx="150" cy="150" r="56" fill="url(#aztecGoldGrad)" stroke="#1a140b" strokeWidth="3" />
                <circle cx="150" cy="150" r="50" fill="none" stroke="#1a140b" strokeWidth="1.2" opacity="0.6" />

                {/* Skull cranium & cheekbones */}
                <path
                    d="M150 108 C126 108 115 124 115 142 C115 153 121 160 128 164 L130 182 C130 187 136 190 150 190 C164 190 170 187 170 182 L172 164 C179 160 185 153 185 142 C185 124 174 108 150 108 Z"
                    fill="#14110c"
                    stroke="#2d2314"
                    strokeWidth="1.4"
                />
                {/* Brow & hollow eye sockets */}
                <path d="M126 138 C128 131 139 131 143 139 C144 146 136 151 129 148 C125 146 125 142 126 138 Z" fill="url(#aztecGoldGrad)" />
                <path d="M174 138 C172 131 161 131 157 139 C156 146 164 151 171 148 C175 146 175 142 174 138 Z" fill="url(#aztecGoldGrad)" />
                <circle cx="135" cy="141" r="5" fill="#090807" />
                <circle cx="165" cy="141" r="5" fill="#090807" />
                {/* Nasal cavity */}
                <path d="M150 148 L145 161 L150 159 L155 161 Z" fill={strokeGold} />
                {/* Teeth */}
                <path d="M135 170 H165 M136 179 H164" stroke={strokeGold} strokeWidth="1.6" />
                <path d="M140 169 V181 M145 169 V181 M150 169 V181 M155 169 V181 M160 169 V181" stroke={strokeGold} strokeWidth="1.4" />
                {/* Alignment ruby on forehead */}
                <circle cx="150" cy="116" r="3" fill="#b82c25" />
            </g>
        </svg>
    );
}

/**
 * Small Jolly Roger Skull & Cutlasses Crest
 */
export function JollyRogerCrest({ size = 28 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
            <path d="M6 34 L34 6 M34 34 L6 6" stroke="#c5a059" strokeWidth="2.2" strokeLinecap="round" />
            <path
                d="M20 7 C13 7 10 12 10 17 C10 21 12 23 14 25 L15 30 H25 L26 25 C28 23 30 21 30 17 C30 12 27 7 20 7 Z"
                fill="#e5dac2"
                stroke="#14110d"
                strokeWidth="1.4"
            />
            <circle cx="16" cy="17" r="2.3" fill="#120f0c" />
            <circle cx="24" cy="17" r="2.3" fill="#120f0c" />
            <path d="M20 20 L18.5 23 H21.5 Z" fill="#120f0c" />
            <path d="M17 26 V30 M20 26 V30 M23 26 V30" stroke="#120f0c" strokeWidth="1.2" />
        </svg>
    );
}

/**
 * Interactive Illustrated Weathered Nautical Map of the Caribbean & Beyond
 */
const MAP_NODES: {
    act: 1 | 2 | 3 | 4 | 5;
    x: number;
    y: number;
    place: string;
    coords: string;
}[] = [
    { act: 1, x: 16, y: 34, place: "Исла де Муэрта", coords: "19°42'N 79°51'W" },
    { act: 2, x: 35, y: 62, place: "Тайник Джонса", coords: "24°18'N 74°29'W" },
    { act: 3, x: 54, y: 28, place: "Сингапур · Край света", coords: "01°17'N 103°51'E" },
    { act: 4, x: 72, y: 64, place: "Бухта Белой Пены", coords: "21°04'N 71°10'W" },
    { act: 5, x: 87, y: 36, place: "Дьявольский треугольник", coords: "25°00'N 71°00'W" },
];

export function CaribbeanChartMap({
    state,
    onGo,
}: {
    state: PotcState;
    onGo: (act: number) => void;
}) {
    const activeNode = MAP_NODES.find((n) => n.act === state.activeAct) ?? MAP_NODES[0];
    const { content } = useGame();
    const t = usePotcT();

    return (
        <div className={styles.nauticalMapWrap}>
            <div className={styles.nauticalMapCanvas}>
                {/* Parchment & Cartographic SVG Layer */}
                <svg viewBox="0 0 1000 440" preserveAspectRatio="none" className={styles.nauticalMapSvg} aria-hidden>
                    <defs>
                        <radialGradient id="parchmentVig" cx="50%" cy="50%" r="70%">
                            <stop offset="0%" stopColor="rgba(36, 29, 20, 0.14)" />
                            <stop offset="100%" stopColor="rgba(8, 7, 6, 0.86)" />
                        </radialGradient>
                    </defs>

                    {/* Rhumb lines radiating from Compass Rose */}
                    <g stroke="rgba(197, 160, 89, 0.2)" strokeWidth="0.8">
                        <line x1="115" y1="345" x2="1000" y2="345" />
                        <line x1="115" y1="345" x2="115" y2="0" />
                        <line x1="115" y1="345" x2="960" y2="20" />
                        <line x1="115" y1="345" x2="540" y2="0" />
                        <line x1="115" y1="345" x2="1000" y2="220" />
                        <line x1="0" y1="140" x2="1000" y2="140" strokeDasharray="4 8" />
                        <line x1="0" y1="280" x2="1000" y2="280" strokeDasharray="4 8" />
                        <line x1="330" y1="0" x2="330" y2="440" strokeDasharray="4 8" />
                        <line x1="660" y1="0" x2="660" y2="440" strokeDasharray="4 8" />
                    </g>

                    {/* Illustrated Island Coastlines & Reefs */}
                    <g fill="rgba(197, 160, 89, 0.11)" stroke="rgba(197, 160, 89, 0.44)" strokeWidth="1.2">
                        {/* Isla de Muerta & Tortuga */}
                        <path d="M85 110 C115 88 185 95 215 130 C225 162 180 198 135 190 C90 184 65 140 85 110 Z" />
                        <path d="M225 68 C242 56 270 64 275 82 C264 94 232 90 225 68 Z" />
                        {/* Davy Jones Locker shoals */}
                        <path d="M285 245 C325 225 390 240 410 278 C398 312 340 322 300 296 C276 280 272 256 285 245 Z" />
                        {/* Singapore / Edge of the World */}
                        <path d="M470 80 C515 62 588 74 612 118 C610 156 565 170 515 154 C465 138 450 98 470 80 Z" />
                        {/* Whitecap Bay */}
                        <path d="M655 240 C705 222 775 236 785 282 C770 322 710 330 668 302 C642 286 640 254 655 240 Z" />
                        {/* Devil's Triangle */}
                        <path d="M815 112 L925 96 L888 212 Z" fill="rgba(142, 36, 31, 0.14)" stroke="rgba(196, 68, 58, 0.48)" strokeDasharray="4 3" />
                    </g>

                    {/* Sea Serpent / Kraken Cartography Vignette (bottom right) */}
                    <g fill="none" stroke="rgba(197, 160, 89, 0.2)" strokeWidth="1.2">
                        <path d="M840 390 C855 360 885 358 900 385 C915 410 945 405 962 375" />
                        <path d="M862 404 C878 386 902 388 914 406" />
                    </g>

                    {/* Ornate Compass Rose (bottom left) */}
                    <g transform="translate(115, 345)" opacity="0.58">
                        <circle r="48" fill="none" stroke="#c5a059" strokeWidth="1" />
                        <circle r="38" fill="none" stroke="#c5a059" strokeWidth="0.6" strokeDasharray="2 3" />
                        <polygon points="0,-54 8,-10 0,0 -8,-10" fill="#8e241f" stroke="#dec794" strokeWidth="0.8" />
                        <polygon points="0,54 8,10 0,0 -8,10" fill="#1b1610" stroke="#c5a059" strokeWidth="0.8" />
                        <polygon points="54,0 10,8 0,0 10,-8" fill="#c5a059" opacity="0.7" />
                        <polygon points="-54,0 -10,8 0,0 -10,-8" fill="#1b1610" stroke="#c5a059" strokeWidth="0.8" />
                        <text x="0" y="-60" textAnchor="middle" fill="#dec794" fontSize="11" fontFamily="serif">N</text>
                    </g>

                    {/* Dashed Blood-Ink Shipping Route connecting Acts I -> V */}
                    <path
                        d="M160 150 Q 255 210, 350 273 T 540 123 T 720 282 T 870 158"
                        fill="none"
                        stroke="rgba(168, 43, 38, 0.68)"
                        strokeWidth="2.4"
                        strokeDasharray="7 6"
                        strokeLinecap="round"
                    />
                    <rect width="1000" height="440" fill="url(#parchmentVig)" pointerEvents="none" />
                </svg>

                {/* Map Header Watermark */}
                <div className={styles.nauticalMapTitle}>
                    <span>MARE CARIBBEUM · ANNO 1728</span>
                    <strong>{t("Карта проклятых вод")}</strong>
                </div>

                {/* Interactive Island Markers */}
                {MAP_NODES.map((node) => {
                    const actMeta = content.acts.find((a) => a.id === node.act);
                    if (!actMeta) return null;
                    const unlocked = isActUnlocked(state, node.act);
                    const done = isActDone(state, node.act);
                    const current = state.activeAct === node.act;

                    return (
                        <button
                            key={node.act}
                            type="button"
                            className={styles.mapPin}
                            style={{ left: `${node.x}%`, top: `${node.y}%` }}
                            data-state={!unlocked ? "locked" : done ? "done" : current ? "current" : "open"}
                            disabled={!unlocked}
                            onClick={() => onGo(node.act)}
                            title={!unlocked ? t(actLockReason(state, node.act)) : `${actMeta.roman}. ${actMeta.title}`}
                        >
                            {current ? (
                                <motion.span
                                    layoutId="potc-map-reticle"
                                    className={styles.mapPinReticle}
                                    transition={{ type: "spring", stiffness: 180, damping: 22 }}
                                    aria-hidden
                                />
                            ) : null}
                            <span className={styles.mapPinSeal}>
                                {!unlocked ? (
                                    <Lock size={14} />
                                ) : done ? (
                                    <Check size={14} />
                                ) : current ? (
                                    <Skull size={15} />
                                ) : (
                                    <Compass size={14} />
                                )}
                            </span>
                            <span className={styles.mapPinTag}>
                                <em>{actMeta.roman}. {t(node.place)}</em>
                                <small>{actMeta.title}</small>
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Crisp Expedition Log Strip below the map (also serves mobile cleanly) */}
            <div className={styles.mapLegend}>
                {MAP_NODES.map((node) => {
                    const actMeta = content.acts.find((a) => a.id === node.act);
                    if (!actMeta) return null;
                    const unlocked = isActUnlocked(state, node.act);
                    const done = isActDone(state, node.act);
                    const current = state.activeAct === node.act;
                    return (
                        <button
                            key={`leg-${node.act}`}
                            type="button"
                            className={styles.mapLegendItem}
                            data-state={!unlocked ? "locked" : done ? "done" : current ? "current" : "open"}
                            disabled={!unlocked}
                            onClick={() => onGo(node.act)}
                        >
                            <span className={styles.mapLegendRoman}>{actMeta.roman}</span>
                            <div>
                                <strong>{actMeta.title}</strong>
                                <span>{!unlocked ? t(actLockReason(state, node.act)) : `${t(node.place)} · ${node.coords}`}</span>
                            </div>
                        </button>
                    );
                })}
            </div>

            <div className={styles.mapActiveBar}>
                <span>{t("Курс: {place} ({coords})", { place: t(activeNode.place), coords: activeNode.coords })}</span>
            </div>
        </div>
    );
}
