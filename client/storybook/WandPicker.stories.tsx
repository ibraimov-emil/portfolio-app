import type { Meta, StoryObj } from "@storybook/react-vite";
import { WandPicker } from "../app/(main)/practice/hp-story-book/components/wand-picker";
import { Seed } from "./fixtures";

const meta = {
    title: "Компоненты/Палочки",
    component: WandPicker,
    parameters: {
        docs: {
            description: {
                component:
                    "Семь палочек Олливандера. Наведение примеряет курсор, клик закрепляет палочку. Выбранная палочка меняет курсор на всей странице через CSS-переменную --wand-cursor.",
            },
        },
    },
} satisfies Meta<typeof WandPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    name: "Витрина",
};

export const ElderWand: Story = {
    name: "Бузинная палочка",
    render: () => (
        <>
            <Seed wand="elder" />
            <WandPicker />
        </>
    ),
};
