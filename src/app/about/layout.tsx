export default function AboutLayout({
  children,
  title,
}: Readonly<{
  children: React.ReactNode;
  title: string;
}>) {
  return (
    <div className="mx-1">
      <h1 className="text-center text-2xl lg:-mt-12 lg:mb-12">{title}</h1>
      {children}
    </div>
  );
}
