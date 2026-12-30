import RootLayout from "@/app/layout";
import NotFoundPage from "@/app/not-found";
import { findPage } from "@/routes/pages";

export default function App({ path }: { path: string }) {
  return <RootLayout path={path}>{findPage(path)?.content ?? <NotFoundPage />}</RootLayout>;
}
