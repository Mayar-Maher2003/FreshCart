import type { Metadata } from "next";
import BrandLogo from "@/components/BrandLogo";
import { Eyebrow } from "@/components/SectionHeader";
import Container from "@/components/ui/Container";
import { getBrands } from "@/lib/api";
import PageTransition from "@/components/motion/PageTransition";
import Reveal from "@/components/motion/Reveal";

export const metadata: Metadata = { title: "Brands" };

export default async function BrandsPage() {
  const brands = (await getBrands()).data.sort((a, b) => a.name.localeCompare(b.name));

  return (
    <PageTransition>
      <Container className="py-8">
        <Eyebrow className="mb-2">Trusted</Eyebrow>
        <h1 className="mb-2 text-3xl md:text-4xl">Brands</h1>
        <p className="mb-8 text-text-muted">Shop your favorite brands.</p>

        <Reveal as="ul" stagger className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {brands.map((brand) => (
            <li key={brand._id}>
              <BrandLogo brand={brand} showName />
            </li>
          ))}
        </Reveal>
      </Container>
    </PageTransition>
  );
}
