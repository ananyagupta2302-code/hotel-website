import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useState, useEffect, Suspense } from "react";
import { Search, MapPin, Star, SlidersHorizontal, ArrowRight, Hotel as HotelIcon } from "lucide-react";

import { fetchHotels, type HotelListParams } from "@/lib/hotels-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";

const PAGE_SIZE = 12;

const searchSchema = z.object({
  q: fallback(z.string(), "").default(""),
  location: fallback(z.string(), "").default(""),
  minPrice: fallback(z.number(), 1000).default(1000),
  maxPrice: fallback(z.number(), 10000).default(10000),
  minRating: fallback(z.number(), 0).default(0),
  maxRating: fallback(z.number(), 5).default(5),
  order: fallback(z.string(), "-rating").default("-rating"),
  page: fallback(z.number().int().min(1), 1).default(1),
});

type SearchState = z.infer<typeof searchSchema>;

function toApiParams(s: SearchState): HotelListParams {
  return {
    search: s.q || undefined,
    location: s.location || undefined,
    minPrice: s.minPrice !== 1000 ? s.minPrice : undefined,
    maxPrice: s.maxPrice !== 10000 ? s.maxPrice : undefined,
    minRating: s.minRating > 0 ? s.minRating : undefined,
    maxRating: s.maxRating < 5 ? s.maxRating : undefined,
    orderBy: s.order,
    limit: PAGE_SIZE,
    skip: (s.page - 1) * PAGE_SIZE,
  };
}

const hotelsQuery = (s: SearchState) =>
  queryOptions({
    queryKey: ["hotels", s],
    queryFn: () => fetchHotels(toApiParams(s)),
  });

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(searchSchema),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(hotelsQuery(deps)),
  component: HomePage,
  errorComponent: ({ error }) => (
    <div className="p-8 text-center text-destructive">Failed to load hotels: {error.message}</div>
  ),
});

function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <Hero />
      <main className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <FiltersPanel />
            </div>
          </aside>
          <section>
            <ListingToolbar />
            <Suspense fallback={<HotelGridSkeleton />}>
              <HotelGrid />
            </Suspense>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <HotelIcon className="h-5 w-5" />
          </div>
          <span className="font-display text-xl font-semibold">StayFinder</span>
        </Link>
        <div className="text-sm text-muted-foreground hidden sm:block">
          Discover your perfect stay
        </div>
      </div>
    </header>
  );
}

function Hero() {
  const navigate = useNavigate({ from: "/" });
  const search = Route.useSearch();
  const [q, setQ] = useState(search.q);
  useEffect(() => setQ(search.q), [search.q]);

  return (
    <section className="relative overflow-hidden border-b border-border/60 bg-gradient-to-br from-primary via-primary to-primary/80 text-primary-foreground">
      <div className="absolute inset-0 opacity-20" style={{
        backgroundImage: "radial-gradient(circle at 20% 20%, hsl(0 0% 100% / 0.3), transparent 40%), radial-gradient(circle at 80% 60%, hsl(0 0% 100% / 0.2), transparent 40%)"
      }} />
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-28">
        <h1 className="max-w-2xl font-display text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">
          Find a stay you'll actually remember.
        </h1>
        <p className="mt-4 max-w-xl text-base text-primary-foreground/80 sm:text-lg">
          Browse 500+ hotels across India — filter by city, price and rating and book your next escape in minutes.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ search: (prev: SearchState) => ({ ...prev, q, page: 1 }) });
          }}
          className="mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl bg-card p-2 shadow-2xl sm:flex-row"
        >
          <div className="flex flex-1 items-center gap-2 px-3 text-foreground">
            <Search className="h-5 w-5 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search hotels by name or city…"
              className="border-0 bg-transparent shadow-none focus-visible:ring-0"
            />
          </div>
          <Button type="submit" size="lg" className="bg-gold text-gold-foreground hover:bg-gold/90">
            Search
          </Button>
        </form>
      </div>
    </section>
  );
}

