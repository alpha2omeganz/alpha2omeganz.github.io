import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import AboutLayout from "@/app/about/layout";
import AboutAuthor from "@/app/about/author/page";
import AboutGospel from "@/app/about/gospel/page";
import AboutMinistry from "@/app/about/ministry/page";
import AboutSeries from "@/app/about/series/page";
import HomePage from "@/app/page";
import CataloguePage from "@/app/catalogue/page";
import ContactPage from "@/app/contact/page";
import NotFoundPage from "@/app/not-found";
import RootLayout from "@/app/layout";
import "./app/globals.css";

function App() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  let page;

  if (path === "/") {
    page = <HomePage />;
  } else if (path === "/catalogue") {
    page = <CataloguePage />;
  } else if (path === "/contact") {
    page = <ContactPage />;
  } else if (path === "/about/ministry") {
    page = <AboutLayout><AboutMinistry /></AboutLayout>;
  } else if (path === "/about/series") {
    page = <AboutLayout><AboutSeries /></AboutLayout>;
  } else if (path === "/about/gospel") {
    page = <AboutLayout><AboutGospel /></AboutLayout>;
  } else if (path === "/about/author") {
    page = <AboutLayout><AboutAuthor /></AboutLayout>;
  } else {
    page = <NotFoundPage />;
  }

  return <RootLayout>{page}</RootLayout>;
}

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Missing root element");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
