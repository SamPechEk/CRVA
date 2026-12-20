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
  const phone = q.data?.config?.whatsappPedidos ?? "";
  const hasPhone = /^[1-9]\d{7,14}$/.test(phone);
  const updatedAt = q.data?.config?.updatedAt;
  const edition =
    updatedAt && !Number.isNaN(Date.parse(updatedAt))
      ? new Intl.DateTimeFormat("es-MX", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(updatedAt))
      : null;
  const number = (value: number) => String(value).padStart(2, "0");
  const pages = Array.from(
    { length: Math.ceil(items.length / 8) },
    (_, index) => items.slice(index * 8, index * 8 + 8),
  );
  return (
    <div className="public-catalog">
      <a className="public-catalog-skip" href="#catalogo-fichas">
        Ir a las velas
      </a>
      <header
        className="public-catalog-header"
        aria-label="Cabecera del catálogo"
      >
        <a className="public-catalog-brand" href="/catalogo">
          {business}
        </a>
        <span className="public-catalog-running-title" aria-hidden="true">
          Catálogo de velas
        </span>
        <ThemeToggle />
      </header>
      <main className="public-catalog-main">
        <section
          className="public-catalog-cover"
          aria-labelledby="catalogo-titulo"
        >
          <p className="public-catalog-kicker">Catálogo de velas</p>
          {logo && !logoFailed ? (
            <img
              className="public-catalog-logo"
              src={publicImageUrl(logo)}
              alt={business}
              onError={() => setLogoFailed(true)}
            />
          ) : (
            <span className="brand-icon public-catalog-logo" aria-hidden="true">
              <Flame size={28} aria-hidden="true" />
            </span>
          )}
          <h1 id="catalogo-titulo">{business}</h1>
          <div className="public-catalog-cover-meta">
            {edition && (
              <time dateTime={updatedAt}>Actualizado · {edition}</time>
            )}
            <span>Precios en MXN</span>
          </div>
          {hasPhone && (
            <p className="public-catalog-contact">
              WhatsApp de pedidos · +{phone}
            </p>
          )}
        </section>
        <section
          className="public-catalog-filters"
          aria-label="Índice del catálogo"
        >
          <p className="public-catalog-index-label">
            Índice <span aria-hidden="true">/</span>
          </p>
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
        </section>
        <div
          id="catalogo-fichas"
          className="public-catalog-products"
          tabIndex={-1}
        >
          {q.isPending ? (
            <p role="status" className="public-catalog-state">
              Cargando catálogo…
            </p>
          ) : q.error ? (
            <div className="alert error" role="alert">
              <p>
                No pudimos cargar el catálogo. Revisa tu conexión e inténtalo
                otra vez.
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
            pages.map((page, pageIndex) => (
              <section
                className="public-catalog-sheet"
                key={pageIndex}
                aria-label={`Fichas ${number(pageIndex * 8 + 1)} a ${number(pageIndex * 8 + page.length)}`}
              >
                {pages.length > 1 && (
                  <div
                    className="public-catalog-sheet-heading"
                    aria-hidden="true"
                  >
                    <span>{business}</span>
                    <span>Catálogo / {number(pageIndex + 1)}</span>
                  </div>
                )}
                <div className="model-cards public-catalog-cards">
                  {page.map((item, itemIndex) => {
                    const whatsapp = publicOrderUrl(
                      item,
                      q.data?.config?.whatsappPedidos ?? "",
                    );
                    return (
                      <article key={item.modelId} className="model-card">
                        <CandleMedia
                          src={
                            item.imageUrl ? publicImageUrl(item.imageUrl) : null
                          }
                          name={item.name}
                        />
                        <div className="model-card-body">
                          <div className="public-catalog-reference">
                            <span
                              className="public-catalog-number"
                              aria-label={`Ficha ${number(pageIndex * 8 + itemIndex + 1)}`}
                            >
                              {number(pageIndex * 8 + itemIndex + 1)}
                            </span>
                            <span>Ref. {item.modelId}</span>
                          </div>
                          <h2>{item.name}</h2>
                          <p>{item.presentation}</p>
                          {item.description && (
                            <p className="public-catalog-description">
                              {item.description}
                            </p>
                          )}
                          <div className="public-catalog-card-foot">
                            <p className="public-catalog-price">
                              {publicMoney(item.retailPrice)} <small>MXN</small>
                            </p>
                            {whatsapp && (
                              <a
                                className="public-catalog-order"
                                href={whatsapp}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <MessageCircle size={17} />
                                Pedir por WhatsApp
                              </a>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                {pages.length > 1 && (
                  <p
                    className="public-catalog-folio"
                    aria-label={`Página ${pageIndex + 1} de ${pages.length}`}
                  >
                    {number(pageIndex + 1)}{" "}
                    <span>/ {number(pages.length)}</span>
                  </p>
                )}
              </section>
            ))
          )}
        </div>
        <section className="public-catalog-back" aria-label="Contraportada">
          <Flame size={24} aria-hidden="true" />
          <p className="public-catalog-back-name">{business}</p>
          <p>Catálogo de velas</p>
          {hasPhone && (
            <p className="public-catalog-contact">
              WhatsApp de pedidos · +{phone}
            </p>
          )}
          {edition && <time dateTime={updatedAt}>Actualizado · {edition}</time>}
        </section>
      </main>
      <DeveloperCredit />
    </div>
  );
}
