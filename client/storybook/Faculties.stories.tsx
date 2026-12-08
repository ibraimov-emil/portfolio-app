import type { Meta, StoryObj } from "@storybook/react-vite";
import { HouseCrest } from "../app/(main)/practice/hp-story-book/components/house-crest";
import { HOUSES } from "../app/(main)/practice/hp-story-book/data";

function Faculties() {
    return (
        <div style={{ display: "grid", gap: "1.1rem", maxWidth: 720 }}>
            {HOUSES.map((house) => (
                <article
                    key={house.id}
                    style={{
                        display: "grid",
                        gridTemplateColumns: "auto 1fr auto",
                        alignItems: "center",
                        gap: "1.1rem",
                        padding: "1rem 1.3rem",
                        border: "1px solid var(--hp-line)",
                        borderRadius: 18,
                        background: "rgba(0, 0, 0, 0.25)",
                    }}
                >
                    <HouseCrest theme={house.id} size={64} decorative />
                    <div>
                        <h3 style={{ margin: 0, fontSize: "1.15rem" }}>{house.name}</h3>
                        <p style={{ margin: "0.2rem 0 0", color: "var(--hp-ink-soft)", fontSize: 14 }}>
                            {house.trait} · {house.element} · основатель {house.founder}
                        </p>
                        <p style={{ margin: "0.45rem 0 0", fontSize: 13, color: "var(--hp-ink-soft)" }}>
                            {house.motto}
                        </p>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                        {house.colors.map((color) => (
                            <span
                                key={color}
                                title={color}
                                style={{
                                    width: 26,
                                    height: 26,
                                    borderRadius: 8,
                                    background: color,
                                    border: "1px solid rgba(255, 255, 255, 0.25)",
                                }}
                            />
                        ))}
                    </div>
                </article>
            ))}
        </div>
    );
}

const meta = {
    title: "Обзор/Факультеты",
    component: Faculties,
    parameters: {
        docs: {
            description: {
                component:
                    "Данные четырёх факультетов: цвета, стихия, основатель, девиз и палочка по умолчанию. Здесь же видно, как один и тот же герб читается в разных палитрах.",
            },
        },
    },
} satisfies Meta<typeof Faculties>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Gallery: Story = {
    name: "Все факультеты",
};
