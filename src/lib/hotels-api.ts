const API_BASE = "https://demohotelsapi.pythonanywhere.com";

export interface Hotel {
  id: number;
  name: string;
  price: string;
  thumbnail: string;
  rating: number;
  location: string;
  description: string;
  photos: string[];
}

export interface HotelListResponse {
  status: number;
  count: number;
  returned: number;
  message: string;
  data: Hotel[];
}

export interface HotelDetailResponse {
  status: number;
  message: string;
  data: Hotel;
}

export interface HotelListParams {
  search?: string;
  location?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  maxRating?: number;
  orderBy?: string;
  limit?: number;
  skip?: number;
}

function buildQuery(params: HotelListParams): string {
  const q = new URLSearchParams();
  if (params.search) q.set("search", params.search);
  if (params.location) q.set("location", params.location);
  if (params.minPrice != null) q.set("min_price", String(params.minPrice));
  if (params.maxPrice != null) q.set("max_price", String(params.maxPrice));
  if (params.minRating != null) q.set("min_rating", String(params.minRating));
  if (params.maxRating != null) q.set("max_rating", String(params.maxRating));
  if (params.orderBy) q.set("order_by", params.orderBy);
  if (params.limit != null) q.set("limit", String(params.limit));
  if (params.skip != null) q.set("skip", String(params.skip));
  const s = q.toString();
  return s ? `?${s}` : "";
}

export async function fetchHotels(params: HotelListParams): Promise<HotelListResponse> {
  const res = await fetch(`${API_BASE}/hotels/${buildQuery(params)}`);
  if (!res.ok) throw new Error(`Failed to load hotels (${res.status})`);
  return res.json();
}

export async function fetchHotel(id: string | number): Promise<Hotel> {
  const res = await fetch(`${API_BASE}/hotels/${id}/`);
  if (!res.ok) throw new Error(`Failed to load hotel (${res.status})`);
  const json = (await res.json()) as HotelDetailResponse | Hotel;
  return "data" in (json as HotelDetailResponse)
    ? (json as HotelDetailResponse).data
    : (json as Hotel);
}
