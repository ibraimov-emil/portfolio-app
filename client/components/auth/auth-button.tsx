"use client";

import { useState } from "react";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { UserMenu } from "./user-menu";
import { NicknameDialog } from "./nickname-dialog";
import { LoginDialog } from "./login-dialog";
import { RegisterDialog } from "./register-dialog";
import { Skeleton } from "@/components/ui/skeleton";

export function AuthButton() {
    const {
        isAuthenticated,
        isLoading,
        loginOpen,
        setLoginOpen,
        nicknameDialogOpen,
        setNicknameDialogOpen,
    } = useAuth();
    const [registerOpen, setRegisterOpen] = useState(false);

    const handleSwitchToRegister = () => {
        setLoginOpen(false);
        setRegisterOpen(true);
    };

    const handleSwitchToLogin = () => {
        setRegisterOpen(false);
        setLoginOpen(true);
    };

    if (isLoading) {
        return <Skeleton className="h-8 w-8 rounded-full sm:h-12 sm:w-12" />;
    }

    if (isAuthenticated) {
        return (
            <>
                <UserMenu />
                <NicknameDialog
                    open={nicknameDialogOpen}
                    onOpenChange={setNicknameDialogOpen}
                />
            </>
        );
    }

    return (
        <>
            <Button
                variant="ghost"
                size="icon"
                onClick={() => setLoginOpen(true)}
                className="h-8 w-8 sm:h-12 sm:w-12"
            >
                <LogIn className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>

            <LoginDialog
                open={loginOpen}
                onOpenChange={setLoginOpen}
                onSwitchToRegister={handleSwitchToRegister}
            />

            <RegisterDialog
                open={registerOpen}
                onOpenChange={setRegisterOpen}
                onSwitchToLogin={handleSwitchToLogin}
            />
        </>
    );
}