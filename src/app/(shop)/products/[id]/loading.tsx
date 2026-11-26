import Container from "@/components/ui/Container";
import Skeleton from "@/components/ui/Skeleton";
import PageTransition from "@/components/motion/PageTransition";

/** Mirrors the product page layout so nothing jumps when it loads. */
export default function ProductLoading() {
  return (
    <PageTransition>
      <Container className="flex flex-col gap-6 pb-28 pt-6 lg:pb-12" aria-busy="true">
        <Skeleton className="h-4 w-64" />

        <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
          <div className="flex flex-col gap-3">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <div className="flex gap-2 p-1">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="size-16 sm:size-20" />
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-2/3" />
              <Skeleton className="h-4 w-40" />
            </div>
            <Skeleton className="h-9 w-40" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
            <Skeleton className="h-12 w-36 rounded-full" />
            <div className="flex flex-col gap-3 sm:flex-row">
              <Skeleton className="h-13 rounded-full sm:flex-1" />
              <Skeleton className="h-13 rounded-full sm:flex-1" />
            </div>
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        </div>
      </Container>
    </PageTransition>
  );
}
