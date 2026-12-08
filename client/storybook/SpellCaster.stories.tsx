import type { Meta, StoryObj } from "@storybook/react-vite";
import { SpellCaster } from "../app/(main)/practice/hp-story-book/components/spell-caster";

const meta = {
    title: "Компоненты/Заклинания",
    component: SpellCaster,
    parameters: {
        docs: {
            description: {
                component:
                    "Сетка из двенадцати заклинаний. Клик запускает частицы на canvas, открывает карточку заклинания и, при включённом звуке, короткий синтезированный аккорд через WebAudio.",
            },
        },
    },
} satisfies Meta<typeof SpellCaster>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    name: "Все заклинания",
};
