export type MenuItem = {
  slug: string;
  category: string;
  name: string;
  ingredients: string;
  size: string;
  priceUzs: number;
  image: string | null;
  isPreOrder: boolean;
  hasDoneness: boolean;
};

export type Category = { slug: string; name: string };

export const donenessLevels = ["Rare", "Medium Rare", "Medium", "Medium Well", "Well Done"];
