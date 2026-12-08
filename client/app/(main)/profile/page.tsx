"use client";

import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import {
    AtSign,
    Camera,
    Loader2,
    Mail,
    Save,
    Trash2,
    UserRound,
} from "lucide-react";

import { Container } from "@/components/shared/container";
import { Title } from "@/components/shared/title";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import { fileToAvatarDataUrl } from "@/lib/image";

export default function ProfilePage() {
    const { user, isLoading, isAuthenticated, setLoginOpen, updateProfile } =
        useAuth();
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [nickname, setNickname] = useState("");
    const [bio, setBio] = useState("");
    // undefined = untouched, null = remove the custom avatar, string = new avatar
    const [avatar, setAvatar] = useState<string | null | undefined>(undefined);
    const [avatarPreview, setAvatarPreview] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!user) {
            return;
        }
        setNickname(user.nickname ?? "");
        setBio(user.bio ?? "");
        setAvatar(undefined);
        setAvatarPreview(user.avatarUrl || user.photoUrl || "");
    }, [user]);

    if (isLoading) {
        return (
            <div className="pb-28 pt-10">
                <Container className="max-w-4xl space-y-6">
                    <Skeleton className="h-10 w-48" />
                    <div className="grid gap-6 md:grid-cols-[280px_1fr]">
                        <Skeleton className="h-80" />
                        <Skeleton className="h-80" />
                    </div>
                </Container>
            </div>
        );
    }

    if (!isAuthenticated || !user) {
        return (
            <div className="flex min-h-[70vh] items-center pb-28">
                <Container className="max-w-xl">
                    <Card>
                        <CardHeader className="text-center">
                            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                                <UserRound className="h-6 w-6" />
                            </div>
                            <CardTitle>Sign in to view your profile</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-5 text-center">
                            <p className="text-muted-foreground">
                                Log in to see your name, Telegram nickname,
                                photo, and bio.
                            </p>
                            <Button onClick={() => setLoginOpen(true)} size="lg">
                                Sign in
                            </Button>
                        </CardContent>
                    </Card>
                </Container>
            </div>
        );
    }

    const isTelegram = Boolean(user.telegramId);
    const displayName = user.name || user.username;
    const initials = displayName
        .split(" ")
        .map((part) => part[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    const canRemoveAvatar =
        avatar === null
            ? false
            : Boolean(avatar) || Boolean(user.hasCustomAvatar);
    const dirty =
        isTelegram &&
        (nickname.trim() !== (user.nickname ?? "") ||
            bio.trim() !== (user.bio ?? "") ||
            avatar !== undefined);
    const canSave =
        isTelegram && Boolean(nickname.trim()) && dirty && !isSaving;

    const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) {
            return;
        }

        try {
            setIsProcessing(true);
            const dataUrl = await fileToAvatarDataUrl(file);
            setAvatar(dataUrl);
            setAvatarPreview(dataUrl);
        } catch (error) {
            toast({
                title: "Could not use this image",
                description:
                    error instanceof Error
                        ? error.message
                        : "Please choose another file.",
                variant: "destructive",
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleRemoveAvatar = () => {
        setAvatar(null);
        setAvatarPreview(user.photoUrl || "");
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!canSave) {
            return;
        }

        try {
            setIsSaving(true);
            await updateProfile({
                nickname: nickname.trim(),
                bio: bio.trim(),
                ...(avatar !== undefined ? { avatar } : {}),
            });
        } catch {
            // The auth context already shows an error toast.
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="pb-28 pt-10">
            <Container className="max-w-4xl space-y-6">
                <div className="space-y-2">
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">
                        Account
                    </p>
                    <Title text="Profile" size="2xl" className="font-bold" />
                    <p className="text-muted-foreground">
                        Your name comes from Telegram. Nickname, photo, and bio
                        are shown across the site.
                    </p>
                </div>

                <div className="grid gap-6 md:grid-cols-[280px_1fr]">
                    <Card className="h-fit">
                        <CardContent className="flex flex-col items-center gap-4 p-6 text-center">
                            <Avatar className="h-28 w-28 text-3xl">
                                {avatarPreview && (
                                    <AvatarImage
                                        src={avatarPreview}
                                        alt={displayName}
                                    />
                                )}
                                <AvatarFallback className="bg-primary/10 text-primary">
                                    {initials || "?"}
                                </AvatarFallback>
                            </Avatar>

                            <div className="space-y-1">
                                <p className="text-lg font-semibold">
                                    {displayName}
                                </p>
                                {user.telegramUsername ? (
                                    <p className="text-sm text-muted-foreground">
                                        @{user.telegramUsername}
                                    </p>
                                ) : (
                                    <p className="text-sm text-muted-foreground">
                                        {user.email}
                                    </p>
                                )}
                                <Badge variant="secondary">
                                    {isTelegram ? "Telegram" : "Email account"}
                                </Badge>
                            </div>

                            {isTelegram && (
                                <>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="hidden"
                                        onChange={handleFile}
                                    />
                                    <div className="flex flex-wrap justify-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            disabled={isProcessing}
                                            onClick={() =>
                                                fileInputRef.current?.click()
                                            }
                                        >
                                            {isProcessing ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <Camera className="h-4 w-4" />
                                            )}
                                            Change photo
                                        </Button>
                                        {canRemoveAvatar && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={handleRemoveAvatar}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                Remove
                                            </Button>
                                        )}
                                    </div>
                                    <p className="text-xs text-muted-foreground">
                                        JPG, PNG or WebP. Resized to 256×256
                                        automatically.
                                    </p>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-xl">
                                Profile details
                            </CardTitle>
                            <CardDescription>
                                {isTelegram
                                    ? "Update how you appear on the site."
                                    : "This account was created with email and password."}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isTelegram ? (
                                <form
                                    onSubmit={handleSubmit}
                                    className="space-y-5"
                                >
                                    <div className="grid gap-4 sm:grid-cols-2">
                                        <div className="space-y-2">
                                            <Label htmlFor="profile-name">
                                                Name
                                            </Label>
                                            <Input
                                                id="profile-name"
                                                value={displayName}
                                                readOnly
                                                className="bg-muted/50"
                                            />
                                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <UserRound className="h-3 w-3" />
                                                Synced from Telegram
                                            </p>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="profile-telegram">
                                                Telegram username
                                            </Label>
                                            <Input
                                                id="profile-telegram"
                                                value={
                                                    user.telegramUsername
                                                        ? `@${user.telegramUsername}`
                                                        : "Not set"
                                                }
                                                readOnly
                                                className="bg-muted/50"
                                            />
                                            <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                                <AtSign className="h-3 w-3" />
                                                From your Telegram account
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="nickname">
                                            Nickname
                                        </Label>
                                        <Input
                                            id="nickname"
                                            value={nickname}
                                            onChange={(event) =>
                                                setNickname(event.target.value)
                                            }
                                            placeholder="How your name appears on the site"
                                            maxLength={64}
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Up to 64 characters.
                                        </p>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <Label htmlFor="bio">About</Label>
                                            <span className="text-xs text-muted-foreground">
                                                {bio.length}/500
                                            </span>
                                        </div>
                                        <Textarea
                                            id="bio"
                                            value={bio}
                                            onChange={(event) =>
                                                setBio(event.target.value)
                                            }
                                            placeholder="A few words about you"
                                            maxLength={500}
                                            rows={5}
                                        />
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3">
                                        <Button
                                            type="submit"
                                            disabled={!canSave}
                                        >
                                            {isSaving ? (
                                                <Loader2 className="h-4 w-4 animate-spin" />
                                            ) : (
                                                <Save className="h-4 w-4" />
                                            )}
                                            Save changes
                                        </Button>
                                        {dirty && (
                                            <span className="text-xs text-muted-foreground">
                                                Unsaved changes
                                            </span>
                                        )}
                                    </div>
                                </form>
                            ) : (
                                <div className="space-y-4 text-sm">
                                    <div className="space-y-1">
                                        <p className="text-muted-foreground">
                                            Username
                                        </p>
                                        <p className="font-medium">
                                            {user.username}
                                        </p>
                                    </div>
                                    {user.email && (
                                        <div className="space-y-1">
                                            <p className="flex items-center gap-1 text-muted-foreground">
                                                <Mail className="h-3 w-3" />
                                                Email
                                            </p>
                                            <p className="font-medium">
                                                {user.email}
                                            </p>
                                        </div>
                                    )}
                                    <p className="rounded-lg border bg-muted/40 p-3 text-muted-foreground">
                                        Nickname, photo, and bio editing is
                                        available for Telegram accounts.
                                    </p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </Container>
        </div>
    );
}
