const AVATAR_SIZE = 256;

function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("Could not read the image."));
        image.src = src;
    });
}

/**
 * Downscale a picked image to a small square JPEG data URL.
 *
 * Avatars are stored in the database (Vercel functions cannot persist files),
 * so keeping them tiny matters: 256px is enough for the profile page and the
 * navigation menu.
 */
export async function fileToAvatarDataUrl(file: File): Promise<string> {
    if (!file.type.startsWith("image/")) {
        throw new Error("Please choose an image file.");
    }
    if (file.size > 5 * 1024 * 1024) {
        throw new Error("Image must be 5 MB or smaller.");
    }

    const objectUrl = URL.createObjectURL(file);
    try {
        const image = await loadImage(objectUrl);
        const canvas = document.createElement("canvas");
        canvas.width = AVATAR_SIZE;
        canvas.height = AVATAR_SIZE;
        const context = canvas.getContext("2d");
        if (!context) {
            throw new Error("Could not process the image.");
        }

        // Cover-crop the image and flatten transparency onto white.
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
        const scale = Math.max(
            AVATAR_SIZE / image.width,
            AVATAR_SIZE / image.height,
        );
        const width = image.width * scale;
        const height = image.height * scale;
        context.drawImage(
            image,
            (AVATAR_SIZE - width) / 2,
            (AVATAR_SIZE - height) / 2,
            width,
            height,
        );

        return canvas.toDataURL("image/jpeg", 0.85);
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}
