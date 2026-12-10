"use client";

import { useStorybook } from "../storybook-context";
import styles from "../hp-storybook.module.css";

export function Toasts() {
    const { toasts, dismissToast, t } = useStorybook();

    return (
        <div className={styles.toastViewport} aria-live="polite" aria-atomic="false">
            {toasts.map((toast) => (
                <button
                    key={toast.id}
                    type="button"
                    className={styles.toast}
                    data-tone={toast.tone}
                    onClick={() => dismissToast(toast.id)}
                    title={t("Закрыть")}
                >
                    <span className={styles.toastDot} aria-hidden="true" />
                    <span>{toast.text}</span>
                </button>
            ))}
        </div>
    );
}
