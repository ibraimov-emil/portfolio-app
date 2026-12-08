import { fileURLToPath } from "node:url";
import { mergeConfig } from "vite";
import type { StorybookConfig } from "@storybook/react-vite";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));

const config: StorybookConfig = {
    stories: [
        "../storybook/**/*.mdx",
        "../storybook/**/*.stories.@(ts|tsx)",
    ],
    addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
    framework: {
        name: "@storybook/react-vite",
        options: {},
    },
    // The built Storybook lives inside Next.js `public/`, so copying `public/`
    // again would recurse into the output directory. Keep an empty static dir.
    staticDirs: ["../storybook/public"],
    core: {
        disableTelemetry: true,
    },
    docs: {
        defaultName: "Документация",
    },
    viteFinal: async (viteConfig) =>
        mergeConfig(viteConfig, {
            // Relative asset URLs let the static build run from
            // /practice/story-book-package-harry-potter/ instead of the domain root.
            base: "./",
            resolve: {
                alias: {
                    "@": projectRoot,
                },
            },
        }),
};

export default config;
