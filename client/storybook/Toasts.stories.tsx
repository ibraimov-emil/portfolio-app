import type { Meta, StoryObj } from "@storybook/react-vite";
import { Toasts } from "../app/(main)/practice/hp-story-book/components/toasts";
import { ToastFixture } from "./fixtures";

const meta = {
    title: "Компоненты/Тосты",
    component: Toasts,
    parameters: {
        docs: {
            description: {
                component:
                    "Всплывающие уведомления с четырьмя тонами. Появляются на 4 секунды, закрываются кликом. Живут в правом нижнем углу и не перехватывают фокус.",
            },
        },
    },
} satisfies Meta<typeof Toasts>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllTones: Story = {
    name: "Четыре тона",
    render: () => (
        <>
            <ToastFixture
                toasts={[
                    { text: "+20 очков Гриффиндору", tone: "success" },
                    { text: "Люмос! Палочка загорелась", tone: "magic" },
                    { text: "Глава прочитана", tone: "default" },
                    { text: "Пароль не подошёл", tone: "warn" },
                ]}
            />
            <Toasts />
            <p style={{ color: "var(--hp-ink-soft)" }}>
                Тосты живут 4 секунды, затем исчезают сами. Клик закрывает сразу.
            </p>
        </>
    ),
};
