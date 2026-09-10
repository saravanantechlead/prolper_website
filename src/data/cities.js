/* ──────────────────────────────────────────────────────────
   City pages for local SEO — service × city.

   SOURCE OF TRUTH: the `slug` values here MUST match the city ids in
   Firestore `provinces/ON.cities_dropdown`, and every city here must be
   `status: "enabled"` in `provinces/ON.cities`. That collection is what the
   apps and the web booking gate actually read — if a city ships a landing
   page but is disabled there, the page ranks and then refuses the booking.
   Run `npm run check:cities` to verify the two stay in sync.

   `center` is an approximate municipal centre (townships use their main
   population centre). It is ONLY a fallback geoPoint for provider fan-out when
   Places autocomplete is unavailable — the typed address is what the pro
   navigates to. Never treat it as the customer's actual location.

   Each city carries GENUINELY DISTINCT context (housing stock, geography,
   local character) so these read as real local pages rather than thin
   "doorway" duplicates, which Google demotes. The `context` paragraph is
   rendered into the page body, not just stuffed into the title.
   ────────────────────────────────────────────────────────── */

export const CITIES = {
  toronto: {
    name: "Toronto",
    region: "Toronto",
    center: { lat: 43.6532, lng: -79.3832 },
    blurb: "downtown condo towers and century semis",
    context:
      "Toronto spans everything from downtown condo towers and Victorian semis in the Annex and Riverdale to postwar bungalows across Scarborough, East York and North York. Access, parking and elevator booking matter as much as the work itself, so pros who know the building rules save you the second visit.",
  },
  etobicoke: {
    name: "Etobicoke",
    region: "Toronto",
    center: { lat: 43.6205, lng: -79.5132 },
    blurb: "lakeshore condo towers and postwar bungalows",
    context:
      "Etobicoke runs from the Humber Bay condo towers along the lakeshore through the wartime bungalows of Alderwood, Long Branch and Islington Village up to the deep lots of The Kingsway and Princess Gardens. A lakeshore condo job turns on parking and elevator booking; the older inland streets bring mature trees, original wiring and driveways too narrow for a van.",
  },
  mississauga: {
    name: "Mississauga",
    region: "Peel",
    center: { lat: 43.589, lng: -79.6441 },
    blurb: "lakeside villages and Square One high-rises",
    context:
      "Mississauga runs from the waterfront villages of Port Credit and Clarkson up through the Square One high-rise core to the newer subdivisions around Meadowvale and Churchill Meadows — a wide mix of condo units, townhomes and large detached family homes.",
  },
  brampton: {
    name: "Brampton",
    region: "Peel",
    center: { lat: 43.6832, lng: -79.7629 },
    blurb: "fast-growing subdivisions and large family homes",
    context:
      "One of Canada's fastest-growing cities, Brampton is dominated by large detached and semi-detached family homes in newer subdivisions around Mount Pleasant, Springdale and Castlemore, wrapped around the older Downtown Brampton core and its heritage streets.",
  },
  caledon: {
    name: "Caledon",
    region: "Peel",
    center: { lat: 43.8668, lng: -79.8663 },
    blurb: "rural acreages and village properties",
    context:
      "Caledon is largely rural — estate lots, hobby farms and acreages spread between the villages of Bolton, Caledon East, Inglewood and Alton. Travel time between properties is real here, so booking a pro who already covers the area matters more than in the dense suburbs.",
  },
  markham: {
    name: "Markham",
    region: "York",
    center: { lat: 43.8561, lng: -79.337 },
    blurb: "Unionville heritage homes and Cornell new builds",
    context:
      "Markham pairs the heritage main street of Unionville and its older detached homes with master-planned Cornell, Wismer and Berczy, plus the rising condo cluster at Downtown Markham. A dense, well-established suburb with a strong tech-corridor workforce.",
  },
  vaughan: {
    name: "Vaughan",
    region: "York",
    center: { lat: 43.8361, lng: -79.4983 },
    blurb: "Woodbridge estates and VMC condo towers",
    context:
      "Vaughan covers Woodbridge, Maple, Kleinburg and Thornhill — large newer detached homes and estate properties alongside the fast-rising condo towers of the Vaughan Metropolitan Centre at the end of the subway line.",
  },
  oakville: {
    name: "Oakville",
    region: "Halton",
    center: { lat: 43.4675, lng: -79.6877 },
    blurb: "lakeside heritage homes and Glen Abbey families",
    context:
      "Oakville runs along the lake from Bronte through the heritage downtown to Clarkson's edge, with large custom homes in Old Oakville and Morrison and family subdivisions inland through Glen Abbey, River Oaks and Joshua Creek.",
  },
  burlington: {
    name: "Burlington",
    region: "Halton",
    center: { lat: 43.3255, lng: -79.799 },
    blurb: "lakefront condos and escarpment neighbourhoods",
    context:
      "Burlington sits between Lake Ontario and the Niagara Escarpment, pairing downtown lakefront condos and mature Aldershot streets with the newer family neighbourhoods of Alton Village and Millcroft to the north.",
  },
  milton: {
    name: "Milton",
    region: "Halton",
    center: { lat: 43.5183, lng: -79.8774 },
    blurb: "dense new subdivisions under the escarpment",
    context:
      "Milton grew faster than almost anywhere in Canada, and it shows: dense, recently built subdivisions of townhomes and detached family homes spread out from a small historic downtown, all under the escarpment and Kelso.",
  },
  "halton-hills": {
    name: "Halton Hills",
    region: "Halton",
    center: { lat: 43.6486, lng: -79.9166 },
    blurb: "Georgetown and Acton small-town streets",
    context:
      "Halton Hills is really two towns plus countryside — Georgetown's older brick homes and downtown, Acton's compact village core, and the rural properties and hamlets between them along the escarpment.",
  },
  whitby: {
    name: "Whitby",
    region: "Durham",
    center: { lat: 43.8975, lng: -78.9428 },
    blurb: "Brooklin village and harbourfront family homes",
    context:
      "Whitby pairs the historic village feel of Brooklin to the north with established family subdivisions through the centre and the harbourfront and marina area on Lake Ontario to the south.",
  },
  ajax: {
    name: "Ajax",
    region: "Durham",
    center: { lat: 43.8509, lng: -79.0204 },
    blurb: "planned lakefront communities",
    context:
      "Ajax is a compact, largely planned lakefront town — postwar and 1980s subdivisions through the centre, newer builds north of Taunton, and a well-used waterfront trail system along the Lake Ontario shoreline.",
  },
  pickering: {
    name: "Pickering",
    region: "Durham",
    center: { lat: 43.8384, lng: -79.0868 },
    blurb: "lakeside neighbourhoods and the new Seaton lands",
    context:
      "Pickering runs from the lakeside neighbourhoods of Bay Ridges and Rosebank up through established Amberlea and Liverpool, with the large new Seaton community adding thousands of newly built homes to the north.",
  },
  hamilton: {
    name: "Hamilton",
    region: "Hamilton",
    center: { lat: 43.2557, lng: -79.8711 },
    blurb: "escarpment neighbourhoods and century brick homes",
    context:
      "Hamilton is split by the escarpment: century brick homes on tight lots below in Durand, Strathcona and the North End, and postwar subdivisions spread across the Mountain above. Stairs, rear-lane access and original plumbing are routine in the lower city, so a pro who already works those streets arrives with the right ladder the first time.",
  },
  guelph: {
    name: "Guelph",
    region: "Guelph",
    center: { lat: 43.5448, lng: -80.2482 },
    blurb: "limestone heritage homes and student rentals",
    context:
      "Guelph pairs limestone heritage houses around St. George's Square and The Ward with newer family subdivisions in the south end and a dense student rental belt near the university. That rental belt sets the city's rhythm — move-out cleans and fast turnaround repairs cluster into a few weeks each spring and fall.",
  },
  kitchener: {
    name: "Kitchener",
    region: "Waterloo",
    center: { lat: 43.4516, lng: -80.4925 },
    blurb: "converted factory lofts and postwar family streets",
    context:
      "Kitchener runs from converted factory lofts and new towers along the ION line downtown through settled postwar neighbourhoods in Forest Heights and Stanley Park out to the fast-growing subdivisions of Doon and Huron Park. Tech-sector hours push a lot of the work here into evenings and weekends.",
  },
  cambridge: {
    name: "Cambridge",
    region: "Waterloo",
    center: { lat: 43.3616, lng: -80.3144 },
    blurb: "three river towns and stone century houses",
    context:
      "Cambridge is really three towns — Galt, Preston and Hespeler — stitched along the Grand and Speed rivers, with stone century houses near the old mills and newer subdivisions spreading east toward the 401. Street names repeat across the former towns, so a pro who knows which Main Street you mean saves a wasted trip.",
  },
  waterloo: {
    name: "Waterloo",
    region: "Waterloo",
    center: { lat: 43.4643, lng: -80.5204 },
    blurb: "university rentals and uptown professional homes",
    context:
      "Waterloo is shaped by its two universities: dense student rentals and purpose-built towers near campus, established professional homes around Uptown and Westmount, and newer builds pushing north past Conservation Drive. The May and September lease turnovers concentrate cleaning and repair work into a few intense weeks.",
  },
};

