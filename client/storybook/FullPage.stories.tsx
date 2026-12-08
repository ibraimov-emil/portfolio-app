import type { Meta, StoryObj } from "@storybook/react-vite";
import HpStoryBook from "../app/(main)/practice/hp-story-book/hp-story-book";
import { ResetStoryStorage, STORY_STORAGE_KEY } from "./fixtures";

const meta = {
    title: "Экраны/Страница целиком",
    component: HpStoryBook,
    parameters: {
        hpFrame: false,
        layout: "fullscreen",
        controls: { disable: true },
        docs: {
            description: {
                component:
                    "Полная композиция страницы: фон, HUD, шляпа, книга, заклинания, палочки, секреты и подвал. Та же сборка отдаётся по адресу /practice/hp-story-book.",
            },
        },
    },
} satisfies Meta<typeof HpStoryBook>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FullPage: Story = {
    name: "Все секции",
    render: () => (
        <>
            <ResetStoryStorage />
            <HpStoryBook storageKey={STORY_STORAGE_KEY} />
        </>
    ),
};
