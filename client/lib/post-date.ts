import { format, parseISO } from "date-fns";
import { enUS, ru } from "date-fns/locale";

export function formatPostDate(iso: string, locale: string = "en") {
    try {
        const date = parseISO(iso);
        return format(date, "d MMM yyyy", {
            locale: locale.startsWith("ru") ? ru : enUS,
        });
    } catch {
        return iso;
    }
}
