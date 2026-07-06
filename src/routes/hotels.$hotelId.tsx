import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, MapPin, Star, Wifi, Coffee, Utensils, Car, Waves, ShieldCheck } from "lucide-react";

import { fetchHotel } from "@/lib/hotels-api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";

const hotelQuery = (id: string) =>
  queryOptions({
    queryKey: ["hotel", id],
    queryFn: async () => {
      try {
        return await fetchHotel(id);
      } catch {
        throw notFound();
      }
    },
  });

export const Route = createFileRoute("/hotels/$hotelId")({
  loader: ({ params, context }) => context.queryClient.ensureQueryData(hotelQuery(params.hotelId)),
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Hotel not found · StayFinder" }, { name: "robots", content: "noindex" }] };
    }
    const h = loaderData;
    const title = `${h.name} · ${h.location} — StayFinder`;
    const desc = h.description.slice(0, 155);
    return {
      meta: [
        { title },
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:image", content: h.thumbnail },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: h.thumbnail },
      ],
    };
  },
  component: HotelDetail,
  errorComponent: ({ error }) => (
    <div className="p-8 text-center text-destructive">Failed to load hotel: {error.message}</div>
  ),
  notFoundComponent: () => (
    <div className="mx-auto max-w-lg p-12 text-center">
      <h1 className="font-display text-3xl">Hotel not found</h1>
      <p className="mt-2 text-muted-foreground">The hotel you're looking for doesn't exist.</p>
      <Link to="/" className="mt-6 inline-block text-primary underline">Back to all hotels</Link>
    </div>
  ),
});

const amenities = [
  { icon: Wifi, label: "Free Wi-Fi" },
  { icon: Coffee, label: "Breakfast" },
  { icon: Utensils, label: "Restaurant" },
  { icon: Car, label: "Parking" },
  { icon: Waves, label: "Pool" },
  { icon: ShieldCheck, label: "24/7 Security" },
];

function HotelDetail() {
  const { hotelId } = Route.useParams();
  const { data: h } = useSuspenseQuery(hotelQuery(hotelId));
  const photos = [h.thumbnail, ...(h.photos ?? [])].slice(0, 6);
  const [active, setActive] = useState(0);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> All hotels
          </Link>
          <span className="font-display text-lg font-semibold">StayFinder</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
        <div className="mb-6">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4" /> {h.location}
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{h.name}</h1>
          <div className="mt-3 flex items-center gap-3">
            <Badge className="gap-1 bg-gold text-gold-foreground hover:bg-gold">
              <Star className="h-3.5 w-3.5 fill-current" />
              {h.rating.toFixed(1)}
            </Badge>
            <span className="text-sm text-muted-foreground">Guest rating</span>
          </div>
        </div>

        {}
        <div className="grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-4">
            <div className="aspect-[16/9] overflow-hidden rounded-2xl bg-muted">
              <img src={photos[active]} alt={h.name} className="h-full w-full object-cover" />
            </div>
          </div>
          {photos.map((p, i) => (
            <button
              key={p + i}
              onClick={() => setActive(i)}
              className={`aspect-[4/3] overflow-hidden rounded-lg bg-muted ring-offset-2 transition ${
                active === i ? "ring-2 ring-primary" : "opacity-80 hover:opacity-100"
              }`}
            >
              <img src={p} alt={`${h.name} photo ${i + 1}`} className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
          <div>
            <h2 className="font-display text-2xl font-semibold">About this stay</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-foreground/90">{h.description}</p>

            <h3 className="mt-10 font-display text-xl font-semibold">Amenities</h3>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {amenities.map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-3 rounded-lg border border-border bg-card p-3">
                  <Icon className="h-5 w-5 text-primary" />
                  <span className="text-sm">{label}</span>
                </div>
              ))}
            </div>
          </div>

          <aside>
            <div className="sticky top-24 rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-baseline gap-1">
                <span className="text-3xl font-semibold">₹{Math.round(parseFloat(h.price)).toLocaleString()}</span>
                <span className="text-muted-foreground">/ night</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">Taxes & fees included</p>

              <Dialog>
                <DialogTrigger asChild>
                  <Button size="lg" className="mt-5 w-full bg-gold text-gold-foreground hover:bg-gold/90">
                    Book now
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Booking request received</DialogTitle>
                    <DialogDescription>
                      Thanks for choosing {h.name}. This is a demo project — no real booking or payment is made.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => {}}>Close</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <ul className="mt-6 space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> Free cancellation up to 24h</li>
                <li className="flex items-center gap-2"><Star className="h-4 w-4 text-primary" /> {h.rating.toFixed(1)} guest rating</li>
                <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> {h.location}</li>
              </ul>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
