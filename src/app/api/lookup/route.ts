import { NextResponse } from "next/server";

const SOURCE = "Open Products Facts";
const SOURCE_HOME = "https://world.openproductsfacts.org";
const FIELDS = [
  "product_name",
  "brands",
  "categories",
  "quantity",
  "countries",
  "image_url",
  "code",
].join(",");

interface CatalogProduct {
  product_name?: unknown;
  brands?: unknown;
  categories?: unknown;
  quantity?: unknown;
  countries?: unknown;
  image_url?: unknown;
}

interface CatalogResponse {
  status?: number;
  product?: CatalogProduct;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export async function GET(request: Request) {
  const barcode = new URL(request.url).searchParams.get("barcode")?.trim() ?? "";
  if (!/^\d{8,14}$/.test(barcode)) {
    return NextResponse.json(
      { error: "Enter a product barcode containing 8 to 14 digits." },
      { status: 400 }
    );
  }

  const url = new URL(`${SOURCE_HOME}/api/v3/product/${encodeURIComponent(barcode)}`);
  url.searchParams.set("fields", FIELDS);
  url.searchParams.set("product_type", "all");

  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "SmartProductAuthentication/0.1 (https://github.com/SanjeevRahulS/Smart-Authenticity-Platform)",
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "The online product catalog is temporarily unavailable." },
        { status: 503 }
      );
    }

    const data = (await response.json()) as CatalogResponse;
    const product = data.status === 1 ? data.product : undefined;
    const sourceUrl = `${SOURCE_HOME}/product/${encodeURIComponent(barcode)}`;

    return NextResponse.json({
      barcode,
      found: Boolean(product),
      source: SOURCE,
      sourceUrl,
      product: product
        ? {
            name: text(product.product_name),
            brand: text(product.brands),
            categories: text(product.categories),
            quantity: text(product.quantity),
            countries: text(product.countries),
            imageUrl: text(product.image_url),
          }
        : null,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reach the online product catalog. Please try again." },
      { status: 503 }
    );
  }
}
