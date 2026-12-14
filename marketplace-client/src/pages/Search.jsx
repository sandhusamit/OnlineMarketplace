import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { productsApi } from "../api/services.js";
import { useAsync } from "../hooks/useAsync.js";
import { CATEGORIES, CONDITIONS, SORT_OPTIONS, categoryLabel } from "../utils/constants.js";
import ProductCard from "../components/ProductCard.jsx";
import Pagination from "../components/Pagination.jsx";
import { EmptyState, ErrorMessage, Spinner } from "../components/Feedback.jsx";

const PAGE_SIZE = 12;

function PriceFilter({ min, max, onApply }) {
    const [lo, setLo] = useState(min);
    const [hi, setHi] = useState(max);
    return (
        <form
            className="price-filter"
            onSubmit={(e) => {
                e.preventDefault();
                onApply(lo, hi);
            }}
        >
            <input type="number" min="0" placeholder="$ Min" aria-label="Minimum price" value={lo} onChange={(e) => setLo(e.target.value)} />
            <span>to</span>
            <input type="number" min="0" placeholder="$ Max" aria-label="Maximum price" value={hi} onChange={(e) => setHi(e.target.value)} />
            <button type="submit" className="btn btn-secondary btn-sm" aria-label="Apply price filter">
                →
            </button>
        </form>
    );
}

export default function Search() {
    const [params, setParams] = useSearchParams();
    const [layout, setLayout] = useState("grid");

    const query = {
        q: params.get("q") ?? "",
        category: params.get("category") ?? "",
        condition: params.get("condition") ?? "",
        minPrice: params.get("minPrice") ?? "",
        maxPrice: params.get("maxPrice") ?? "",
        inStock: params.get("inStock") ?? "",
        sort: params.get("sort") ?? "newest",
        page: Number(params.get("page") ?? 0),
        size: PAGE_SIZE,
    };
    const conditions = query.condition ? query.condition.split(",") : [];

    const { data, error, loading, reload } = useAsync(() => productsApi.search(query), [params.toString()]);

    const update = (changes) => {
        const next = new URLSearchParams(params);
        Object.entries(changes).forEach(([k, v]) => (v === "" || v === null || v === undefined ? next.delete(k) : next.set(k, v)));
        if (!("page" in changes)) next.delete("page");
        setParams(next);
        if ("page" in changes) window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const toggleCondition = (id) => {
        const set = conditions.includes(id) ? conditions.filter((c) => c !== id) : [...conditions, id];
        update({ condition: set.join(",") });
    };

    const heading = query.q
        ? `Results for “${query.q}”`
        : query.category
          ? categoryLabel(query.category)
          : "All listings";

    const activeFilters = [
        query.category && { key: "category", label: categoryLabel(query.category) },
        ...conditions.map((c) => ({ key: `condition:${c}`, label: CONDITIONS.find((x) => x.id === c)?.label })),
        (query.minPrice || query.maxPrice) && {
            key: "price",
            label: `$${query.minPrice || 0} – ${query.maxPrice ? `$${query.maxPrice}` : "any"}`,
        },
        query.inStock && { key: "inStock", label: "In stock" },
    ].filter(Boolean);

    const removeFilter = (key) => {
        if (key.startsWith("condition:")) return toggleCondition(key.split(":")[1]);
        if (key === "price") return update({ minPrice: "", maxPrice: "" });
        update({ [key]: "" });
    };

    return (
        <main className="container page search-page">
            <aside className="filters" aria-label="Filters">
                <h3>Category</h3>
                <ul className="filter-list">
                    <li>
                        <button type="button" className={!query.category ? "active" : ""} onClick={() => update({ category: "" })}>
                            All categories
                        </button>
                    </li>
                    {CATEGORIES.map((c) => (
                        <li key={c.id}>
                            <button type="button" className={query.category === c.id ? "active" : ""} onClick={() => update({ category: c.id })}>
                                {c.label}
                            </button>
                        </li>
                    ))}
                </ul>

                <h3>Condition</h3>
                {CONDITIONS.map((c) => (
                    <label key={c.id} className="check">
                        <input type="checkbox" checked={conditions.includes(c.id)} onChange={() => toggleCondition(c.id)} />
                        {c.label}
                    </label>
                ))}

                <h3>Price</h3>
                <PriceFilter
                    key={`${query.minPrice}-${query.maxPrice}`}
                    min={query.minPrice}
                    max={query.maxPrice}
                    onApply={(minPrice, maxPrice) => update({ minPrice, maxPrice })}
                />

                <h3>Availability</h3>
                <label className="check">
                    <input type="checkbox" checked={query.inStock === "true"} onChange={(e) => update({ inStock: e.target.checked ? "true" : "" })} />
                    In stock only
                </label>
            </aside>

            <section className="results">
                <div className="results-header">
                    <div>
                        <h1 className="page-title">{heading}</h1>
                        <span className="muted">
                            {data ? `${data.totalElements.toLocaleString()} result${data.totalElements === 1 ? "" : "s"}` : " "}
                        </span>
                    </div>
                    <div className="results-tools">
                        <label className="inline-select">
                            Sort:
                            <select value={query.sort} onChange={(e) => update({ sort: e.target.value })}>
                                {SORT_OPTIONS.map((o) => (
                                    <option key={o.id} value={o.id}>
                                        {o.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div className="segmented" role="group" aria-label="Layout">
                            <button type="button" className={layout === "grid" ? "active" : ""} onClick={() => setLayout("grid")} aria-label="Grid view">
                                ▦
                            </button>
                            <button type="button" className={layout === "list" ? "active" : ""} onClick={() => setLayout("list")} aria-label="List view">
                                ☰
                            </button>
                        </div>
                    </div>
                </div>

                {activeFilters.length > 0 && (
                    <div className="chips">
                        {activeFilters.map((f) => (
                            <button key={f.key} type="button" className="chip" onClick={() => removeFilter(f.key)}>
                                {f.label} <span aria-hidden="true">×</span>
                            </button>
                        ))}
                        <Link to={query.q ? `/search?q=${encodeURIComponent(query.q)}` : "/search"} className="small">
                            Clear all
                        </Link>
                    </div>
                )}

                {error ? (
                    <ErrorMessage error={error} onRetry={reload} title="We couldn't load listings" />
                ) : loading && !data ? (
                    <Spinner label="Searching..." />
                ) : data.content.length === 0 ? (
                    <EmptyState title="No exact matches found">
                        Try fewer words, check the spelling, or remove some filters.
                    </EmptyState>
                ) : (
                    <>
                        <div className={`${layout === "grid" ? "product-grid" : "product-list"}${loading ? " is-loading" : ""}`}>
                            {data.content.map((p) => (
                                <ProductCard key={p.id} product={p} layout={layout} />
                            ))}
                        </div>
                        <Pagination page={data.page} totalPages={data.totalPages} onChange={(page) => update({ page })} />
                    </>
                )}
            </section>
        </main>
    );
}
