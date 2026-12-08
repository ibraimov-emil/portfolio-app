import type { Meta, StoryObj } from "@storybook/react-vite";
import { Secrets } from "../app/(main)/practice/hp-story-book/components/secrets";
import { Seed } from "./fixtures";

const meta = {
    title: "Компоненты/Секреты",
    component: Secrets,
    parameters: {
        docs: {
            description: {
                component:
                    "Карта Мародёров с паролем, патронус по счастливому воспоминанию и витрина достижений. Все три блока реактивны и связаны с общим состоянием.",
            },
        },
    },
} satisfies Meta<typeof Secrets>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    name: "Карта и патронус",
};

export const WithAchievements: Story = {
    name: "С достижениями",
    render: () => (
        <>
            <Seed house="gryffindor" points={110} />
            <Secrets />
        </>
    ),
};
