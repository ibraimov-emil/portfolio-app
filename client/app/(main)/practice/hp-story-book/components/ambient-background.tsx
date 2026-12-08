"use client";

import { CANDLES, EMBERS } from "../data";
import styles from "../hp-storybook.module.css";

interface AmbientBackgroundProps {
    house: string;
}

export function AmbientBackground({ house }: AmbientBackgroundProps) {
    return (
        <div className={styles.ambient} data-house={house} aria-hidden="true">
            <div className={styles.aurora} />
            <div className={styles.stars} />
            <div className={styles.glow} />
            {CANDLES.map((candle, index) => (
                <span
                    key={`candle-${index}`}
                    className={styles.candle}
                    style={{
                        left: `${candle.left}%`,
                        top: `${candle.top}%`,
                        animationDelay: `${candle.delay}s`,
                        animationDuration: `${candle.duration}s`,
                    }}
                >
                    <span className={styles.candleFlame} />
                </span>
            ))}
            {EMBERS.map((ember, index) => (
                <span
                    key={`ember-${index}`}
                    className={styles.ember}
                    style={{
                        left: `${ember.left}%`,
                        width: ember.size,
                        height: ember.size,
                        animationDelay: `${ember.delay}s`,
                        animationDuration: `${ember.duration}s`,
                    }}
                />
            ))}
        </div>
    );
}
