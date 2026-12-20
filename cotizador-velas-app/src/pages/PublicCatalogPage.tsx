import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Decimal from "decimal.js";
import { Flame, Search, MessageCircle, RefreshCw } from "lucide-react";
import { publicCatalogReader } from "../services/publicCatalogContainer";
import {
  publicMoney,
  publicOrderUrl,
  publicImageUrl,
} from "../domain/publicCatalog";
import { CandleMedia } from "../components/common/CandleMedia";
import { ThemeToggle } from "../theme/ThemeToggle";
import { DeveloperCredit } from "../components/layout/DeveloperCredit";

export default function PublicCatalogPage() {
  const [search, setSearch] = useState(""),
    [sort, setSort] = useState("catalog"),
    [logoFailed, setLogoFailed] = useState(false);
  const q = useQuery({
    queryKey: ["public-catalog"],
    queryFn: async () => (await publicCatalogReader()).load(),
    staleTime: 300000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const business = q.data?.config?.businessName || "Velas artesanales";
  useEffect(() => {
    document.title = `${business} · Catálogo`;
    const description = `Catálogo de ${business}. Precios en MXN.`;
    const metas: [[string, string], string][] = [
      [["name", "description"], description],
      [["property", "og:title"], document.title],
      [["property", "og:description"], description],
      [["property", "og:type"], "website"],
    ];
    for (const [[attribute, value], content] of metas) {
      let meta = document.head.querySelector<HTMLMetaElement>(
        `meta[${attribute}="${value}"]`,
      );
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute(attribute, value);
        document.head.appendChild(meta);
      }
      meta.content = content;
    }
  }, [business]);
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const items = (q.data?.items ?? [])
    .filter(
      (item) =>
        item.isVisible &&
        normalize(item.name).includes(normalize(search.trim())),
    )
    .sort((a, b) =>
      sort === "price-up"
        ? new Decimal(a.retailPrice).cmp(b.retailPrice)
        : sort === "price-down"
          ? new Decimal(b.retailPrice).cmp(a.retailPrice)
          : a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "es"),
    );
  const logo = q.data?.config?.businessLogoUrl;
  return (
    <div className="public-catalog">
      <header className="public-catalog-header">
        <a className="public-catalog-brand" href="/catalogo">
          {logo && !logoFailed ? (
            <img
              src={publicImageUrl(logo)}
              alt={business}
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <span className="brand-icon">
              <Flame size={28} aria-hidden="true" />
            </span>
          )}
          <span>
            {business}
            <small>Catálogo de velas</small>
          </span>
        </a>
        <ThemeToggle />
      </header>
      <main className="public-catalog-main">
        <div className="page-heading">
          <div>
            <p className="eyebrow">CATÁLOGO</p>
            <h1>{business}</h1>
            <p>Precios en MXN</p>
          </div>
        </div>
        <div className="public-catalog-filters">
          <label className="field">
            <span>Buscar por nombre</span>
            <span className="search">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                placeholder="Nombre de la vela"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </span>
          </label>
          <label className="field">
            <span>Ordenar</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="catalog">Orden del catálogo</option>
              <option value="price-up">Precio: menor a mayor</option>
              <option value="price-down">Precio: mayor a menor</option>
            </select>
          </label>
        </div>
        {q.isPending ? (
          <p role="status" className="public-catalog-state">
            Cargando catálogo…
          </p>
        ) : q.error ? (
          <div className="alert error" role="alert">
            <p>
              No pudimos cargar el catálogo. Revisa tu conexión e inténtalo otra
              vez.
            </p>
            <button
              className="secondary"
              onClick={() => q.refetch()}
              disabled={q.isFetching}
            >
              <RefreshCw size={17} />
              Reintentar
            </button>
          </div>
        ) : !items.length ? (
          <p className="public-catalog-state" role="status">
            {search
              ? "No hay velas con ese nombre"
              : "Pronto habrá velas disponibles"}
          </p>
        ) : (
          <div className="model-cards public-catalog-cards">
            {items.map((item) => {
              const whatsapp = publicOrderUrl(
                item,
                q.data?.config?.whatsappPedidos ?? "",
              );
              return (
                <article key={item.modelId} className="model-card">
                  <CandleMedia
                    src={item.imageUrl ? publicImageUrl(item.imageUrl) : null}
                    name={item.name}
                  />
                  <div className="model-card-body">
                    <h2>{item.name}</h2>
                    <p>{item.presentation}</p>
                    {item.description && (
                      <p className="public-catalog-description">
                        {item.description}
                      </p>
                    )}
                    <p className="public-catalog-price">
                      {publicMoney(item.retailPrice)} <small>MXN</small>
                    </p>
                    {whatsapp && (
                      <a
                        className="button"
                        href={whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <MessageCircle size={17} />
                        Pedir por WhatsApp
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
      <DeveloperCredit />
    </div>
  );
}
