import hiddenPublicItems from "../../../data/menu/hidden-public-items.json";

const hiddenSlugs = new Set(hiddenPublicItems);

export const isHiddenPublicMenuItem = (slug: string) => hiddenSlugs.has(slug);
