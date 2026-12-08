import type { Meta, StoryObj } from "@storybook/react-vite";
import { Hud } from "../app/(main)/practice/hp-story-book/components/hud";
import { Seed } from "./fixtures";

const meta = {
    title: "Компоненты/Панель волшебника",
    component: Hud,
    parameters: {
        docs: {
            description: {
                component:
                    "Плавающая панель: выбор факультета, ранг по очкам, текущая палочка и переключатели звука и сброса. Данные берёт из StorybookProvider, поэтому в превью всё интерактивно.",
            },
        },
    },
} satisfies Meta<typeof Hud>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    name: "Без факультета",
};

export const Sorted: Story = {
    name: "Распределён в Слизерин",
    render: () => (
        <>
            <Seed house="slytherin" />
            <Hud />
        </>
    ),
};

export const WithPoints: Story = {
    name: "120 очков",
    render: () => (
        <>
            <Seed points={120} />
            <Hud />
        </>
    ),
};

export const MaxRank: Story = {
    name: "Высший ранг",
    render: () => (
        <>
            <Seed house="ravenclaw" points={150} />
            <Hud />
        </>
    ),
};
