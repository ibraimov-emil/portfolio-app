import type { Meta, StoryObj } from "@storybook/react-vite";
import { StoryBook } from "../app/(main)/practice/hp-story-book/components/story-book";
import { Seed } from "./fixtures";

const meta = {
    title: "Компоненты/Книга глав",
    component: StoryBook,
    parameters: {
        docs: {
            description: {
                component:
                    "Разворот книги: глава, цитата, абзацы и развилка с вариантами ответа. Каждая прочитанная глава даёт очки, выбор фиксируется в состоянии и сохраняется между визитами.",
            },
        },
    },
} satisfies Meta<typeof StoryBook>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FirstChapter: Story = {
    name: "Первая глава",
};

export const Progress: Story = {
    name: "Три главы прочитаны",
    render: () => (
        <>
            <Seed chapters={3} />
            <StoryBook />
        </>
    ),
    parameters: {
        controls: { disable: true },
    },
};
