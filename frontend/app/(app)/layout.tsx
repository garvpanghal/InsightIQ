import { Nav } from "@/components/shared/nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Nav variant="app" />
      <main className="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</main>
    </>
  );
}
