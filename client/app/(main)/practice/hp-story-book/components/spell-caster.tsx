"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { Sparkles, WandSparkles } from "lucide-react";
import { useStorybook } from "../storybook-context";
import type { Spell } from "../types";
import styles from "../hp-storybook.module.css";

interface Particle {
    kind: "dot" | "spark" | "ring";
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    size: number;
    color: string;
}

const reducedMotion = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function SpellCaster() {
    const { state, content, t, castSpell, playSound, pushToast } = useStorybook();
    const [lastSpell, setLastSpell] = useState<Spell | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const rafRef = useRef<number | null>(null);
    const drawRef = useRef<(() => void) | null>(null);
    const sizeRef = useRef({ width: 0, height: 0 });
    const lastTimer = useRef<number | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d");
        if (!context) return;

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const width = window.innerWidth;
            const height = window.innerHeight;
            sizeRef.current = { width, height };
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            context.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        const draw = () => {
            const { width, height } = sizeRef.current;
            context.clearRect(0, 0, width, height);
            const particles = particlesRef.current;

            for (let index = particles.length - 1; index >= 0; index -= 1) {
                const particle = particles[index];
                particle.life -= 1;
                if (particle.life <= 0) {
                    particles.splice(index, 1);
                    continue;
                }

                const ratio = particle.life / particle.maxLife;
                particle.x += particle.vx;
                particle.y += particle.vy;
                particle.vx *= 0.985;
                particle.vy = particle.vy * 0.985 + 0.16;

                context.globalAlpha = Math.max(0, ratio);
                context.fillStyle = particle.color;
                context.strokeStyle = particle.color;

                if (particle.kind === "ring") {
                    const radius = particle.size + (1 - ratio) * 90;
                    context.lineWidth = 2 * ratio;
                    context.beginPath();
                    context.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
                    context.stroke();
                } else if (particle.kind === "spark") {
                    context.fillRect(
                        particle.x,
                        particle.y,
                        particle.size,
                        particle.size * 2.4
                    );
                } else {
                    context.beginPath();
                    context.arc(particle.x, particle.y, particle.size * ratio + 0.4, 0, Math.PI * 2);
                    context.fill();
                }
            }

            context.globalAlpha = 1;
            if (particles.length === 0) {
                rafRef.current = null;
                return;
            }
            rafRef.current = window.requestAnimationFrame(draw);
        };

        drawRef.current = draw;
        resize();
        window.addEventListener("resize", resize);

        return () => {
            window.removeEventListener("resize", resize);
            drawRef.current = null;
            if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        };
    }, []);

    const ensureLoop = useCallback(() => {
        if (rafRef.current === null && drawRef.current) {
            rafRef.current = window.requestAnimationFrame(() => drawRef.current?.());
        }
    }, []);

    const burst = useCallback((x: number, y: number, color: string) => {
        const calm = reducedMotion();
        const count = calm ? 14 : 52;
        const particles: Particle[] = [];

        particles.push({
            kind: "ring",
            x,
            y,
            vx: 0,
            vy: 0,
            life: 46,
            maxLife: 46,
            size: 6,
            color,
        });

        for (let index = 0; index < count; index += 1) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.4 + Math.random() * (calm ? 3 : 6.5);
            const life = 34 + Math.random() * 34;
            particles.push({
                kind: Math.random() > 0.55 ? "spark" : "dot",
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1.2,
                life,
                maxLife: life,
                size: 1.4 + Math.random() * 2.6,
                color,
            });
        }

        particlesRef.current = [...particlesRef.current, ...particles].slice(-520);
        ensureLoop();
    }, [ensureLoop]);

    const cast = useCallback(
        (spell: Spell, event: MouseEvent<HTMLButtonElement>) => {
            const rect = event.currentTarget.getBoundingClientRect();
            burst(rect.left + rect.width / 2, rect.top + rect.height / 2, spell.color);
            castSpell(spell.id);
            playSound("spell");
            pushToast(`${spell.name}!`, "magic");
            setLastSpell(spell);
            if (lastTimer.current) window.clearTimeout(lastTimer.current);
            lastTimer.current = window.setTimeout(() => setLastSpell(null), 2400);
        },
        [burst, castSpell, playSound, pushToast]
    );

    useEffect(() => {
        return () => {
            if (lastTimer.current) window.clearTimeout(lastTimer.current);
        };
    }, []);

    const discovered = state.castSpells.length;

    return (
        <div className={styles.spellsShell}>
            <div className={styles.sectionHead}>
                <div>
                    <span className={styles.eyebrow}>
                        <WandSparkles size={14} /> {t("Практикум заклинаний")}
                    </span>
                    <h2 className={styles.sectionTitle}>{t("Заклинания")}</h2>
                    <p className={styles.sectionLead}>
                        {t(
                            "Нажми на карточку, чтобы произнести заклинание. Каждое новое заклинание приносит очки факультета."
                        )}
                    </p>
                </div>
                <div className={styles.spellCounterCard}>
                    <span className={styles.eyebrow}>{t("Открыто")}</span>
                    <strong>
                        {discovered}
                        <small> / {content.spells.length}</small>
                    </strong>
                </div>
            </div>

            <div className={styles.spellGrid}>
                {content.spells.map((spell) => {
                    const used = state.castSpells.includes(spell.id);
                    return (
                        <button
                            key={spell.id}
                            type="button"
                            className={styles.spellCard}
                            style={{ "--spell": spell.color } as CSSProperties}
                            onClick={(event) => cast(spell, event)}
                        >
                            <span className={styles.spellTop}>
                                <span className={styles.spellOrb} />
                                <span className={styles.spellKind}>{spell.kind}</span>
                                {used ? <Sparkles size={14} className={styles.spellUsed} /> : null}
                            </span>
                            <span className={styles.spellName}>{spell.name}</span>
                            <span className={styles.spellLatin}>{spell.latin}</span>
                            <span className={styles.spellDescription}>{spell.description}</span>
                        </button>
                    );
                })}
            </div>

            {lastSpell ? (
                <div
                    className={styles.castBanner}
                    style={{ "--spell": lastSpell.color } as CSSProperties}
                    aria-live="polite"
                >
                    <Sparkles size={18} />
                    <span>{lastSpell.name}</span>
                    <em>{lastSpell.latin}</em>
                </div>
            ) : null}

            <canvas ref={canvasRef} className={styles.particleCanvas} aria-hidden="true" />
        </div>
    );
}
