import type { ReactNode } from "react";
import {Github, Home, User, FileText, FlaskConical, Newspaper, Wrench} from "lucide-react";

export type NavItem = {
    key: 'home' | 'labs' | 'blog' | 'tools' | 'about' | 'resume';
    href: string;
    icon: ReactNode;
};

export const NAVBAR: {
    main: NavItem[];
    social: { name: string; href: string; icon: ReactNode }[];
} = {
    main: [
        {
            key: 'home',
            href: '/',
            icon: <Home />,
        },
        {
            key: 'labs',
            href: '/labs',
            icon: <FlaskConical />,
        },
        {
            key: 'blog',
            href: '/blog',
            icon: <Newspaper />,
        },
        {
            key: 'tools',
            href: '/tools',
            icon: <Wrench />,
        },
        {
            key: 'about',
            href: '/about',
            icon: <User />,
        },
        {
            key: 'resume',
            href: '/cv',
            icon: <FileText />,
        },
    ],
    social: [
        {
            name: 'GitHub',
            href: 'https://github.com/ibraimov-emil',
            icon: <Github />,
        },
    ],
};
