/* ──────────────────────────────────────────────────────────
   GTA city pages for local SEO — service × city.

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
  "richmond-hill": {
    name: "Richmond Hill",
    region: "York",
    center: { lat: 43.8828, lng: -79.4403 },
    blurb: "Yonge Street condos and Oak Ridges homes",
    context:
      "Richmond Hill stretches along the Yonge Street corridor, mixing mid-rise condos and older established neighbourhoods in the south with the newer, larger homes of Oak Ridges and Jefferson backing onto the moraine.",
  },
  newmarket: {
    name: "Newmarket",
    region: "York",
    center: { lat: 44.0592, lng: -79.4613 },
    blurb: "historic Main Street and family subdivisions",
    context:
      "Newmarket keeps a genuinely historic Main Street and older homes near the Holland River, surrounded by family subdivisions in Stonehaven, Glenway and Woodland Hill and the retail hub around Upper Canada Mall.",
  },
  aurora: {
    name: "Aurora",
    region: "York",
    center: { lat: 44.0065, lng: -79.4504 },
    blurb: "heritage core and large-lot established streets",
    context:
      "Aurora is an established York Region town with a protected heritage core along Yonge and Wellington, mature large-lot streets in the Aurora Heights and Regency Acres areas, and newer subdivisions filling in to the northeast.",
  },
  "whitchurch-stouffville": {
    name: "Whitchurch-Stouffville",
    region: "York",
    center: { lat: 43.9709, lng: -79.2445 },
    blurb: "small-town core with rural acreages",
    context:
      "Whitchurch-Stouffville combines a compact small-town core around Main Street with rapid subdivision growth and a large surrounding rural township of acreages, farms and country properties on the Oak Ridges Moraine.",
  },
  georgina: {
    name: "Georgina",
    region: "York",
    center: { lat: 44.2333, lng: -79.4667 },
    blurb: "Lake Simcoe shoreline cottages and year-round homes",
    context:
      "Georgina sits on the south shore of Lake Simcoe, taking in Keswick, Sutton and Jackson's Point. Housing runs from converted cottages and waterfront properties to newer year-round subdivisions, with a strong seasonal rhythm to what people need done.",
  },
  "east-gwillimbury": {
    name: "East Gwillimbury",
    region: "York",
    center: { lat: 44.1024, lng: -79.4269 },
    blurb: "brand-new subdivisions and rural hamlets",
    context:
      "East Gwillimbury has been one of the fastest-growing municipalities in the country, with brand-new subdivisions in Holland Landing, Sharon and Queensville going up alongside long-standing rural hamlets and farm properties.",
  },
  king: {
    name: "King",
    region: "York",
    center: { lat: 43.9298, lng: -79.5285 },
    blurb: "estate properties and horse-country acreages",
    context:
      "King Township is estate and horse country — large acreages, farms and custom homes around King City, Nobleton and Schomberg, with generous lots and long driveways that shape what outdoor and property work involves.",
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
  oshawa: {
    name: "Oshawa",
    region: "Durham",
    center: { lat: 43.8971, lng: -78.8658 },
    blurb: "wartime housing and growing north-end subdivisions",
    context:
      "Oshawa's older south and central neighbourhoods carry wartime and postwar housing from the city's auto-manufacturing years, while the north end around Taunton and Windfields has filled in with newer family subdivisions and student rentals near Ontario Tech.",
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
  clarington: {
    name: "Clarington",
    region: "Durham",
    center: { lat: 43.9126, lng: -78.6879 },
    blurb: "Bowmanville heritage streets and rural hamlets",
    context:
      "Clarington takes in Bowmanville's heritage downtown and older brick homes, growing Courtice, plus Newcastle, Orono and a broad rural area of farms and hamlets stretching north from the lake.",
  },
  uxbridge: {
    name: "Uxbridge",
    region: "Durham",
    center: { lat: 44.1085, lng: -79.1206 },
    blurb: "historic downtown and trail-country acreages",
    context:
      "Uxbridge calls itself the Trail Capital of Canada — a historic downtown of older homes surrounded by moraine countryside, acreages and hobby farms where properties are large and spread out.",
  },
  scugog: {
    name: "Scugog",
    region: "Durham",
    center: { lat: 44.1006, lng: -78.9456 },
    blurb: "Port Perry lakefront and rural township",
    context:
      "Scugog centres on Port Perry's heritage main street and Lake Scugog waterfront, ringed by a rural township of farmland, island properties and country homes well outside the suburban grid.",
  },
  brock: {
    name: "Brock",
    region: "Durham",
    center: { lat: 44.43, lng: -79.145 },
    blurb: "Beaverton lakeshore and farm country",
    context:
      "Brock Township is the northern edge of the GTA — Beaverton on the Lake Simcoe shore plus Cannington and Sunderland, surrounded by working farm country where trades travel real distances between jobs.",
  },
};

export const CITY_SLUGS = Object.keys(CITIES);

/* Regions, for grouped internal linking on the landing pages. */
export const REGIONS = ["Toronto", "Peel", "York", "Halton", "Durham"];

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

/* Rough GTA bounding box — soft locationBias for address autocomplete.
   Wide enough to cover Burlington in the southwest and Brock in the northeast. */
export const GTA_BOUNDS = { north: 44.50, south: 43.25, east: -78.50, west: -80.10 };

/* Last-resort geoPoint when we can't resolve a city at all (downtown Toronto). */
export const GTA_CENTER = { lat: 43.6532, lng: -79.3832 };

export const SERVICE_AREA_LABEL = "the Greater Toronto Area";
export const SERVICE_AREA_SHORT = "the GTA";
export const CITY_COUNT = CITY_SLUGS.length;
