import { LandingNavbar } from "@/components/landing/landing-navbar";
import { Footer } from "@/components/landing/footer";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LandingNavbar />
      <main>{children}</main>
      <Footer />
    </>
  );
}
