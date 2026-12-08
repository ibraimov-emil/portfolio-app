export interface User {
    id: number;
    username: string;
    nickname?: string;
    name?: string;
    bio?: string;
    telegramUsername?: string;
    avatarUrl?: string;
    hasCustomAvatar?: boolean;
    email: string;
    provider: string;
    confirmed: boolean;
    blocked: boolean;
    createdAt: string;
    updatedAt: string;
    telegramId?: number | null;
    photoUrl?: string;
    source?: "strapi" | "telegram";
}

export interface ProfileUpdate {
    nickname?: string;
    bio?: string;
    avatar?: string | null;
}

export interface AuthResponse {
    jwt: string;
    user: User;
}

export interface LoginCredentials {
    identifier: string; // email or username
    password: string;
}

export interface RegisterCredentials {
    username: string;
    email: string;
    password: string;
}

export interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    loginOpen: boolean;
    isAuthenticated: boolean;
    nicknameDialogOpen: boolean;
    login: (credentials: LoginCredentials) => Promise<void>;
    register: (credentials: RegisterCredentials) => Promise<void>;
    loginWithTelegramWidget: (payload: Record<string, string>) => Promise<void>;
    loginWithTelegramWebApp: () => Promise<void>;
    refreshTelegramSession: () => Promise<void>;
    updateProfile: (payload: ProfileUpdate) => Promise<void>;
    updateNickname: (nickname: string) => Promise<void>;
    logout: () => Promise<void>;
    setLoginOpen: (value: boolean) => void;
    setNicknameDialogOpen: (value: boolean) => void;
}