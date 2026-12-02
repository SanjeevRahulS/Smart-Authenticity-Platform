"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MESSAGES } from "@/lib/messages";
import type {
  AdminBatch,
  AdminProduct,
  AdminReport,
  GeneratedUnit,
  ReportStatus,
} from "@/lib/types";

export function AdminClient({
  initialAuthenticated,
}: {
  initialAuthenticated: boolean;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [batches, setBatches] = useState<AdminBatch[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [reportFilter, setReportFilter] = useState<"all" | ReportStatus>("all");
  const [loadingData, setLoadingData] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Create Product form
  const [manufacturerId, setManufacturerId] = useState("1");
  const [productName, setProductName] = useState("");
  const [productCategory, setProductCategory] = useState<"medicine" | "branded">(
    "medicine"
  );
  const [creatingProduct, setCreatingProduct] = useState(false);

  // Create Batch form
  const [batchProductId, setBatchProductId] = useState("");
  const [batchNo, setBatchNo] = useState("");
  const [mfgDate, setMfgDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [origin, setOrigin] = useState("");
  const [recalled, setRecalled] = useState(false);
  const [creatingBatch, setCreatingBatch] = useState(false);

  // Generate Units form
  const [unitBatchId, setUnitBatchId] = useState("");
  const [unitCount, setUnitCount] = useState("10");
  const [generatingUnits, setGeneratingUnits] = useState(false);
  const [generatedUnits, setGeneratedUnits] = useState<{
    batchId: number;
    units: GeneratedUnit[];
  } | null>(null);

  const manufacturers = useMemo(() => {
    const map = new Map<number, string>();
    for (const p of products) {
      map.set(p.manufacturer_id, p.manufacturer_name);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [products]);

  const loadDashboard = useCallback(
    async (filter: "all" | ReportStatus = reportFilter) => {
      setLoadingData(true);
      setActionError(null);
      try {
        const reportsUrl =
          filter === "all"
            ? "/api/admin/reports"
            : `/api/admin/reports?status=${encodeURIComponent(filter)}`;

        const [prodRes, batchRes, repRes] = await Promise.all([
          fetch("/api/admin/products"),
          fetch("/api/admin/batches"),
          fetch(reportsUrl),
        ]);

        if (
          prodRes.status === 401 ||
          batchRes.status === 401 ||
          repRes.status === 401
        ) {
          setAuthenticated(false);
          return;
        }

        const [prodJson, batchJson, repJson] = await Promise.all([
          prodRes.json(),
          batchRes.json(),
          repRes.json(),
        ]);

        const loadedProducts = (prodJson.products ?? []) as AdminProduct[];
        const loadedBatches = (batchJson.batches ?? []) as AdminBatch[];
        const loadedReports = (repJson.reports ?? []) as AdminReport[];

        setProducts(loadedProducts);
        setBatches(loadedBatches);
        setReports(loadedReports);

        if (loadedProducts.length > 0 && !batchProductId) {
          setBatchProductId(String(loadedProducts[0].id));
        }
        if (loadedBatches.length > 0 && !unitBatchId) {
          setUnitBatchId(String(loadedBatches[0].id));
        }
      } catch {
        setActionError(MESSAGES.common.genericError);
      } finally {
        setLoadingData(false);
      }
    },
    [batchProductId, reportFilter, unitBatchId]
  );

  useEffect(() => {
    if (authenticated) {
      void loadDashboard(reportFilter);
    }
  }, [authenticated, loadDashboard, reportFilter]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!password) {
      setLoginError(MESSAGES.admin.passwordRequiredError);
      return;
    }

    setLoggingIn(true);
    setLoginError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (res.status === 401) {
        setLoginError(MESSAGES.admin.invalidPasswordError);
        return;
      }
      if (!res.ok) {
        setLoginError(MESSAGES.common.genericError);
        return;
      }

      setPassword("");
      setAuthenticated(true);
    } catch {
      setLoginError(MESSAGES.common.genericError);
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setProducts([]);
    setBatches([]);
    setReports([]);
    setGeneratedUnits(null);
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    const mfgNum = Number.parseInt(manufacturerId, 10);
    if (!productName.trim()) {
      setActionError(MESSAGES.admin.products.nameRequired);
      return;
    }
    if (!Number.isFinite(mfgNum) || mfgNum < 1) {
      setActionError("Manufacturer ID must be a positive number.");
      return;
    }

    setCreatingProduct(true);
    setActionError(null);
    setStatusNotice(null);

    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          manufacturer_id: mfgNum,
          name: productName.trim(),
          category: productCategory,
        }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setActionError(data?.error || MESSAGES.common.genericError);
        return;
      }
      setProductName("");
      setBatchProductId(String(data.id));
      setStatusNotice(`Created product "${data.name}".`);
      await loadDashboard(reportFilter);
    } catch {
      setActionError(MESSAGES.common.genericError);
    } finally {
      setCreatingProduct(false);
    }
  }

  async function handleCreateBatch(e: React.FormEvent) {
    e.preventDefault();
    const prodId = Number.parseInt(batchProductId, 10);
    if (
      !Number.isFinite(prodId) ||
      !batchNo.trim() ||
      !mfgDate ||
      !expiryDate ||
      !origin.trim()
    ) {
      setActionError(MESSAGES.admin.batches.missingFields);
      return;
    }

    setCreatingBatch(true);
    setActionError(null);
    setStatusNotice(null);

    try {
      const res = await fetch("/api/admin/batches", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          product_id: prodId,
          batch_no: batchNo.trim(),
          mfg_date: mfgDate,
          expiry_date: expiryDate,
          origin: origin.trim(),
          recalled,
        }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setActionError(data?.error || MESSAGES.common.genericError);
        return;
      }
      setBatchNo("");
      setOrigin("");
      setRecalled(false);
      setUnitBatchId(String(data.id));
      setStatusNotice(`Created batch "${data.batch_no}".`);
      await loadDashboard(reportFilter);
    } catch {
      setActionError(MESSAGES.common.genericError);
    } finally {
      setCreatingBatch(false);
    }
  }

  async function handleToggleRecall(batch: AdminBatch) {
    setActionError(null);
    setStatusNotice(null);
    try {
      const res = await fetch(`/api/admin/batches/${batch.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ recalled: !batch.recalled }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        const data = await res.json();
        setActionError(data?.error || MESSAGES.common.genericError);
        return;
      }
      setStatusNotice(
        `Batch ${batch.batch_no} marked ${!batch.recalled ? "recalled" : "active"}.`
      );
      await loadDashboard(reportFilter);
    } catch {
      setActionError(MESSAGES.common.genericError);
    }
  }

  async function handleGenerateUnits(e: React.FormEvent) {
    e.preventDefault();
    const targetBatchId = Number.parseInt(unitBatchId, 10);
    const countNum = Number.parseInt(unitCount, 10);
    if (
      !Number.isFinite(targetBatchId) ||
      !Number.isFinite(countNum) ||
      countNum < 1 ||
      countNum > 500
    ) {
      setActionError(MESSAGES.admin.batches.invalidCount);
      return;
    }

    setGeneratingUnits(true);
    setActionError(null);
    setStatusNotice(null);

    try {
      const res = await fetch(`/api/admin/batches/${targetBatchId}/units`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ count: countNum }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        setActionError(data?.error || MESSAGES.common.genericError);
        return;
      }
      setGeneratedUnits({
        batchId: targetBatchId,
        units: (data.units ?? []) as GeneratedUnit[],
      });
      setStatusNotice(
        MESSAGES.admin.batches.generatedSuccess(data.count, targetBatchId)
      );
      await loadDashboard(reportFilter);
    } catch {
      setActionError(MESSAGES.common.genericError);
    } finally {
      setGeneratingUnits(false);
    }
  }

  async function handleReportStatusChange(id: number, status: ReportStatus) {
    setActionError(null);
    setStatusNotice(null);
    try {
      const res = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      if (!res.ok) {
        const data = await res.json();
        setActionError(data?.error || MESSAGES.common.genericError);
        return;
      }
      setStatusNotice(`Report #${id} updated to ${status}.`);
      await loadDashboard(reportFilter);
    } catch {
      setActionError(MESSAGES.common.genericError);
    }
  }

  if (!authenticated) {
    return (
      <section
        aria-labelledby="admin-login-heading"
        className="rounded-lg border border-slate-300 bg-white p-6 space-y-4 max-w-md"
      >
        <h2
          id="admin-login-heading"
          className="text-xl font-bold text-slate-900"
        >
          {MESSAGES.admin.loginHeading}
        </h2>
        <p className="text-sm text-slate-700">{MESSAGES.admin.loginIntro}</p>

        {loginError && (
          <div
            role="alert"
            className="rounded-md border-2 border-red-700 bg-red-50 p-3 text-sm font-medium text-red-900"
          >
            {loginError}
          </div>
        )}

        <form onSubmit={handleLogin} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="admin-password"
              className="block text-sm font-bold text-slate-900"
            >
              {MESSAGES.admin.passwordLabel}
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900"
            />
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className="min-h-[44px] px-5 py-2.5 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800 disabled:opacity-60"
          >
            {loggingIn
              ? MESSAGES.admin.loggingInButton
              : MESSAGES.admin.loginButton}
          </button>
        </form>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      {/* Toolbar & Jump Links */}
      <div className="rounded-lg border border-slate-300 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <a
            href="#admin-products"
            className="min-h-[44px] px-3 inline-flex items-center rounded border border-slate-300 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            {MESSAGES.admin.tabs.products}
          </a>
          <a
            href="#admin-batches"
            className="min-h-[44px] px-3 inline-flex items-center rounded border border-slate-300 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            {MESSAGES.admin.tabs.batches}
          </a>
          <a
            href="#admin-reports"
            className="min-h-[44px] px-3 inline-flex items-center rounded border border-slate-300 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            {MESSAGES.admin.tabs.reports}
          </a>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loadingData}
            onClick={() => void loadDashboard(reportFilter)}
            className="min-h-[44px] px-4 py-2 rounded-md border border-slate-400 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            {MESSAGES.admin.refreshButton}
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="min-h-[44px] px-4 py-2 rounded-md border border-slate-400 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            {MESSAGES.admin.logoutButton}
          </button>
        </div>
      </div>

      <div aria-live="polite" className="space-y-2">
        {statusNotice && (
          <div className="rounded-md border-2 border-emerald-700 bg-emerald-50 p-3 text-sm font-medium text-emerald-950">
            {statusNotice}
          </div>
        )}
        {actionError && (
          <div
            role="alert"
            className="rounded-md border-2 border-red-700 bg-red-50 p-3 text-sm font-medium text-red-900"
          >
            {actionError}
          </div>
        )}
      </div>

      {/* Section 1: Products */}
      <section
        id="admin-products"
        aria-labelledby="admin-products-heading"
        className="rounded-lg border border-slate-300 bg-white p-5 space-y-6"
      >
        <h2
          id="admin-products-heading"
          className="text-xl font-bold text-slate-900"
        >
          {MESSAGES.admin.products.heading}
        </h2>

        {products.length === 0 ? (
          <p className="text-sm text-slate-700">
            {MESSAGES.admin.products.empty}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-slate-300 text-slate-900">
                  <th scope="col" className="py-2 pr-3 font-bold">
                    ID
                  </th>
                  <th scope="col" className="py-2 pr-3 font-bold">
                    Name
                  </th>
                  <th scope="col" className="py-2 pr-3 font-bold">
                    Category
                  </th>
                  <th scope="col" className="py-2 font-bold">
                    Manufacturer
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-3 font-mono">{p.id}</td>
                    <td className="py-2 pr-3 font-medium text-slate-900">
                      {p.name}
                    </td>
                    <td className="py-2 pr-3 capitalize">{p.category}</td>
                    <td className="py-2 text-slate-700">
                      {p.manufacturer_name}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form
          onSubmit={handleCreateProduct}
          noValidate
          className="border-t border-slate-200 pt-5 space-y-4"
        >
          <h3 className="text-base font-bold text-slate-900">
            {MESSAGES.admin.products.createHeading}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="prod-mfg-id"
                className="block text-sm font-bold text-slate-900"
              >
                {MESSAGES.admin.products.manufacturerLabel}
              </label>
              {manufacturers.length > 0 ? (
                <select
                  id="prod-mfg-id"
                  value={manufacturerId}
                  onChange={(e) => setManufacturerId(e.target.value)}
                  className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {manufacturers.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      #{m.id} — {m.name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="prod-mfg-id"
                  type="number"
                  min={1}
                  value={manufacturerId}
                  onChange={(e) => setManufacturerId(e.target.value)}
                  className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
                />
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="prod-name"
                className="block text-sm font-bold text-slate-900"
              >
                {MESSAGES.admin.products.nameLabel}
              </label>
              <input
                id="prod-name"
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="prod-category"
                className="block text-sm font-bold text-slate-900"
              >
                {MESSAGES.admin.products.categoryLabel}
              </label>
              <select
                id="prod-category"
                value={productCategory}
                onChange={(e) =>
                  setProductCategory(e.target.value as "medicine" | "branded")
                }
                className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="medicine">
                  {MESSAGES.admin.products.categoryMedicine}
                </option>
                <option value="branded">
                  {MESSAGES.admin.products.categoryBranded}
                </option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={creatingProduct}
            className="min-h-[44px] px-4 py-2 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800 disabled:opacity-60"
          >
            {creatingProduct
              ? MESSAGES.admin.products.creatingButton
              : MESSAGES.admin.products.createButton}
          </button>
        </form>
      </section>

      {/* Section 2: Batches & Units */}
      <section
        id="admin-batches"
        aria-labelledby="admin-batches-heading"
        className="rounded-lg border border-slate-300 bg-white p-5 space-y-6"
      >
        <h2
          id="admin-batches-heading"
          className="text-xl font-bold text-slate-900"
        >
          {MESSAGES.admin.batches.heading}
        </h2>

        {batches.length === 0 ? (
          <p className="text-sm text-slate-700">
            {MESSAGES.admin.batches.empty}
          </p>
        ) : (
          <div className="space-y-3">
            {batches.map((b) => (
              <div
                key={b.id}
                className="rounded-md border border-slate-300 p-4 flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">
                      {b.product_name} —{" "}
                      <span className="font-mono">{b.batch_no}</span>
                    </div>
                    <div className="text-sm text-slate-700">
                      MFG {b.mfg_date} | EXP {b.expiry_date} | {b.origin} |{" "}
                      {MESSAGES.admin.batches.unitsCount(b.unit_count)}
                    </div>
                  </div>
                  <span
                    className={`rounded border px-2.5 py-0.5 text-xs font-bold ${
                      b.recalled
                        ? "bg-red-50 text-red-900 border-red-700"
                        : "bg-emerald-50 text-emerald-900 border-emerald-700"
                    }`}
                  >
                    {b.recalled
                      ? MESSAGES.admin.batches.statusRecalled
                      : MESSAGES.admin.batches.statusActive}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/admin/batches/${b.id}/labels`}
                    className="min-h-[44px] px-3 py-2 inline-flex items-center rounded-md bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800"
                  >
                    {MESSAGES.admin.batches.openLabels}
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleToggleRecall(b)}
                    className="min-h-[44px] px-3 py-2 rounded-md border border-slate-400 bg-white text-sm font-semibold text-slate-900 hover:bg-slate-100"
                  >
                    {b.recalled
                      ? MESSAGES.admin.batches.clearRecall
                      : MESSAGES.admin.batches.markRecalled}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Generate units form */}
        <form
          onSubmit={handleGenerateUnits}
          noValidate
          className="border-t border-slate-200 pt-5 space-y-4"
        >
          <h3 className="text-base font-bold text-slate-900">
            {MESSAGES.admin.batches.generateHeading}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="unit-batch-id"
                className="block text-sm font-bold text-slate-900"
              >
                {MESSAGES.admin.batches.selectBatchLabel}
              </label>
              <select
                id="unit-batch-id"
                value={unitBatchId}
                onChange={(e) => setUnitBatchId(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {batches.map((b) => (
                  <option key={b.id} value={String(b.id)}>
                    #{b.id} — {b.product_name} ({b.batch_no})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="unit-count"
                className="block text-sm font-bold text-slate-900"
              >
                {MESSAGES.admin.batches.countLabel}
              </label>
              <input
                id="unit-count"
                type="number"
                min={1}
                max={500}
                required
                value={unitCount}
                onChange={(e) => setUnitCount(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={generatingUnits || batches.length === 0}
            className="min-h-[44px] px-4 py-2 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800 disabled:opacity-60"
          >
            {generatingUnits
              ? MESSAGES.admin.batches.generatingButton
              : MESSAGES.admin.batches.generateButton}
          </button>

          {generatedUnits && (
            <div className="rounded-md border border-slate-300 bg-slate-50 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">
                  {MESSAGES.admin.batches.generatedSuccess(
                    generatedUnits.units.length,
                    generatedUnits.batchId
                  )}
                </p>
                <Link
                  href={`/admin/batches/${generatedUnits.batchId}/labels`}
                  className="min-h-[44px] px-3 inline-flex items-center rounded border border-blue-700 text-sm font-semibold text-blue-800 hover:bg-blue-50"
                >
                  {MESSAGES.admin.batches.openLabels}
                </Link>
              </div>
              <ul className="max-h-48 overflow-y-auto space-y-1 text-xs font-mono text-slate-800">
                {generatedUnits.units.map((u) => (
                  <li key={u.serial}>
                    {u.serial} — {u.url}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>

        {/* Create batch form */}
        <form
          onSubmit={handleCreateBatch}
          noValidate
          className="border-t border-slate-200 pt-5 space-y-4"
        >
          <h3 className="text-base font-bold text-slate-900">
            {MESSAGES.admin.batches.createHeading}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="batch-product-id"
                className="block text-sm font-bold text-slate-900"
              >
                {MESSAGES.admin.batches.productLabel}
              </label>
              <select
                id="batch-product-id"
                value={batchProductId}
                onChange={(e) => setBatchProductId(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {products.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    #{p.id} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="batch-no"
                className="block text-sm font-bold text-slate-900"
              >
                {MESSAGES.admin.batches.batchNoLabel}
              </label>
              <input
                id="batch-no"
                type="text"
                required
                value={batchNo}
                onChange={(e) => setBatchNo(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm font-mono text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="batch-mfg-date"
                className="block text-sm font-bold text-slate-900"
              >
                {MESSAGES.admin.batches.mfgDateLabel}
              </label>
              <input
                id="batch-mfg-date"
                type="date"
                required
                value={mfgDate}
                onChange={(e) => setMfgDate(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="batch-expiry-date"
                className="block text-sm font-bold text-slate-900"
              >
                {MESSAGES.admin.batches.expiryDateLabel}
              </label>
              <input
                id="batch-expiry-date"
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <label
                htmlFor="batch-origin"
                className="block text-sm font-bold text-slate-900"
              >
                {MESSAGES.admin.batches.originLabel}
              </label>
              <input
                id="batch-origin"
                type="text"
                required
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                className="min-h-[44px] w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>

          <label className="min-h-[44px] inline-flex items-center gap-2 text-sm font-medium text-slate-900 cursor-pointer">
            <input
              type="checkbox"
              checked={recalled}
              onChange={(e) => setRecalled(e.target.checked)}
              className="w-5 h-5"
            />
            {MESSAGES.admin.batches.recalledLabel}
          </label>

          <div>
            <button
              type="submit"
              disabled={creatingBatch || products.length === 0}
              className="min-h-[44px] px-4 py-2 rounded-md bg-blue-700 text-white font-semibold hover:bg-blue-800 disabled:opacity-60"
            >
              {creatingBatch
                ? MESSAGES.admin.batches.creatingButton
                : MESSAGES.admin.batches.createButton}
            </button>
          </div>
        </form>
      </section>

      {/* Section 3: Reports Queue */}
      <section
        id="admin-reports"
        aria-labelledby="admin-reports-heading"
        className="rounded-lg border border-slate-300 bg-white p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="admin-reports-heading"
            className="text-xl font-bold text-slate-900"
          >
            {MESSAGES.admin.reports.heading}
          </h2>

          <div className="flex items-center gap-2">
            <label
              htmlFor="report-status-filter"
              className="text-sm font-bold text-slate-900"
            >
              {MESSAGES.admin.reports.filterLabel}
            </label>
            <select
              id="report-status-filter"
              value={reportFilter}
              onChange={(e) =>
                setReportFilter(e.target.value as "all" | ReportStatus)
              }
              className="min-h-[44px] rounded-md border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
            >
              <option value="all">{MESSAGES.admin.reports.filterAll}</option>
              <option value="open">
                {MESSAGES.admin.reports.statuses.open}
              </option>
              <option value="reviewed">
                {MESSAGES.admin.reports.statuses.reviewed}
              </option>
              <option value="closed">
                {MESSAGES.admin.reports.statuses.closed}
              </option>
            </select>
          </div>
        </div>

        {reports.length === 0 ? (
          <p className="text-sm text-slate-700">
            {MESSAGES.admin.reports.empty}
          </p>
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <article
                key={rep.id}
                className="rounded-md border border-slate-300 p-4 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      #{rep.id} — {rep.product_text}
                    </h3>
                    <p className="text-xs text-slate-700">
                      {MESSAGES.admin.reports.createdAtLabel}:{" "}
                      {new Date(rep.created_at).toLocaleString()}
                      {rep.serial
                        ? ` | ${MESSAGES.admin.reports.serialLabel}: ${rep.serial}`
                        : ""}
                      {rep.contact
                        ? ` | ${MESSAGES.admin.reports.contactLabel}: ${rep.contact}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`report-status-${rep.id}`}
                      className="sr-only"
                    >
                      {MESSAGES.admin.reports.statusLabel} #{rep.id}
                    </label>
                    <select
                      id={`report-status-${rep.id}`}
                      value={rep.status}
                      onChange={(e) =>
                        void handleReportStatusChange(
                          rep.id,
                          e.target.value as ReportStatus
                        )
                      }
                      className="min-h-[44px] rounded-md border border-slate-400 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                    >
                      <option value="open">
                        {MESSAGES.admin.reports.statuses.open}
                      </option>
                      <option value="reviewed">
                        {MESSAGES.admin.reports.statuses.reviewed}
                      </option>
                      <option value="closed">
                        {MESSAGES.admin.reports.statuses.closed}
                      </option>
                    </select>
                  </div>
                </div>
                <p className="text-sm text-slate-800">{rep.note}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