function FiltersPanel({ onApply }: { onApply?: () => void } = {}) {
  const navigate = useNavigate({ from: "/" });
  const s = Route.useSearch();
  const [location, setLocation] = useState(s.location);
  const [price, setPrice] = useState<[number, number]>([s.minPrice, s.maxPrice]);
  const [rating, setRating] = useState<[number, number]>([s.minRating, s.maxRating]);

  useEffect(() => setLocation(s.location), [s.location]);
  useEffect(() => setPrice([s.minPrice, s.maxPrice]), [s.minPrice, s.maxPrice]);
  useEffect(() => setRating([s.minRating, s.maxRating]), [s.minRating, s.maxRating]);

  const apply = () => {
    navigate({
      search: (prev: SearchState) => ({
        ...prev,
        location,
        minPrice: price[0],
        maxPrice: price[1],
        minRating: rating[0],
        maxRating: rating[1],
        page: 1,
      }),
    });
    onApply?.();
  };

  const reset = () => {
    navigate({
      search: {
        q: "",
        location: "",
        minPrice: 1000,
        maxPrice: 10000,
        minRating: 0,
        maxRating: 5,
        order: "-rating",
        page: 1,
      },
    });
    onApply?.();
  };

  return (
    <div className="space-y-6 rounded-2xl border border-border bg-card p-5">
      <div>
        <h3 className="font-display text-lg font-semibold">Filters</h3>
        <p className="text-xs text-muted-foreground">Refine your search</p>
      </div>

      <div className="space-y-2">
        <Label>Location</Label>
        <Input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. Goa, Mumbai"
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Price / night</Label>
          <span className="text-xs text-muted-foreground">
            ₹{price[0].toLocaleString()} – ₹{price[1].toLocaleString()}
          </span>
        </div>
        <Slider
          min={1000}
          max={10000}
          step={100}
          value={price}
          onValueChange={(v) => setPrice([v[0], v[1]] as [number, number])}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label>Rating</Label>
          <span className="text-xs text-muted-foreground">
            {rating[0].toFixed(1)} – {rating[1].toFixed(1)}
          </span>
        </div>
        <Slider
          min={0}
          max={5}
          step={0.5}
          value={rating}
          onValueChange={(v) => setRating([v[0], v[1]] as [number, number])}
        />
      </div>

      <div className="flex gap-2 pt-2">
        <Button onClick={apply} className="flex-1">Apply</Button>
        <Button onClick={reset} variant="outline">Reset</Button>
      </div>
    </div>
  );
}

function ListingToolbar() {
  const navigate = useNavigate({ from: "/" });
  const s = Route.useSearch();

  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-display text-2xl font-semibold">Available hotels</h2>
        <p className="text-sm text-muted-foreground">
          {s.q || s.location ? `Filtered results` : "Handpicked stays across India"}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <div className="lg:hidden">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon">
                <SlidersHorizontal className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[320px] overflow-y-auto">
              <SheetHeader className="mb-4">
                <SheetTitle>Filters</SheetTitle>
              </SheetHeader>
              <FiltersPanel />
            </SheetContent>
          </Sheet>
        </div>
        <Select
          value={s.order}
          onValueChange={(v) => navigate({ search: (prev: SearchState) => ({ ...prev, order: v, page: 1 }) })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="-rating">Top rated</SelectItem>
            <SelectItem value="rating">Lowest rated</SelectItem>
            <SelectItem value="price">Price: low to high</SelectItem>
            <SelectItem value="-price">Price: high to low</SelectItem>
            <SelectItem value="name">Name (A–Z)</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function HotelGrid() {
  const s = Route.useSearch();
  const { data } = useSuspenseQuery(hotelsQuery(s));
  const navigate = useNavigate({ from: "/" });

  if (data.data.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-12 text-center">
        <p className="font-display text-xl">No hotels match your filters</p>
        <p className="mt-2 text-sm text-muted-foreground">Try widening your price or rating range.</p>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(data.count / PAGE_SIZE));

  return (
    <>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {data.data.map((h) => (
          <Link
            key={h.id}
            to="/hotels/$hotelId"
            params={{ hotelId: String(h.id) }}
            className="group"
          >
            <Card className="h-full overflow-hidden border-border/70 transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-xl pt-0">
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                <img
                  src={h.thumbnail}
                  alt={h.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <Badge className="absolute left-3 top-3 gap-1 bg-background/95 text-foreground hover:bg-background">
                  <Star className="h-3 w-3 fill-gold text-gold" />
                  {h.rating.toFixed(1)}
                </Badge>
              </div>
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold leading-tight line-clamp-1">{h.name}</h3>
                </div>
                <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {h.location}
                </p>
                <p className="mt-3 text-sm text-muted-foreground line-clamp-2">{h.description}</p>
                <div className="mt-4 flex items-end justify-between">
                  <div>
                    <span className="text-2xl font-semibold text-foreground">
                      ₹{Math.round(parseFloat(h.price)).toLocaleString()}
                    </span>
                    <span className="text-sm text-muted-foreground"> / night</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                    View <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          Showing <span className="font-medium text-foreground">{(s.page - 1) * PAGE_SIZE + 1}</span>–
          <span className="font-medium text-foreground">{(s.page - 1) * PAGE_SIZE + data.returned}</span> of{" "}
          <span className="font-medium text-foreground">{data.count}</span>
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            disabled={s.page <= 1}
            onClick={() => navigate({ search: (p: SearchState) => ({ ...p, page: p.page - 1 }) })}
          >
            Previous
          </Button>
          <span className="text-sm">
            Page <span className="font-medium">{s.page}</span> of {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={s.page >= totalPages}
            onClick={() => navigate({ search: (p: SearchState) => ({ ...p, page: p.page + 1 }) })}
          >
            Next
          </Button>
        </div>
      </div>
    </>
  );
}

function HotelGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-xl border border-border">
          <Skeleton className="aspect-[4/3] w-full" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-8 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border/60 bg-card">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
        <p>© {new Date().getFullYear()} StayFinder. Built as a demo project.</p>
        <p>Powered by the DemoHotels public API</p>
      </div>
    </footer>
  );
}
