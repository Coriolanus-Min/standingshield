export type ProductImageKind = "light-studio" | "dark-cutout" | "photo";

export function getProductImageKind(src: string): ProductImageKind {
  if (src.includes("_main")) return "light-studio";
  if (
    src.startsWith("/images/tech_tumbler") ||
    src.endsWith("tumbler_oatmeal_studio.png")
  ) {
    return "dark-cutout";
  }
  return "photo";
}

export const LIGHT_STUDIO_STAGE =
  "bg-[radial-gradient(circle_at_50%_35%,#f8f7f4_0%,#e8e6e0_100%)]";
export const DARK_IMAGE_STAGE = "bg-[#14181f]";
