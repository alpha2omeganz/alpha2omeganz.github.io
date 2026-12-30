import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "@/app/app";
import { findPage } from "@/routes/pages";
import "./app/globals.css";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Missing root element");
}

const { pathname, search, hash } = window.location;
const path = pathname.replace(/\/+$|\.html$/, "").replace(/\/index$/, "") || "/";

if (path !== pathname && findPage(path)) {
  // Each page has one address, such as /catalogue, so this sends a visitor of /catalogue/ or /catalogue.html there.
  window.location.replace(path + search + hash);
} else {
  const app = <StrictMode><App path={path} /></StrictMode>;
  // The build has already drawn each page into its file. Only the development server and 404.html start empty.
  if (rootElement.hasChildNodes()) {
    hydrateRoot(rootElement, app);
  } else {
    createRoot(rootElement).render(app);
  }
}