export const CITY_SLUGS = Object.keys(CITIES);

/* Regions, for grouped internal linking on the landing pages. */
export const REGIONS = ["Toronto", "Peel", "York", "Halton", "Durham", "Hamilton", "Waterloo", "Guelph"];

export const CITIES_BY_REGION = REGIONS.map((region) => ({
  region,
  slugs: CITY_SLUGS.filter((s) => CITIES[s].region === region),
}));

/* Human-readable service-area line, reused across pages and meta. */
/* Lowercased city name -> record, for resolving the free-text city strings that
   Firestore and Google Places hand back (neither gives us our slug). */
export const CITY_BY_NAME = new Map(
  CITY_SLUGS.map((slug) => [CITIES[slug].name.toLowerCase(), { slug, ...CITIES[slug] }])
);

/* Rough service-area bounding box — soft locationBias for address autocomplete.
   It moved west with the service area: at west: -80.10 it cut off Kitchener
   (-80.49), Waterloo (-80.52) and Cambridge (-80.31) entirely, and at
   south: 43.25 it clipped Hamilton (43.26). */
export const GTA_BOUNDS = { north: 44.05, south: 43.10, east: -78.80, west: -80.70 };

/* Last-resort geoPoint when we can't resolve a city at all (downtown Toronto). */
export const GTA_CENTER = { lat: 43.6532, lng: -79.3832 };

/* The served area is no longer GTA-only: Hamilton, Guelph and Waterloo Region
   sit outside it, so copy reading "the Greater Toronto Area" is now wrong. */
export const SERVICE_AREA_LABEL = "the GTA and Southwestern Ontario";
export const SERVICE_AREA_SHORT = "the GTA & SW Ontario";
export const CITY_COUNT = CITY_SLUGS.length;
