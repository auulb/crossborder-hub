import {
  PlatformApiError,
  type AuthResult,
  type Platform,
  type PlatformAdapter,
  type PlatformCredentials,
  type PlatformOrder,
  type PlatformProduct,
  type SyncResult,
} from "./types";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** 通用重试包装：指数退避，模拟真实平台 API 的容错处理 */
async function withRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (error instanceof PlatformApiError && !error.retryable) break;
      if (attempt < retries) await sleep(100 * 2 ** attempt);
    }
  }
  throw lastError;
}

const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const CATALOG: [string, string, number][] = [
  ["Foldable Storage Box Set of 3", "Storage", 18.9],
  ["Bamboo Kitchen Organizer Rack", "Kitchen", 26.5],
  ["Silicone Heat Resistant Gloves", "Kitchen", 12.9],
  ["LED Motion Sensor Night Light", "Lighting", 15.9],
  ["Memory Foam Neck Pillow", "Bedding", 32.0],
  ["Nordic Linen Pillow Covers", "Bedding", 19.9],
  ["Multi-purpose Cleaning Brush Kit", "Cleaning", 14.5],
  ["Vacuum Compression Bags 8pcs", "Storage", 22.9],
  ["Stainless Steel Tumbler 500ml", "Kitchen", 21.0],
  ["Cordless Electric Mop", "Cleaning", 79.9],
];
const CUSTOMERS = ["Emily Carter", "James Wilson", "Olivia Brown", "Noah Davis", "Ava Martinez", "Liam Taylor", "Sophia Anderson", "Ethan Thomas"];

/** 平台适配器基类：封装鉴权、重试、限流、响应归一化 */
abstract class BaseAdapter implements PlatformAdapter {
  abstract readonly platform: Platform;
  abstract readonly displayName: string;
  private requestCount = 0;

  protected async request<T>(path: string, build: () => T): Promise<T> {
    await sleep(rand(60, 180));
    this.requestCount += 1;
    if (Math.random() < 0.015) {
      throw new PlatformApiError(`${this.displayName} API 限流：${path}`, this.platform, "RATE_LIMIT_EXCEEDED");
    }
    return build();
  }

  async authorize(code: string): Promise<AuthResult> {
    return withRetry(() =>
      this.request("/oauth/token", () => {
        if (!code || code.length < 6) {
          throw new PlatformApiError("授权码无效", this.platform, "INVALID_CODE", false);
        }
        const shopId = `${this.platform.toUpperCase()}-${rand(100000, 999999)}`;
        return {
          accessToken: `atk_${Date.now().toString(36)}${rand(1000, 9999)}`,
          refreshToken: `rtk_${Date.now().toString(36)}${rand(1000, 9999)}`,
          expiresIn: 86400,
          shopId,
          shopName: `${this.displayName} 店铺 ${shopId.slice(-4)}`,
        };
      }),
    );
  }

  async refreshToken(): Promise<AuthResult> {
    return withRetry(() =>
      this.request("/oauth/refresh", () => ({
        accessToken: `atk_${Date.now().toString(36)}`,
        refreshToken: `rtk_${Date.now().toString(36)}`,
        expiresIn: 86400,
        shopId: "",
        shopName: "",
      })),
    );
  }

  protected buildProducts(credentials: PlatformCredentials, count = 10): PlatformProduct[] {
    return Array.from({ length: count }, (_, i) => {
      const [title, category, basePrice] = pick(CATALOG);
      return {
        platformProductId: `${this.platform.toUpperCase()}${rand(10000000, 99999999)}`,
        title,
        sku: `${this.platform.slice(0, 2).toUpperCase()}-${String(i + 1).padStart(3, "0")}`,
        category,
        price: Math.round((basePrice + rand(-300, 500) / 100) * 100) / 100,
        currency: credentials.region === "德国" ? "EUR" : "USD",
        stock: rand(0, 260),
        status: rand(0, 9) === 0 ? "draft" : rand(0, 9) === 0 ? "out_of_stock" : "active",
      };
    });
  }

