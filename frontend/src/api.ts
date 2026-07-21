import type {
  Cart,
  CategorySimple,
  CouponTemplate,
  CreateOrderRequest,
  LoginRequest,
  Order,
  Product,
  Promotion,
  SKU,
  SeckillActivity,
  SeckillActivityPublic,
  TokenResponse,
  UserCoupon,
  UserMe,
  UserProfileTag,
} from './types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000/api/v1';

function getAuthHeaders(): Record<string, string> {
  const token = localStorage.getItem('access_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const authHeaders = getAuthHeaders();
  const headers = new Headers(init?.headers);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  Object.entries(authHeaders).forEach(([key, value]) => {
    headers.set(key, value);
  });

  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers,
    ...init,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || 'Request failed');
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

// ====== Auth ======
export async function login(payload: LoginRequest): Promise<TokenResponse> {
  return request<TokenResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function register(payload: { username: string; password: string; email?: string }): Promise<{ message?: string }> {
  return request<{ message?: string }>('/users/register', {
    method: 'POST',
    body: JSON.stringify({
      username: payload.username,
      password: payload.password,
      email: payload.email,
    }),
  });
}

export async function logoutUser(): Promise<void> {
  const refreshToken = localStorage.getItem('refresh_token');
  await request('/auth/logout', {
    method: 'POST',
    body: refreshToken ? JSON.stringify({ refresh_token: refreshToken }) : undefined,
  });
}

// ====== Products ======
export async function getProducts(categoryId?: number, search?: string): Promise<Product[]> {
  const params = new URLSearchParams();
  if (categoryId) params.set('category_id', String(categoryId));
  if (search) params.set('search', search);
  const suffix = params.toString() ? `?${params.toString()}` : '';
  return request<Product[]>(`/products/${suffix}`);
}

export async function getProduct(productId: number): Promise<Product> {
  return request<Product>(`/products/${productId}`);
}

export async function getCategories(): Promise<CategorySimple[]> {
  return request<CategorySimple[]>('/categories/');
}

export async function searchProducts(query: string): Promise<Product[]> {
  const payload = await request<{ items?: Product[] }>(`/product-search/?q=${encodeURIComponent(query)}`);
  return payload.items ?? [];
}

// ====== SKUs ======
export async function getSKUs(productId: number): Promise<SKU[]> {
  return request<SKU[]>(`/skus/?product_id=${productId}`);
}

// ====== Cart ======
export async function getCart(): Promise<Cart> {
  return request<Cart>('/cart/');
}

export async function addToCart(skuId: number, quantity: number): Promise<Cart> {
  return request<Cart>('/cart/items', {
    method: 'POST',
    body: JSON.stringify({ sku_id: skuId, quantity }),
  });
}

export async function updateCartItem(itemId: number, quantity: number): Promise<Cart> {
  return request<Cart>(`/cart/items/${itemId}`, {
    method: 'PUT',
    body: JSON.stringify({ quantity }),
  });
}

export async function removeCartItem(itemId: number): Promise<Cart> {
  return request<Cart>(`/cart/items/${itemId}`, {
    method: 'DELETE',
  });
}

export async function clearCart(): Promise<Cart> {
  return request<Cart>('/cart/', {
    method: 'DELETE',
  });
}

// ====== Orders ======
export async function createOrder(payload: CreateOrderRequest): Promise<Order> {
  return request<Order>('/orders/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getOrderBySn(orderSn: string): Promise<Order> {
  return request<Order>(`/orders/${orderSn}`);
}

export async function cancelOrder(orderSn: string): Promise<Order> {
  return request<Order>(`/orders/${orderSn}/cancel`, {
    method: 'POST',
  });
}

export async function requestPayment(orderSn: string): Promise<{ payment_url: string }> {
  return request<{ payment_url: string }>(`/orders/${orderSn}/pay`, {
    method: 'POST',
  });
}

// ====== Promotions ======
export async function getPromotions(): Promise<Promotion[]> {
  return request<Promotion[]>('/promotions/');
}

// ====== Coupons ======
export async function getCouponTemplates(): Promise<CouponTemplate[]> {
  return request<{ items?: CouponTemplate[]; total?: number }>('/coupons/templates/').then((payload) => payload.items ?? []);
}

export async function getMyCoupons(): Promise<UserCoupon[]> {
  return request<{ items?: UserCoupon[]; total?: number }>('/coupons/my-coupons').then((payload) => payload.items ?? []);
}

export async function claimCoupon(templateId: number): Promise<UserCoupon> {
  return request<UserCoupon>(`/coupons/claim/${templateId}`, {
    method: 'POST',
  });
}

// ====== Seckill ======
export async function getSeckillActivities(): Promise<SeckillActivityPublic[]> {
  return request<SeckillActivityPublic[]>('/seckill/public/activities/');
}

export async function getSeckillActivity(activityId: number): Promise<SeckillActivity> {
  return request<SeckillActivity>(`/seckill/public/activities/${activityId}`);
}

export async function createSeckillOrder(activityId: number, payload: { sku_id: number; quantity: number; receiver_name: string; receiver_phone: string; receiver_address: string; notes?: string | null }): Promise<{ request_id: string }> {
  return request<{ request_id: string }>(`/seckill/activities/${activityId}/orders/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getSeckillOrderStatus(requestId: string): Promise<{ status: string; message?: string }> {
  return request<{ status: string; message?: string }>(`/seckill/public/orders/status/${requestId}`);
}

// ====== User Profile ======
export async function getCurrentUser(): Promise<UserMe> {
  return request<UserMe>('/users/me');
}

export async function getUserProfile(): Promise<UserProfileTag[]> {
  return request<UserProfileTag[]>('/user/profile/');
}

// ====== Recommendations ======
export async function getRecommendationsForUser(): Promise<SKU[]> {
  return request<SKU[]>('/recommendations/user/');
}
