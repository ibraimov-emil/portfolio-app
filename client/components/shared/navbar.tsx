"use client";

import React from 'react'
import {Dock, DockIcon} from "@/components/magicui/dock";
import Link from "next/link";
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from "@/components/ui/tooltip";
import {NAVBAR} from "@/data";
import {cn} from "@/lib/utils";
import {buttonVariants} from "@/components/ui/button";
import {Separator} from "@/components/ui/separator";
import {ModeToggle} from "@/components/shared/mode-toggle";
import {AuthButton} from "@/components/auth/auth-button";
import {LanguageToggle} from "@/components/shared/language-toggle";
import {useTranslations} from "next-intl";

const Navbar = () => {
    const t = useTranslations('navbar');

    return (
        <div
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto mb-4 flex origin-bottom h-full max-h-14">
            <div
                className="fixed bottom-0 inset-x-0 h-16 w-full bg-background to-transparent backdrop-blur-lg [-webkit-mask-image:linear-gradient(to_top,black,transparent)] dark:bg-background"></div>
            <TooltipProvider delayDuration={0}>
                <Dock
                    className="z-50 pointer-events-auto relative mx-auto flex min-h-full h-full items-center px-1 bg-background [box-shadow:0_0_0_1px_rgba(0,0,0,.03),0_2px_4px_rgba(0,0,0,.05),0_12px_24px_rgba(0,0,0,.05)] transform-gpu dark:[border:1px_solid_rgba(255,255,255,.1)] dark:[box-shadow:0_-20px_80px_-20px_#ffffff1f_inset] ">
                    {NAVBAR.main.map((item) => (
                        <DockIcon key={item.href} className={'mx-1 sm:mx-2'}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Link
                                        href={item.href}
                                        className={cn(
                                            buttonVariants({variant: "ghost", size: "icon"}),
                                            "size-12 flex flex-col px-1 pt-[2px] text-[10px] sm:text-xs"
                                        )}
                                    >
                                        {item.icon}
                                        <p className="leading-none truncate max-w-[3.25rem]">{t(item.key)}</p>
                                    </Link>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t(item.key)}</p>
                                </TooltipContent>
                            </Tooltip>
                        </DockIcon>
                    ))}
                    <Separator orientation="vertical" className="h-full"/>
                    {NAVBAR.social.map((item) => (
                        <DockIcon key={item.name}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Link
                                        href={item.href}
                                        target={item.href.startsWith('http') ? '_blank' : undefined}
                                        rel={item.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                                        className={cn(
                                            buttonVariants({variant: "ghost", size: "icon"}),
                                            "size-12"
                                        )}
                                    >
                                        {item.icon}
                                    </Link>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{item.name}</p>
                                </TooltipContent>
                            </Tooltip>
                        </DockIcon>
                    ))}
                    <Separator orientation="vertical" className="h-full py-2"/>
                    <DockIcon>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <LanguageToggle/>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>{t('language')}</p>
                            </TooltipContent>
                        </Tooltip>
                    </DockIcon>
                    <Separator orientation="vertical" className="h-full py-2"/>
                    <DockIcon>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <ModeToggle/>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>{t('theme')}</p>
                            </TooltipContent>
                        </Tooltip>
                    </DockIcon>
                    <Separator orientation="vertical" className="h-full py-2"/>
                    <DockIcon>
                        <AuthButton />
                    </DockIcon>
                </Dock>
            </TooltipProvider>
        </div>
    )
}
export default Navbar
