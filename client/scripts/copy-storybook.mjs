import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Storybook writes to `storybook-static/` because `public/` is one of its
 * default static dirs: building straight into `public/` makes Storybook copy
 * the output into itself (ERR_FS_CP_EINVAL). The finished build is copied to
 * the route Next.js serves it from.
 */

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(projectRoot, "storybook-static");
const route = "/practice/story-book-package-harry-potter";
const destination = resolve(projectRoot, `public${route}`);

if (!existsSync(source)) {
    console.error(`Storybook build not found: ${source}`);
    process.exit(1);
}

rmSync(destination, { recursive: true, force: true });
mkdirSync(dirname(destination), { recursive: true });
cpSync(source, destination, { recursive: true });

// The route is served from a directory URL without a trailing slash, so the
// manager would resolve ./sb-manager/... one level too high. The base tag must
// stay at the very top of <head>: later preloads and fonts need it as well.
const indexPath = resolve(destination, "index.html");
const baseTag = `<base href="${route}/" />`;
const html = readFileSync(indexPath, "utf8");
if (!html.includes(baseTag)) {
    writeFileSync(
        indexPath,
        html.replace(/<head([^>]*)>/i, `<head$1>\n    ${baseTag}`),
        "utf8"
    );
}

console.log(`Storybook copied to ${destination}`);