  protected buildOrders(credentials: PlatformCredentials, count = 8): PlatformOrder[] {
    return Array.from({ length: count }, (_, i) => {
      const [title] = pick(CATALOG);
      const statusRoll = rand(0, 9);
      const status = statusRoll < 5 ? "completed" : statusRoll < 8 ? "shipped" : "pending";
      return {
        platformOrderId: `${this.orderPrefix()}${rand(100000, 999999)}`,
        customer: pick(CUSTOMERS),
        productTitle: title,
        amount: Math.round((15 + rand(0, 9500) / 100) * 100) / 100,
        currency: "USD",
        status,
        logisticsCompany: status === "pending" ? undefined : pick(["DHL Express", "FedEx IP", "云途物流", "4PX 递四方"]),
        trackingNo: status === "pending" ? undefined : `${pick(["DHL", "FDX", "YT", "4PX"])}${rand(100000000, 999999999)}`,
        country: credentials.region || "美国",
        purchasedAt: Date.now() - rand(1, 72) * 3_600_000 + i * 1000,
      };
    });
  }

  protected abstract orderPrefix(): string;

  abstract fetchProducts(credentials: PlatformCredentials, cursor?: string): Promise<SyncResult<PlatformProduct>>;
  abstract fetchOrders(credentials: PlatformCredentials, cursor?: string): Promise<SyncResult<PlatformOrder>>;

  async shipOrder(orderId: string, company: string, trackingNo: string): Promise<{ success: boolean; message: string }> {
    return withRetry(() =>
      this.request("/orders/ship", () => ({
        success: true,
        message: `${this.displayName} 订单 ${orderId} 已发货，物流：${company} ${trackingNo}`,
      })),
    );
  }
}

export class TikTokAdapter extends BaseAdapter {
  readonly platform = "tiktok" as const;
  readonly displayName = "TikTok Shop";
  protected orderPrefix() { return "TT"; }

  async fetchProducts(credentials: PlatformCredentials): Promise<SyncResult<PlatformProduct>> {
    return withRetry(() => {
      const start = Date.now();
      return this.request("/products/list", () => {
        const data = this.buildProducts(credentials, 8).map((p) => ({
          ...p, title: `${p.title} #TikTokMadeMeBuyIt`,
        }));
        return { data, total: data.length, durationMs: Date.now() - start, cursor: `next_${Date.now()}` };
      });
    });
  }

  async fetchOrders(credentials: PlatformCredentials): Promise<SyncResult<PlatformOrder>> {
    return withRetry(() => {
      const start = Date.now();
      return this.request("/orders/list", () => {
        const data = this.buildOrders(credentials, 6);
        return { data, total: data.length, durationMs: Date.now() - start };
      });
    });
  }
}

export class AmazonAdapter extends BaseAdapter {
  readonly platform = "amazon" as const;
  readonly displayName = "Amazon SP-API";
  protected orderPrefix() { return "AMZ"; }

  async fetchProducts(credentials: PlatformCredentials): Promise<SyncResult<PlatformProduct>> {
    return withRetry(() => {
      const start = Date.now();
      return this.request("/catalog/2022-04-01/items", () => {
        const data = this.buildProducts(credentials, 10).map((p) => ({
          ...p, platformProductId: `B0${rand(10000000, 99999999)}`,
        }));
        return { data, total: data.length, durationMs: Date.now() - start, cursor: `page_${rand(1, 9)}` };
      });
    });
  }

  async fetchOrders(credentials: PlatformCredentials): Promise<SyncResult<PlatformOrder>> {
    return withRetry(() => {
      const start = Date.now();
      return this.request("/orders/v0/orders", () => {
        const data = this.buildOrders(credentials, 9);
        return { data, total: data.length, durationMs: Date.now() - start, cursor: `token_${Date.now()}` };
      });
    });
  }
}

export class IndependentAdapter extends BaseAdapter {
  readonly platform = "independent" as const;
  readonly displayName = "Shopify Admin API";
  protected orderPrefix() { return "#"; }

  async fetchProducts(credentials: PlatformCredentials): Promise<SyncResult<PlatformProduct>> {
    return withRetry(() => {
      const start = Date.now();
      return this.request("/admin/api/products.json", () => {
        const data = this.buildProducts(credentials, 7);
        return { data, total: data.length, durationMs: Date.now() - start, cursor: `since_${Date.now()}` };
      });
    });
  }

  async fetchOrders(credentials: PlatformCredentials): Promise<SyncResult<PlatformOrder>> {
    return withRetry(() => {
      const start = Date.now();
      return this.request("/admin/api/orders.json", () => {
        const data = this.buildOrders(credentials, 5);
        return { data, total: data.length, durationMs: Date.now() - start };
      });
    });
  }
}
