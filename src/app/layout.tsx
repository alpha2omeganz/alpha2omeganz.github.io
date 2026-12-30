import "./globals.css";
import Header from "@/components/header";

export default function RootLayout({
  children,
  path,
}: Readonly<{
  path: string;
  children: React.ReactNode;
}>) {
  return (
    <main className="lg:ml-[calc(50%+25px)] lg:-translate-x-1/2 lg:mt-8 lg:w-[880px] w-screen mb-8">
      <Header path={path} />
      <div>
        {children}
      </div>
    </main>
  );
}
