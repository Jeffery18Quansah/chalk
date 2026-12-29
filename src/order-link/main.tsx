import "@fontsource-variable/bricolage-grotesque";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/figtree";
import { StrictMode } from "react";

import OrderLinkPage from "./order-link-page";
import "../index.css";

// The customer order page (/o/<token>): its own small page, separate from the business's app.
// No router, no sign-in, no offline cache: it only talks to the order-link Edge Function.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <OrderLinkPage />
  </StrictMode>,
);
