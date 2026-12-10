"use client";

import { Flame, Sparkles, Sprout, Waves, Wind } from "lucide-react";
import type { LucideProps } from "lucide-react";
import type { ComponentType } from "react";
import { useStorybook } from "../storybook-context";
import type { CrestIcon, ThemeId } from "../types";
import styles from "../hp-storybook.module.css";

const CREST_ICONS: Record<CrestIcon, ComponentType<LucideProps>> = {
    flame: Flame,
    waves: Waves,
    wind: Wind,
    sprout: Sprout,
    sparkles: Sparkles,
};

interface HouseCrestProps {
    theme: ThemeId;
    size?: number;
    className?: string;
    showName?: boolean;
    decorative?: boolean;
}

export function HouseCrest({
    theme,
    size = 96,
    className,
    showName = false,
    decorative = false,
}: HouseCrestProps) {
    const { content } = useStorybook();
    const meta = content.houseTheme[theme];
    const Icon = CREST_ICONS[meta.icon];
    const gradientId = `hp-crest-${theme}`;

    return (
        <span
            className={`${styles.crest} ${className ?? ""}`}
            style={{ width: size, height: size * 1.14 }}
            aria-hidden={decorative ? "true" : undefined}
        >
            <svg viewBox="0 0 120 140" className={styles.crestSvg} aria-hidden="true">
                <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor={meta.colors[0]} />
                        <stop offset="1" stopColor={meta.colors[1]} />
                    </linearGradient>
                </defs>
                <path
                    d="M60 5 L111 24 V69 C111 106 88 126 60 136 C32 126 9 106 9 69 V24 Z"
                    fill={`url(#${gradientId})`}
                    stroke="rgba(255,255,255,0.45)"
                    strokeWidth="2"
                />
                <path
                    d="M60 15 L101 30 V69 C101 99 82 116 60 125 C38 116 19 99 19 69 V30 Z"
                    fill="rgba(8,6,4,0.58)"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1.4"
                />
                <path
                    d="M60 20 V120 M24 57 H96"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="1"
                />
            </svg>
            <Icon
                className={styles.crestIcon}
                style={{ color: meta.colors[1] }}
                strokeWidth={1.5}
                aria-hidden="true"
            />
            {showName ? <span className={styles.crestName}>{meta.name}</span> : null}
            {decorative ? null : <span className={styles.srOnly}>{meta.name}</span>}
        </span>
    );
}
