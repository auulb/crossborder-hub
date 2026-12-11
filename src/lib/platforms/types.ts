export type Platform = "tiktok" | "amazon" | "independent";
export type SyncAction = "product" | "order" | "auth" | "content";
export type SyncStatus = "success" | "failed" | "warning";

export interface PlatformCredentials {
  appKey: string;
  appSecret: string;
  accessToken?: string;
  refreshToken?: string;
  shopId: string;
  region: string;
}

export interface PlatformProduct {
  platformProductId: string;
  title: string;
  sku: string;
  category: string;
  price: number;
  currency: string;
  stock: number;
  status: "active" | "draft" | "out_of_stock";
}

export interface PlatformOrder {
  platformOrderId: string;
  customer: string;
  productTitle: string;
  amount: number;
  currency: string;
  status: "pending" | "shipped" | "completed" | "cancelled";
  logisticsCompany?: string;
  trackingNo?: string;
  country: string;
  purchasedAt: number;
}

export interface AuthResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  shopId: string;
  shopName: string;
}

export interface SyncResult<T> {
  data: T[];
  total: number;
  durationMs: number;
  cursor?: string;
}

/** 统一平台适配器接口：屏蔽各平台 API 差异，便于业务层复用 */
export interface PlatformAdapter {
  readonly platform: Platform;
  readonly displayName: string;
  authorize(code: string): Promise<AuthResult>;
  refreshToken(refreshToken: string): Promise<AuthResult>;
  fetchProducts(credentials: PlatformCredentials, cursor?: string): Promise<SyncResult<PlatformProduct>>;
  fetchOrders(credentials: PlatformCredentials, cursor?: string): Promise<SyncResult<PlatformOrder>>;
  shipOrder(orderId: string, company: string, trackingNo: string): Promise<{ success: boolean; message: string }>;
}

/** 平台 API 调用异常：带平台名与错误码，方便日志归因 */
export class PlatformApiError extends Error {
  constructor(
    message: string,
    public readonly platform: Platform,
    public readonly code: string,
    public readonly retryable: boolean = true,
  ) {
    super(message);
    this.name = "PlatformApiError";
  }
}
