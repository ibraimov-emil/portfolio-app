import type { Meta, StoryObj } from "@storybook/react-vite";
import { SortingHat } from "../app/(main)/practice/hp-story-book/components/sorting-hat";
import { Seed } from "./fixtures";

const meta = {
    title: "Компоненты/Распределяющая шляпа",
    component: SortingHat,
    parameters: {
        docs: {
            description: {
                component:
                    "Квиз из шести вопросов: каждый ответ добавляет балл факультету, шляпа думает 2.3 секунды и объявляет победителя. При уже выбранном факультете сразу показывает результат и кнопку «пройти заново».",
            },
        },
    },
} satisfies Meta<typeof SortingHat>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    name: "Церемония",
};

export const AlreadySorted: Story = {
    name: "Результат: Гриффиндор",
    render: () => (
        <>
            <Seed house="gryffindor" />
            <SortingHat />
        </>
    ),
};

export const HufflepuffResult: Story = {
    name: "Результат: Пуффендуй",
    render: () => (
        <>
            <Seed house="hufflepuff" />
            <SortingHat />
        </>
    ),
};
