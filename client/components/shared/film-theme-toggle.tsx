"use client";

import * as React from "react";
import { Clapperboard, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useFilmTheme, type FilmTheme } from "@/components/shared/film-theme-provider";
import { cn } from "@/lib/utils";

const OPTIONS: Array<{ value: FilmTheme; labelKey: string; swatch: string }> = [
    {
        value: "default",
        labelKey: "filmThemeDefault",
        swatch: "linear-gradient(135deg, #ffffff 0 50%, #e5e7eb 50% 100%)",
    },
    {
        value: "pirates",
        labelKey: "filmThemePirates",
        swatch: "linear-gradient(135deg, #0b0d0f 0 50%, #b18a4e 50% 100%)",
    },
    {
        value: "hogwarts",
        labelKey: "filmThemeHogwarts",
        swatch: "linear-gradient(135deg, #170f07 0 50%, #c9a24a 50% 100%)",
    },
];

export function FilmThemeToggle() {
    const t = useTranslations("navbar");
    const { filmTheme, setFilmTheme, resetFilmTheme } = useFilmTheme();
    const active = filmTheme !== "default";

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className={cn(
                        "h-8 w-8 sm:h-10 sm:w-10",
                        active && "text-primary hover:text-primary"
                    )}
                    aria-label={t("filmTheme")}
                    title={t("filmTheme")}
                >
                    <Clapperboard className="h-[1.2rem] w-[1.2rem]" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>{t("filmTheme")}</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                    value={filmTheme}
                    onValueChange={(value) => setFilmTheme(value as FilmTheme)}
                >
                    {OPTIONS.map((option) => (
                        <DropdownMenuRadioItem
                            key={option.value}
                            value={option.value}
                            className="gap-2.5"
                        >
                            <span
                                aria-hidden="true"
                                className="h-3.5 w-3.5 shrink-0 rounded-full border border-border"
                                style={{ backgroundImage: option.swatch }}
                            />
                            <span>{t(option.labelKey)}</span>
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                    disabled={!active}
                    onClick={resetFilmTheme}
                    className="gap-2.5"
                >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t("filmThemeReset")}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
