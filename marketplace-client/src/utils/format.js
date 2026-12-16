const currency = new Intl.NumberFormat("en-CA", {
    style: "currency",
    currency: "CAD",
});

export const formatPrice = (value) => currency.format(Number(value) || 0);

export const formatDate = (value) =>
    value
        ? new Date(value).toLocaleDateString("en-CA", {
              year: "numeric",
              month: "short",
              day: "numeric",
          })
        : "—";

export const formatDateTime = (value) =>
    value
        ? new Date(value).toLocaleString("en-CA", {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
          })
        : "—";

export const titleCase = (value = "") =>
    value
        .toLowerCase()
        .split("_")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");

export const shortId = (id = "") => String(id).slice(-6).toUpperCase();
