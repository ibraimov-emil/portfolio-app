"use client";

import Link from "next/link";
import { LogOut, UserRound } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/auth-context";

export function UserMenu() {
    const { user, logout } = useAuth();

    if (!user) return null;

    const displayName = user.name || user.username;
    const initials = displayName
        .split(" ")
        .map((part) => part[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    const secondary = user.telegramUsername
        ? `@${user.telegramUsername}`
        : user.email;

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative h-8 w-8 rounded-full sm:h-12 sm:w-12">
                    <Avatar className="h-7 w-7 sm:h-10 sm:w-10">
                        {user.avatarUrl && (
                            <AvatarImage src={user.avatarUrl} alt={displayName} />
                        )}
                        <AvatarFallback className="bg-primary text-primary-foreground">
                            {initials || "?"}
                        </AvatarFallback>
                    </Avatar>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60 mb-3">
                <DropdownMenuLabel>
                    <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">{displayName}</p>
                        {secondary && (
                            <p className="text-xs leading-none text-muted-foreground">
                                {secondary}
                            </p>
                        )}
                    </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="cursor-pointer">
                    <Link href="/profile">
                        <UserRound className="mr-2 h-4 w-4" />
                        <span>Profile</span>
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={logout} className={`cursor-pointer`}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Log out</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
