export type CloudinaryPreset = 'thumb' | 'card' | 'hero';

export const CLOUDINARY_CLOUD_NAME: 'o2pfmu7m';
export const CLOUDINARY_PRESETS: Readonly<Record<CloudinaryPreset, string>>;

export function resolveCloudinaryPreset(presetOrWidth?: CloudinaryPreset | number): CloudinaryPreset;
export function buildCloudinaryUrl(url: string, presetOrWidth?: CloudinaryPreset | number): string;
export function buildCloudinaryUrl(url: string | undefined | null, presetOrWidth?: CloudinaryPreset | number): string;
