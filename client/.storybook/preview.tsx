import type { CSSProperties } from "react";
import type { Decorator, Preview } from "@storybook/react-vite";
import { HOUSES, WANDS_BY_ID } from "../app/(main)/practice/hp-story-book/data";
import styles from "../app/(main)/practice/hp-story-book/hp-storybook.module.css";
import { StorybookProvider } from "../app/(main)/practice/hp-story-book/storybook-context";
import type { HouseId, ThemeId, WandId } from "../app/(main)/practice/hp-story-book/types";
import { ResetStoryStorage, STORY_STORAGE_KEY } from "../storybook/fixtures";

const THEMES: { value: ThemeId; title: string }[] = [
    { value: "hogwarts", title: "Хогвартс" },
    ...HOUSES.map((house) => ({ value: house.id, title: house.name })),
];

const WANDS: { value: WandId; title: string }[] = Object.values(WANDS_BY_ID).map(
    (wand) => ({ value: wand.id, title: wand.name })
);


const withTheme: Decorator = (Story, context) => {
    if (context.parameters.hpFrame === false) {
        return <Story />;
    }

    const theme = (context.globals.house as ThemeId | undefined) ?? "hogwarts";
    const wand = WANDS_BY_ID[(context.globals.wand as WandId | undefined) ?? "holly"];
    const house = HOUSES.find((item) => item.id === (theme as HouseId | string));
    const isDocs = context.viewMode === "docs";

    const frameStyle = {
        "--wand-cursor": wand?.cursor ?? "auto",
        minHeight: isDocs ? "auto" : "100vh",
        paddingTop: "2.5rem",
        paddingBottom: isDocs ? "2.5rem" : undefined,
        paddingInline: "clamp(1rem, 4vw, 3rem)",
    } as CSSProperties;

    return (
        <div className={styles.root} data-house={theme} style={frameStyle}>
            <StorybookProvider storageKey={STORY_STORAGE_KEY}>
                <ResetStoryStorage />
                <Story />
            </StorybookProvider>
            {house && !isDocs ? (
                <p
                    style={{
                        position: "fixed",
                        right: "1rem",
                        bottom: "1rem",
                        margin: 0,
                        padding: "0.4rem 0.8rem",
                        borderRadius: 999,
                        border: "1px solid var(--hp-line)",
                        background: "rgba(0, 0, 0, 0.55)",
                        color: "var(--hp-ink-soft)",
                        fontSize: 12,
                        letterSpacing: "0.06em",
                        textTransform: "uppercase",
                        zIndex: 30,
                    }}
                >
                    {house.name} · {wand?.wood}
                </p>
            ) : null}
        </div>
    );
};

const preview: Preview = {
    tags: ["autodocs"],
    decorators: [withTheme],
    parameters: {
        layout: "fullscreen",
        backgrounds: { disable: true },
        controls: {
            expanded: true,
            matchers: {
                color: /(background|color)$/i,
                date: /date$/i,
            },
        },
        options: {
            storySort: {
                order: ["Введение", "Обзор", "Компоненты", "Экраны"],
            },
        },
    },
    globalTypes: {
        house: {
            description: "Тема факультета для рамки превью",
            toolbar: {
                title: "Факультет",
                items: THEMES,
            },
        },
        wand: {
            description: "Палочка вместо курсора в превью",
            toolbar: {
                title: "Палочка",
                items: WANDS,
            },
        },
    },
    initialGlobals: {
        house: "hogwarts",
        wand: "holly",
    },
};

export default preview;
