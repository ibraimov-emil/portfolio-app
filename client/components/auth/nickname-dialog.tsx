"use client";

import { FormEvent, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";

interface NicknameDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function NicknameDialog({ open, onOpenChange }: NicknameDialogProps) {
    const { user, updateNickname } = useAuth();
    const [nickname, setNickname] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (open) {
            setNickname(user?.nickname ?? "");
            setIsSaving(false);
        }
    }, [open, user?.nickname]);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const value = nickname.trim();
        if (!value) {
            return;
        }
        try {
            setIsSaving(true);
            await updateNickname(value);
            onOpenChange(false);
        } catch {
            // The context already shows an error toast.
        } finally {
            setIsSaving(false);
        }
    };

    const missing = !user?.nickname;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {missing ? "Choose a nickname" : "Edit nickname"}
                    </DialogTitle>
                    <DialogDescription>
                        {missing
                            ? "Your Telegram account has no public username. Pick a name to show in your profile."
                            : "This nickname is shown in your profile. You can change it anytime."}
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <label htmlFor="nickname" className="text-sm font-medium">
                            Nickname
                        </label>
                        <Input
                            id="nickname"
                            value={nickname}
                            onChange={(event) => setNickname(event.target.value)}
                            placeholder="e.g. emil"
                            maxLength={64}
                            autoFocus
                        />
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={!nickname.trim() || isSaving}
                        >
                            {isSaving && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Save
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
