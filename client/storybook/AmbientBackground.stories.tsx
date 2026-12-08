import type { Meta, StoryObj } from "@storybook/react-vite";
import { AmbientBackground } from "../app/(main)/practice/hp-story-book/components/ambient-background";
import { HOUSES } from "../app/(main)/practice/hp-story-book/data";

const meta = {
    title: "Компоненты/Фон",
    component: AmbientBackground,
    args: {
        house: "hogwarts",
    },
    argTypes: {
        house: {
            control: "select",
            options: ["hogwarts", ...HOUSES.map((house) => house.id)],
        },
    },
    parameters: {
        docs: {
            description: {
                component:
                    "Атмосферный слой: свечи, угли, звёзды и аврора. Цвета берёт из CSS-переменных факультета, поэтому полностью перекрашивается при смене темы.",
            },
        },
    },
} satisfies Meta<typeof AmbientBackground>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    render: (args) => (
        <div style={{ position: "relative", zIndex: 1, padding: "3rem", color: "var(--hp-ink)" }}>
            <AmbientBackground {...args} />
            <h2 style={{ marginTop: 0 }}>Свечи и угли</h2>
            <p style={{ color: "var(--hp-ink-soft)", maxWidth: 420 }}>
                Переключи факультет в тулбаре сверху, чтобы увидеть, как меняется
                свечение фона.
            </p>
        </div>
    ),
};
