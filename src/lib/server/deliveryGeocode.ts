import { geocodeArea } from "./geocode";

/* Where a delivery is going, as coordinates — resolved on the server from the
   address the buyer typed, never taken from the browser (a browser could just
   claim to be next door and get a cheaper price).

   Cached per (address, state) for an hour. The cart quote is asked for as the
   buyer types and the checkout asks again a moment later; both must price the
   SAME point or the quote the buyer saw and the amount they are charged could
   disagree by a geocoder's whim. The cache also keeps us a polite user of the
   public geocoder. A failed lookup is cached too, briefly, so a bad address
   doesn't hammer it. */

const TTL_MS = 60 * 60 * 1000;
const MISS_TTL_MS = 2 * 60 * 1000;
const MAX_ENTRIES = 500;

type Coords = { lat: number; lng: number } | null;
const cache = new Map<string, { at: number; coords: Coords }>();

export async function geocodeDeliveryAddress(
  address: string | null | undefined,
  state: string | null | undefined,
): Promise<Coords> {
  const a = (address ?? "").trim().replace(/\s+/g, " ");
  const s = (state ?? "").trim();
  if (a.length < 6 || !s) return null;

  const key = `${a.toLowerCase()}|${s.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < (hit.coords ? TTL_MS : MISS_TTL_MS)) {
    return hit.coords;
  }

  const found = await geocodeArea(`${a}, ${s}, Nigeria`);
  const coords = found ? { lat: found.lat, lng: found.lng } : null;

  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), coords });
  return coords;
}
