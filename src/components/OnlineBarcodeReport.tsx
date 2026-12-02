import type { OnlineBarcodeLookup } from "@/lib/types";

export function OnlineBarcodeReport({
  lookup,
}: {
  lookup: OnlineBarcodeLookup;
}) {
  return (
    <section className="online-report" aria-labelledby="online-report-title">
      <div className="online-report-heading">
        <div>
          <p className="online-report-kicker">ONLINE CATALOG LOOKUP</p>
          <h2 id="online-report-title">
            {lookup.found ? lookup.product?.name || "Product listing found" : "No catalog listing found"}
          </h2>
        </div>
        <span className={`online-report-badge${lookup.found ? " is-found" : ""}`}>
          {lookup.found ? "Catalog match" : "No match"}
        </span>
      </div>

      <dl className="online-report-details">
        <div><dt>Barcode</dt><dd className="online-barcode">{lookup.barcode}</dd></div>
        {lookup.product?.brand && <div><dt>Brand</dt><dd>{lookup.product.brand}</dd></div>}
        {lookup.product?.categories && <div><dt>Category</dt><dd>{lookup.product.categories}</dd></div>}
        {lookup.product?.quantity && <div><dt>Pack size</dt><dd>{lookup.product.quantity}</dd></div>}
        {lookup.product?.countries && <div><dt>Countries listed</dt><dd>{lookup.product.countries}</dd></div>}
      </dl>

      <p className="online-report-disclaimer">
        This is a community catalog lookup. A match identifies a listing; it does not authenticate the physical item or prove it is genuine.
      </p>
      <a className="online-report-source" href={lookup.sourceUrl} target="_blank" rel="noreferrer">
        View source: {lookup.source} <span aria-hidden="true">↗</span>
      </a>
    </section>
  );
}
