import type { Meta, StoryObj } from "@storybook/react-vite";
import { HouseCrest } from "../app/(main)/practice/hp-story-book/components/house-crest";
import { HOUSES, HOUSE_THEME } from "../app/(main)/practice/hp-story-book/data";
import type { ThemeId } from "../app/(main)/practice/hp-story-book/types";

const THEMES = Object.keys(HOUSE_THEME) as ThemeId[];

const meta = {
    title: "Компоненты/Герб факультета",
    component: HouseCrest,
    args: {
        theme: "gryffindor",
        size: 132,
        showName: true,
        decorative: false,
    },
    argTypes: {
        theme: {
            control: "inline-radio",
            options: THEMES,
        },
        size: {
            control: { type: "range", min: 40, max: 240, step: 4 },
        },
        decorative: {
            control: "boolean",
            description: "Скрывает герб от скринридеров, когда рядом есть подпись",
        },
        className: { control: false },
    },
    parameters: {
        docs: {
            description: {
                component:
                    "Герб факультета на SVG: градиент из цветов факультета, иконка стихии и опциональная подпись. Используется в шапке, панели волшебника, шляпе и подвале.",
            },
        },
    },
} satisfies Meta<typeof HouseCrest>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AllThemes: Story = {
    name: "Все темы",
    render: () => (
        <div
            style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                gap: "2rem",
                justifyItems: "center",
            }}
        >
            {THEMES.map((theme) => (
                <HouseCrest key={theme} theme={theme} size={140} showName />
            ))}
        </div>
    ),
    parameters: {
        controls: { disable: true },
    },
};

export const Sizes: Story = {
    name: "Размеры",
    render: () => (
        <div style={{ display: "flex", alignItems: "flex-end", gap: "1.5rem" }}>
            {[40, 64, 96, 132, 180].map((size) => (
                <div key={size} style={{ textAlign: "center" }}>
                    <HouseCrest theme="ravenclaw" size={size} decorative />
                    <small style={{ display: "block", color: "var(--hp-ink-soft)" }}>
                        {size}px
                    </small>
                </div>
            ))}
        </div>
    ),
    parameters: {
        controls: { disable: true },
    },
};

export const EveryHouse: Story = {
    name: "Факультет и девиз",
    render: () => (
        <div style={{ display: "grid", gap: "1rem", maxWidth: 520 }}>
            {HOUSES.map((house) => (
                <div
                    key={house.id}
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "1rem",
                        padding: "0.9rem 1.1rem",
                        border: "1px solid var(--hp-line)",
                        borderRadius: 16,
                        background: "rgba(0, 0, 0, 0.25)",
                    }}
                >
                    <HouseCrest theme={house.id} size={54} decorative />
                    <div>
                        <strong>{house.name}</strong>
                        <div style={{ color: "var(--hp-ink-soft)", fontSize: 13 }}>
                            {house.trait} · {house.motto}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    ),
    parameters: {
        controls: { disable: true },
    },
};
