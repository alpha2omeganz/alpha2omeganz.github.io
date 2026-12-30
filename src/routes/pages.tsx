import type { ReactNode } from "react";
import AboutLayout from "@/app/about/layout";
import AboutAuthor from "@/app/about/author/page";
import AboutGospel from "@/app/about/gospel/page";
import AboutMinistry from "@/app/about/ministry/page";
import AboutSeries from "@/app/about/series/page";
import CataloguePage from "@/app/catalogue/page";
import ContactPage from "@/app/contact/page";
import HomePage from "@/app/page";

export interface SitePage {
  path: string;
  // What Google and shared links show for this page.
  title: string;
  description: string;
  content: ReactNode;
}

// The build makes a file, and a line in the site map, for each page listed here.
export const pages: Array<SitePage> = [
  {
    path: "/",
    title: "Alpha2Omega | Free Christian books from New Zealand",
    description: "Free Christian books to download: Bible studies, creation and science, New Zealand field guides, world religions, Church history and the end times.",
    content: <HomePage />,
  },
  {
    path: "/about/gospel",
    title: "The Gospel: what it is and why we need it | Alpha2Omega",
    description: "What the Gospel is, why we need it, why it is important and where to go from here, with key Scriptures for each part.",
    content: <AboutLayout title="The Gospel = Good News"><AboutGospel /></AboutLayout>,
  },
  {
    path: "/about/ministry",
    title: "Why this ministry? | Alpha2Omega",
    description: "How Alpha2Omega began, from a challenge to a Science teacher in 1988 to several series of free books on creation, science and the Bible.",
    content: <AboutLayout title="Why this ministry?"><AboutMinistry /></AboutLayout>,
  },
  {
    path: "/about/series",
    title: "About the book series | Alpha2Omega",
    description: "What each of the eight book series covers: Alpha, Beta, Gamma, Delta, Sigma, Psi, Omega and Mu, from introductory topics to New Zealand field guides.",
    content: <AboutLayout title="About the publication series"><AboutSeries /></AboutLayout>,
  },
  {
    path: "/about/author",
    title: "About the author, Peter Dennis | Alpha2Omega",
    description: "Peter Dennis was born in Christchurch, studied Chemistry and Chinese, taught English in China, and began researching creation and evolution in 1988.",
    content: <AboutLayout title="About the author"><AboutAuthor /></AboutLayout>,
  },
  {
    path: "/catalogue",
    title: "Catalogue of free Christian books | Alpha2Omega",
    description: "Download free books by series: introductory topics, Bible studies, creation and science, New Zealand field guides, world religions and Church history.",
    content: <CataloguePage />,
  },
  {
    path: "/contact",
    title: "Contact | Alpha2Omega",
    description: "Send a message to Alpha2Omega, the ministry behind a catalogue of free Christian books from New Zealand.",
    content: <ContactPage />,
  },
];

export const findPage = (path: string) => pages.find(page => page.path === path);
