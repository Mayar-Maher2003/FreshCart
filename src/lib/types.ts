// Response types for https://ecommerce.routemisr.com/api/v1
// (shapes checked against live responses)

export type PaginationMeta = {
  currentPage: number;
  numberOfPages: number;
  limit: number;
  nextPage?: number;
  prevPage?: number;
};

/** List endpoints: GET /categories, /brands, /products, ... */
export type ListResponse<T> = {
  results: number;
  metadata: PaginationMeta;
  data: T[];
};

/** Single-item endpoints: GET /categories/:id, /products/:id, ... */
export type ItemResponse<T> = { data: T };

export type Category = {
  _id: string;
  name: string;
  slug: string;
  image: string;
  createdAt: string;
  updatedAt: string;
};

export type Brand = {
  _id: string;
  name: string;
  slug: string;
  image: string;
  createdAt: string;
  updatedAt: string;
};

export type SubCategory = {
  _id: string;
  name: string;
  slug: string;
  /** Parent category id */
  category: string;
  createdAt: string;
  updatedAt: string;
};

/** Category/brand as embedded inside a product */
export type ProductRef = Pick<Category, "_id" | "name" | "slug" | "image">;

export type Review = {
  _id: string;
  review: string;
  rating: number;
  product: string;
  user: { _id: string; name: string };
  createdAt: string;
  updatedAt: string;
};

export type Product = {
  _id: string;
  id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  /** Present only when the product is on sale */
  priceAfterDiscount?: number;
  quantity: number;
  sold: number;
  imageCover: string;
  images: string[];
  ratingsAverage: number;
  ratingsQuantity: number;
  availableColors?: string[];
  category: ProductRef;
  brand: ProductRef;
  subcategory: Array<Pick<SubCategory, "_id" | "name" | "slug" | "category">>;
  createdAt: string;
  updatedAt: string;
};

/** GET /products/:id also returns reviews */
export type ProductDetails = Product & { reviews?: Review[] };

export type ProductSort =
  | "price"
  | "-price"
  | "-sold"
  | "-ratingsAverage"
  | "-createdAt"
  | "title";

export type ProductQuery = {
  category?: string;
  subcategory?: string;
  brand?: string;
  /** Only products with a priceAfterDiscount */
  offers?: boolean;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
  page?: number;
  limit?: number;
  keyword?: string;
};
