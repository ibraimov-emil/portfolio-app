"use client";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/shared/theme-provider";
import {MoonIcon, SunIcon} from "lucide-react";

export function ModeToggle() {
    const { theme, setTheme } = useTheme();

    return (
        <Button
            variant="ghost"
            type="button"
            size="icon"
            className="h-8 w-8 px-0 sm:h-10 sm:w-10"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
            <SunIcon className="h-[1.2rem] w-[1.2rem] text-neutral-800 dark:hidden dark:text-neutral-200" />
            <MoonIcon className="hidden h-[1.2rem] w-[1.2rem] text-neutral-800 dark:block dark:text-neutral-200" />
        </Button>
    );
}
