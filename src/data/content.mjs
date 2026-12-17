// All site copy lives here. It is carried over from www.e-d-s.com.au (tidied,
// de-duplicated and set in Australian English), so nothing on the new site
// claims more than the old one did.
import { existsSync } from "node:fs";

// Images live in src/assets/img and are copied to dist/assets/img by the build.
// "@root/" is swapped for each page's path back to the site root in layout().
// A product shot's WebP twin (tools/products.py) is served when there is one.
export const img = (file) => {
  const webp = file.replace(/\.(png|jpe?g)$/i, ".webp");
  return `@root/assets/img/${webp !== file && existsSync(new URL(`../assets/img/${webp}`, import.meta.url)) ? webp : file}`;
};
// Documents (datasheets, white papers, software) live in src/assets/docs.
export const localDoc = (file) => `@root/assets/docs/${file}`;
// Photographs live in src/assets/img/photos, prepared by tools/photos.py, and
// are named here as { photo: "<name>", alt, caption }: `figure` (or a pair as
// `figures`) on a service or solution page, `asideFigure` for a product shot
// in its sidebar. Every photo is shown in the same 3:2 frame with the same
// teal grade; `pos` picks the part to keep when the crop bites ("50% 20%"
// keeps the top) and `plain: true` shows a drawing whole, in its own colours.
// The photos are EDS's own site photos unless noted.
// Where there is no photograph of a method, a page can show an illustration
// (`diagram: "<id>"`, drawn by diagrams.mjs from `diagrams` below) or a
// FlowSense screen (`screen` beside the opening text, `shot` under a block),
// as { name, alt, caption } from src/assets/img/flowsense.

export const site = {
  name: "Environmental Data Services",
  short: "EDS",
  tagline: "Monitoring Australia's water, wastewater and environment since 1991.",
  phone: "1300 721 683",
  phoneHref: "tel:1300721683",
  email: "eds@e-d-s.com.au",
  sales: "sales@e-d-s.com.au",
  service: "service@e-d-s.com.au",
  // Web3Forms access key (https://web3forms.com). The enquiry and sign-up
  // forms send through it to the address the key was created for, which
  // should be eds@e-d-s.com.au. It is safe to publish. The build stops if it
  // is empty.
  formKey: "4fd0d5e0-cb94-40ad-adda-7c634e765045",
  address: ["13/20–22 Ellerslie Road", "Meadowbrook QLD 4131", "Australia"],
  hours: "Monday to Friday, 7:30am to 4:30pm",
  founded: 1991,
  // The live address, used for canonical links, the sitemap and share cards.
  url: "https://www.e-d-s.com.au",
  // Head office hours, in head office time. Drives the "open now" status.
  // `closures` are breaks when head office is shut all day: from `from` to
  // the day before `reopens` (dates in head office time). The status names
  // the break and the day it reopens.
  openingHours: { days: [1, 2, 3, 4, 5], opens: "07:30", closes: "16:30", timeZone: "Australia/Brisbane",
    closures: [{ name: "Christmas", from: "2026-12-18", reopens: "2027-01-04" }] },
  // Christmas on the home page: a greeting with the dates of the closure
  // named here (above), a sprig of Christmas bush, festoon lights. It shows
  // from `from` to `to`, both days included, by the date in head office time
  // (build.mjs: christmasCheck), so it comes off by itself.
  christmas: { from: "2026-12-04", to: "2027-01-01", closure: "Christmas" },
  logo: img("eds-logo-colour.png"),
  logoWhite: img("eds-logo-white-large.png"),
  flowsenseUrl: "https://edsflowsense.au/",
  remoteDataUrl: "https://www.detecdata-en.com/",
  legal: "EDS & DAUS Pty Ltd",
  // EDS's own profiles elsewhere (LinkedIn, YouTube, the Google Business
  // Profile's share link and so on). They go into the structured data as
  // `sameAs`, which is how Google ties those profiles to this site.
  profiles: [],
  // Site ownership tokens: the `content` of the meta tag Google Search
  // Console and Bing Webmaster Tools each offer under "HTML tag". Each goes
  // on the home page when set. Not needed for a domain verified by DNS.
  verify: { google: "", bing: "" },
  // The IndexNow key (https://www.indexnow.org). The build publishes it as
  // /<key>.txt, and the publish workflow uses it to tell Bing and the other
  // IndexNow search engines which pages changed (tools/indexnow.mjs). Any
  // 32 hex characters; changing it only means the next publish sends every page.
  indexNowKey: "d968c1e599ceeb8a6cdacc2021cf1270",
};

// The contact page's photo of the head office, over the ways to reach us.
export const headOffice = { photo: "head-office", alt: "The EDS head office: a two-storey unit with a roller door in an industrial estate, with an EDS van parked out the front", caption: "Our head office at Meadowbrook, Queensland.", pos: "50% 60%" };

export const offices = [
  { city: "Brisbane", state: "QLD", note: "Head office, Meadowbrook", lon: 153.1, lat: -27.66, head: true },
  { city: "Richmond", state: "NSW", note: "Serving NSW and the ACT", lon: 150.75, lat: -33.6 },
  { city: "Boronia", state: "VIC", note: "Serving Victoria", lon: 145.28, lat: -37.86 },
  { city: "Adelaide", state: "SA", note: "Serving South Australia", lon: 138.6, lat: -34.93 },
];

// The home hero's paragraph: 20 words at most, so the hero fits one screen.
export const homeLede = "Australia's largest supplier of water and wastewater monitoring equipment, with our own crews and data platform. Australian owned since 1991.";

// The figures under the home page's closing buttons, all the user's own
// (14 December 2026): every site installed is recording, and a typical site
// logs six values a minute. The data points a minute come from these, and
// "so far today" is worked out, not read from FlowSense: that rate times the
// time since midnight head office time. No note on the page (the user's
// call). Raise `sites` as the sites go in.
export const fleet = {
  sites: 521,
  valuesPerLog: 6,
  logMinutes: 1,
};

// The proof row on the solutions page: four statements at one weight. Each
// is a claim made elsewhere on the site (the About timeline, the footer
// credentials, the DaaS page).
export const proof = [
  { lead: "Looking after Defence & Transurban sites", text: "An Australian Defence facility since 2003, and Transurban since 2015." },
  { lead: "Supplied, installed & serviced by EDS", text: "Our own loggers and flow meters, plus Detectronic, Hach, ORI, Beadedstream and more, fitted and maintained by our crews." },
  { lead: "Sydney Water panel provider", text: "Sewer flow and level instruments on a five-year panel, and EDS loggers at the Bureau of Meteorology since the 1990s." },
  { lead: "Certified for the sewer", text: "Intrinsically safe instruments under ATEX and IECEx for Zone 0. And 99.95% data availability under EDS Data as a Service." },
];

export const launch = {
  // EVO AV, across the top of the products band (17 December 2026).
  eyebrow: "New from EDS",
  heading: "EVO AV: the new era of sewer flow monitoring.",
  text: "A complete sewer flow meter in one sensor, with no transmitter to power or house. It makes flow monitoring possible at more sites than ever before.",
  proof: "Field-tested on the network of Australia's largest water authority.",
  link: "Meet EVO AV",
  href: "products/evo-av.html",
  image: img("evo/hero.webp"),
};

// The instrument shelf on the home page: four flagship instruments on one
// plate, each with its maker, its name and what it is in a few words (`kind`,
// the tag or label of its own page). `fit` is how much of the shot's height
// the image may take, so the four sit at a believable relative size. Product
// shots on transparent backgrounds only. `text` and `specs` are the longer
// line and two facts the shelf showed until November 2026.
export const shelf = {
  heading: "Instruments we build, supply & service.",
  lede: "We build our own loggers and flow meters, and represent Detectronic, Hach, ORI, Beadedstream and others. Buy or hire, and we'll install and service them.",
  items: [
    { name: "MSFM S2 with LIDoTT", kind: "Area velocity flow meter", maker: "Detectronic", href: "products/msfm-s2-5t.html", image: img("detectronic-msfm-s2-lidott.png"), fit: 100,
      text: "The area velocity meter our sewer fleet runs on, with the level sensor that keeps measuring as the chamber surcharges.", specs: ["ATEX and IECEx Zone 0", "LIDoTT level to ± 2 mm"] },
    // Alarm2 took the LIDoTT Alarm's place at EDS's request (25 November 2026);
    // its shot is the catalogue one trimmed to the device (`-cut`), so it
    // stands on the plate's baseline with the others
    { name: "Alarm2", kind: "Radar level monitor", maker: "Detectronic", href: "products/alarm2.html", image: img("detectronic-alarm2-cut.png"), fit: 60,
      text: "Radar level sensor, battery and modem in one device, with high, low and rate of change alarms.", specs: ["Radar level to ± 5 mm", "Over five years on battery"] },
    { name: "Hawk", kind: "Battery-powered 4G logger", maker: "EDS", href: "products/hawk.html", image: img("hawk.png"), fit: 94,
      text: "The 4G logger built for Australian sewer networks. It lives inside the manhole, with no cabinet to build and no power to bring to site.", specs: ["IP68 submersible", "Designed and built by EDS"] },
    { name: "E-Flow 3", kind: "Dual-mode sewer flow meter", maker: "EDS", href: "products/e-flow-3.html", image: img("e-flow-3.png"), fit: 72,
      text: "Contactless radar measures velocity and depth in normal flow. When the sewer surcharges, ultrasonic and pressure sensors take over.", specs: ["Four sensors, no gap in the record", "Designed and built by EDS"] },
  ],
};

export const stats = [
  { value: 1991, label: "Founded in Queensland", plain: true },
  { value: 4, label: "Offices across Australia" },
  { value: 99.95, suffix: "%", decimals: 2, label: "Data availability under EDS DaaS" },
  { value: 24, suffix: "/7", label: "Real-time monitoring and alarms" },
];

/* ------------------------------------------------------------------ */
/* Services                                                            */
/* ------------------------------------------------------------------ */
// Services are listed by group, in this order, on the services page and in
// the menus, and all of them by group on the home page (each group's `icon`
// is drawn beside its name there). `featured` services also appear in the
// footer. `solutions` links a service to the solution pages (the old site's
// "Applications") it is used for, and `papers` to white papers by id.
// `pageTitle` (also on solutions and brands) is the whole title shown in
// Google and the browser tab, in place of "<title> | EDS", where the short
// title leaves out the words people search for. Keep it to 60 characters and
// to words the page's own copy uses; the build warns when a title runs longer.
// `description` (also on solutions and brands) is the line Google shows under
// that title, in place of the `summary`, where the summary is too short to
// say what the page offers. Keep it between about 120 and 155 characters and
// to claims the page already makes.
export const serviceGroups = [
  { id: "sewer", photo: { photo: "manhole-shaft-deep", pos: "50% 46%" }, icon: "waves", title: "Sewer Networks", heading: "Sewer flow, infiltration and model calibration.", lede: "Measure what flows through the network, find where the water gets in, and prove the fixes worked.", proof: "Intrinsically safe instruments certified for Zone 0, from the company awarded the largest sewer monitoring project in Australia in recent years." },
  { id: "water", photo: { photo: "stormwater-culvert", pos: "40% 50%" }, icon: "droplets", title: "Water & Environment", heading: "Water quality, sampling and rainfall.", lede: "For utilities, industry and environmental projects, from a single sampler on hire to a whole trade waste program.", proof: "The widest range of automatic samplers in Australia, from ORI and MicroLevel." },
  { id: "data", photo: { photo: "site-cabinet-gazebo", pos: "50% 45%" }, icon: "chart-spline", title: "Real-Time Data & Analysis", heading: "Real-time data, integration and reporting.", lede: "Data that arrives as it happens, reaches the systems you already run, and ends in a report you can act on." },
  { id: "field", photo: { photo: "crew-solar-pole", pos: "62% 60%" }, icon: "hard-hat", title: "Field Services & Support", heading: "Calibration, hire, facilities and training.", lede: "Calibration, hire, facility management and training, from four offices across Australia and crews who travel." },
];

// "At a glance" in each service and solution page hero: [icon, fact, line].
// Every fact repeats something the page itself says, so nothing new is claimed.
export const glance = {
  "sewer-flow-monitoring": [
    ["gauge", "Detectronic MSFM meters", "Area velocity, intrinsically safe, ATEX and IECEx"],
    ["calendar-range", "Temporary or permanent", "From short I&I studies to long-term master planning"],
    ["cloud-rain", "Rain gauges alongside", "RIMCO 7499 gauges show how rain affects the network"],
    ["database", "Full access to your data", "On our platform, or by API into your own systems"],
  ],
  "inflow-infiltration-studies": [
    ["calendar-range", "6 to 12 weeks", "A typical short-term study, through wet weather"],
    ["timer", "Every 1 to 5 minutes", "Logging that captures storms and the daily pattern"],
    ["shield-check", "ATEX and IECEx", "Intrinsically safe equipment for live networks"],
    ["cloud-rain", "Rain gauges in the catchment", "Each response tied to the rain that caused it"],
  ],
  "data-as-a-service": [
    ["activity", "99.95% data availability", "A managed fleet with continuous oversight"],
    ["wallet", "No capital outlay", "EDS selects the sites, installs and maintains the equipment"],
    ["gauge", "Detectronic MSFM AV meters", "Intrinsically safe, with integrated 4G"],
    ["bell-ring", "Real-time alerts", "Know about a change when it happens"],
  ],
  "sewer-model-calibration": [
    ["timer", "Every 1 to 5 minutes", "Flow and rainfall logged at high resolution"],
    ["cloud-lightning", "At least three storms", "Before a calibration can be called verified"],
    ["target", "Published acceptance bands", "Peak flow, event volume and peak timing scored"],
    ["file-output", "Ready for EPA SWMM", "RTK parameters, with SWMM 5, GeoJSON, Excel and CSV exports"],
  ],
  "thermal-infiltration-surveys": [
    ["thermometer", "Temperature finds it", "The sensors nearest the entry point shift first"],
    ["waves", "Flow measures it", "An open channel meter records the extra water"],
    ["hard-hat", "No excavation", "Strings go in through existing manholes"],
    ["crosshair", "Targeted repairs", "Knowing where water enters cuts the cost of works"],
  ],
  "blockage-overflow-alarms": [
    ["radar", "Radar level to ± 5 mm", "LIDoTT Alarm measures up to 8.4 m"],
    ["landmark", "Sydney Water panel provider", "For sewer flow and level instrumentation"],
    ["bell-ring", "SMS, email and website", "Three alarm states, and a daily heartbeat"],
    ["shield-check", "Zone 0", "ATEX and IECEx, the most hazardous classification"],
  ],
  "rehabilitation-verification": [
    ["history", "Before and after", "Baseline monitoring before the works begin"],
    ["cloud-rain", "Rainfall alongside flow", "Wet weather response compared before and after"],
    ["gauge", "Whether capacity was restored", "Flow profiles show the return to baseline"],
    ["file-text", "A documented outcome", "A report for asset and planning teams"],
  ],
  "water-quality-monitoring": [
    ["flask-conical", "pH, EC and turbidity", "Sensors made by EDS"],
    ["layers", "Up to seven parameters", "At once, with the iLab 901 multi-parameter sensor"],
    ["test-tube", "Nitrate and nitrite", "Aquamonitrix, from one sample, with no pre-treatment"],
    ["calendar-clock", "600 samples between services", "Over three months at six samples a day"],
  ],
  "sampling-programs": [
    ["shield-check", "Intrinsically safe", "The only true intrinsically safe sampler in Australia"],
    ["layout-grid", "The widest range", "Of sampler configurations in Australia"],
    ["truck", "A rental fleet", "For short or long projects"],
    ["snowflake", "Refrigerated composite", "MicroLevel portable, fixed and refrigerated units"],
  ],
  "trade-waste": [
    ["waves", "Flow", "Area velocity meters in channels, ultrasonic in full pipes"],
    ["test-tubes", "Sampling", "Flow-proportional where it is required"],
    ["flask-conical", "Quality", "pH, EC, turbidity, nitrate and nitrite"],
    ["file-check", "Compliance reporting", "Real-time readings and reports for your records"],
  ],
  "closed-channel-flow": [
    ["magnet", "Magnetic", "No moving parts, for conductive liquids"],
    ["audio-waveform", "Ultrasonic", "Transit time for clean liquids, Doppler for solids"],
    ["gauge", "Pressure and contacting", "Differential pressure, capacitance, TDR and paddle wheel"],
    ["wrench", "Supply to calibration", "Selection, installation, audits and hire"],
  ],
  "rainfall-monitoring": [
    ["cloud-rain", "RIMCO 7499 gauges", "Tipping buckets sited in the catchment"],
    ["timer", "Every 1 to 5 minutes", "So storm peaks are captured"],
    ["split", "Inflow from infiltration", "Rapid response separated from slow groundwater"],
    ["history", "Bureau of Meteorology loggers", "Developed by EDS in the 1990s, still in use"],
  ],
  "real-time-monitoring": [
    ["radio-tower", "4G from the field", "The EDS Hawk needs no cabinet or mains power"],
    ["refresh-cw", "Every 60 seconds", "Every site on one FlowSense map, worst first"],
    ["bell-ring", "Email and SMS alarms", "Including a logger that has gone quiet"],
    ["plug", "Your SCADA", "ClearSCADA, Schneider CITECT, ELPRO and more"],
  ],
  "pump-station-monitoring": [
    ["cpu", "Pump Station Manager", "The EDS flagship since 1991"],
    ["radar", "Wet well level", "Radar and pressure sensing with the LIDoTT R"],
    ["plug", "SCADA integration", "ClearSCADA, Schneider CITECT, ELPRO and more"],
    ["gauge", "Capacity against nameplate", "Pump wear shown before it becomes a failure"],
  ],
  "scada-telemetry-integration": [
    ["plug", "Direct to SCADA", "ClearSCADA, Schneider CITECT, ELPRO and more"],
    ["radio-tower", "4G telemetry", "Built into flow meters and loggers"],
    ["code", "API, MQTT and webhooks", "Data pulled or pushed on your schedule"],
    ["folder-down", "Hosted SFTP", "Nothing exposed at your end"],
  ],
  "data-analysis-reporting": [
    ["shield-check", "ISO-compliant validation", "Readings checked continuously"],
    ["chart-pie", "20% of the network", "Typically carries 80% of the I&I"],
    ["split", "A split that adds up", "Sanitary flow, infiltration and inflow sum to the metered total"],
    ["badge-dollar-sign", "Priced at your rates", "Options ranked by NPV and cost per kilolitre"],
  ],
  "network-assessment": [
    ["map", "Where the inflow is worst", "Severity mapped across catchments"],
    ["activity", "Asset condition", "Read from the depth-to-velocity relationship"],
    ["ruler", "WSA 02 checks", "Pipe capacity and self-cleansing velocity"],
    ["list-ordered", "Prioritised improvements", "With their costs"],
  ],
  "auditing-calibration": [
    ["waves", "Open and closed channel", "Flow meters, level sensors and loggers"],
    ["flask-conical", "Analytical", "pH, EC, turbidity and nutrient analysers"],
    ["map-pin", "On site", "Audited and calibrated where it's installed"],
    ["file-check", "A record of findings", "Adjustments and recommendations documented"],
  ],
  "equipment-rental": [
    ["gauge", "Flow meters and loggers", "Including the 4G EDS Hawk"],
    ["test-tubes", "Samplers", "Automatic water and wastewater samplers"],
    ["flask-conical", "Analytical equipment", "For water quality programs"],
    ["hard-hat", "Installed by you or by us", "Trained EDS crews can install and commission"],
  ],
  "facility-management": [
    ["shield", "Defence since 2003", "Servicing and monitoring, under a contract still in place"],
    ["route", "Transurban since 2015", "Key tunnel infrastructure, now under a contract awarded in 2026"],
    ["clock", "24/7 support", "Continuous oversight and rapid response"],
    ["building-2", "Your BMS", "New technology integrated into existing infrastructure"],
  ],
  "training-support": [
    ["graduation-cap", "Monitoring and modelling", "Training for your staff"],
    ["download", "Software and drivers", "FSDATA Desktop, and EDS, Hach and Dynaflox software on request"],
    ["settings", "EMS-Flow", "A five-step wizard for commissioning flow sensors"],
    ["life-buoy", "Ongoing support", "For the instruments and software we supply"],
  ],
  "structure-performance": [
    ["gauge", "One score, 0 to 1000", "The EDS Asset Score, recorded around the clock"],
    ["bell-ring", "Alarms on change", "Such as 5% in 60 minutes on any parameter"],
    ["scan", "Sensors to suit", "Light, moisture, seismic and temperature"],
    ["users", "The right people told", "On-site managers and key stakeholders"],
  ],
  "asset-network-assessment": [
    ["traffic-cone", "Blockages and sediment", "Found and cleared before the next storm"],
    ["activity", "Structural defects", "Sags, displaced joints and infiltration points"],
    ["git-merge", "Cross connections", "Overnight flow in dry weather"],
    ["map", "Where to spend", "Inflow severity mapped across catchments"],
  ],
  "network-thermal-monitoring": [
    ["cable", "Up to 750 m", "Beadedstream cable with up to 125 sensors"],
    ["thermometer", "± 0.1 °C", "Between −10 and 30 °C"],
    ["satellite", "Pole-to-pole coverage", "D605 loggers report by Iridium satellite"],
    ["plug", "Modbus or JSON", "The MLink connects cables to loggers and SCADA"],
  ],
  "wastewater-monitoring": [
    ["map-pin", "Four offices", "Crews installing and maintaining Australia-wide"],
    ["activity", "Flow, level, quality, rainfall", "Every reading in FlowSense"],
    ["calendar-range", "Programs of every length", "Short-term studies to permanent stations"],
    ["wallet", "No capital outlay", "With monitoring as Data as a Service"],
  ],
  "automatic-sampling": [
    ["shield-check", "Intrinsically safe", "The only true intrinsically safe sampler in Australia"],
    ["layout-grid", "The widest range", "Of sampler configurations in Australia"],
    ["truck", "Buy or hire", "A rental fleet for short or long projects"],
  ],
  "environmental-monitoring": [
    ["flask-conical", "Water quality", "Sondes, sensors, and Aquamonitrix for nutrients"],
    ["cloud-rain", "Rainfall", "Logged at short intervals"],
    ["thermometer", "Temperature", "Proven in the extremes of Alaska"],
    ["test-tubes", "Sampling", "River, bore, stormwater and catchment programs"],
  ],
};

export const services = [
  {
    slug: "sewer-flow-monitoring",
    title: "Sewer Flow Monitoring",
    pageTitle: "Sewer Flow Monitoring, Australia-Wide | EDS",
    icon: "waves",
    group: "sewer",
    process: true,
    featured: true,
    // lists the open channel flow calculator in its related links
    calculator: true,
    summary: "Temporary and permanent flow monitoring for councils and water authorities, installed by trained crews Australia-wide.",
    description: "Temporary and permanent sewer flow monitoring for councils and water authorities, with Detectronic MSFM meters installed by our crews Australia-wide.",
    tags: ["Detectronic MSFM meters", "ATEX and IECEx"],
    intro: [
      "Good decisions about a sewer network start with good data from inside it. EDS has been putting flow meters into Australian sewers for more than three decades.",
      "We bring the instruments, the crews and the data platform, and we stay until the data has answered your question. Our own crews install and look after every site. And you get all the data, not just a report at the end.",
    ],
    blocks: [
      {
        heading: "Why choose EDS",
        lede: "Australia's largest supplier of water and wastewater monitoring equipment, with our own crews and our own data platform.",
        items: [
          ["Instruments built for the sewer", "Our fleet runs on Detectronic MSFM S2.5T area velocity flow meters, intrinsically safe and certified under ATEX and IECEx. They measure velocity from 0.03 to 4 m/s and depth to 3.5 m."],
          ["Crews who do this every day", "Our own crews are trained in installation, maintenance and calibration, and work from four offices across Australia."],
          ["Programs of any length", "From a short inflow and infiltration study to years of monitoring that feeds your sewer master plan."],
          ["Sensors for every chamber", "Including the LIDoTT level sensor, accurate to ± 2 mm. It switches to pressure, up to 10 m, when the chamber surcharges."],
          ["With you past the install", "We stay with you through data collection and interpretation, not just the day the meter goes in."],
        ],
      },
      {
        heading: "What is included",
        shot: { name: "flow-analytics", alt: "The FlowSense Flow Analytics page: a card for every site with its 24-hour trend, latest readings and status.", caption: "Every site's last 24 hours on one page in FlowSense, from the platform's demonstration account." },
        items: [
          ["Temporary and permanent flow monitoring", "For I&I studies, model calibration and compliance reporting."],
          ["Analysis and reporting", "Reports that are easy to read and act on, for planning and regulatory compliance."],
          ["Sites chosen properly", "Hydraulic site selection and careful installation, because accurate data starts with the right spot in the pipe."],
          ["Rainfall alongside", "RIMCO 7499 tipping bucket rain gauges in the catchment show how each storm moves through the network."],
          ["Data where you want it", "Readings arrive in EDS FlowSense as they are taken, or by API into the systems you already run."],
        ],
      },
      {
        heading: "Applications",
        list: [
          "Calibrating your sewer model for long-term planning",
          "Finding the sources of inflow and infiltration, and cutting treatment costs",
          "Assessing capacity before you expand",
          "Meeting environmental regulations",
          "Catching blockages and failures early",
        ],
      },
      {
        heading: "Common Questions",
        faq: [
          ["How long does a flow monitoring program run?", "It depends on what the data has to answer. Short I&I studies typically run 6 to 12 weeks, long enough to capture wet weather. Long-term monitoring runs across seasons. It shows how infiltration changes with groundwater through the year, and what past works achieved."],
          ["How often are readings logged?", "Typically every 1 to 5 minutes. That captures storm peaks, and the daily dry weather pattern that analysis and modelling rely on."],
          ["Is the equipment safe to install in a live sewer?", "Yes. The Detectronic MSFM meters in our fleet are intrinsically safe and certified under ATEX and IECEx, and trained EDS crews do every installation."],
          ["Do we get the raw data, or only a report?", "Both. You get the reports and full access to the data, in EDS FlowSense or by API."],
          ["Is rainfall measured as well?", "Yes. We install RIMCO 7499 tipping bucket rain gauges in the catchment, so each wet weather response can be read against the rain that caused it."],
          ["Do we have to buy the equipment?", "No. You can buy the instruments, hire them, or take Data as a Service with no capital outlay. Under DaaS, we choose the sites, install and maintain the equipment, and deliver validated data."],
        ],
      },
    ],
    figure: { photo: "sewer-av-meter", alt: "An area velocity flow meter on a mounting band at the invert of a sewer, seen from the manhole above, with wastewater flowing over it", caption: "An area velocity flow meter at the bottom of a sewer, measuring depth and velocity.", pos: "50% 45%" },
    widget: "lab",
    related: ["inflow-infiltration-studies", "data-as-a-service", "sewer-model-calibration"],
    solutions: ["wastewater-monitoring"],
    products: ["detectronic", "hach-flow", "eds"],
    papers: ["unforeseen-benefits"],
  },
  {
    slug: "inflow-infiltration-studies",
    title: "Inflow & Infiltration Studies",
    pageTitle: "Inflow & Infiltration (I&I) Studies | EDS",
    icon: "cloud-rain",
    group: "sewer",
    process: true,
    featured: true,
    summary: "Find where stormwater and groundwater enter the sewer, and how much, so investment goes where it counts.",
    description: "Find where stormwater and groundwater get into the sewer, and how much. EDS I&I studies run through wet weather, with rain gauges in the catchment.",
    intro: [
      "Stormwater and groundwater in the sewer is one of the most expensive problems a council or utility can have, and one of the hardest to see. Finding it is what we do best.",
      "Industry data suggests inflow and infiltration (I&I) can make up half the flow in an older network during a storm. Left alone, it hides the system's true capacity and muddies the hydraulic model. Pipes and plants end up too big or too small.",
      "We measure where the water gets in and how much, so your money goes to the repairs that make the biggest difference.",
    ],
    blocks: [
      {
        heading: "Why I&I matters",
        nav: "Why it matters",
        items: [
          ["Operational", "Overloaded networks in wet weather, bypass pumping, emergency response, and the cost of pumping and treating water that should never have reached the sewer."],
          ["Environmental", "A greater risk of overflows in big storms, assets that wear out faster, and more energy and emissions spent on water that shouldn't be there."],
          ["Financial", "Avoidable treatment costs, and money spent on bigger pipes and plants when cutting I&I could delay the upgrade."],
          ["Planning", "Flow records that hide the true daily pattern, making models and forecasts harder to trust."],
        ],
      },
      {
        heading: "Our I&I Services",
        nav: "Our Services",
        items: [
          ["Find the sources", "Flow meters and rain gauges across the catchment show which subcatchments let the water in, and how much."],
          ["Watch it happen", "Intrinsically safe meters report over 4G, so you see each storm's response as it happens."],
          ["Plan the fix", "A repair plan built on your own data, with subcatchments ranked by how much water they let in."],
          ["Ongoing support", "We keep the monitoring and the fixes working long after the study ends."],
        ],
      },
      {
        heading: "What you gain",
        nav: "",
        items: [
          ["Fewer overflows", "Less stormwater in the sewer means fewer untreated discharges into local waterways."],
          ["Lower treatment costs", "Every litre of rain you keep out of the sewer is a litre you don't have to pump and treat."],
          ["Assets that last longer", "A network that isn't overloaded in every storm lasts longer and fails less often."],
          ["Compliance you can show", "Data that shows you're meeting environmental regulations and standards."],
        ],
      },
      {
        heading: "Short-Term and Long-Term Monitoring",
        nav: "Short or Long Term",
        lede: "Most I&I programs use one or both. The right choice depends on the decision the data has to support.",
        table: {
          neutral: true,
          left: "Short term",
          right: "Long term",
          rows: [
            ["Typical duration", "6 to 12 weeks, through wet weather", "Continuous, across seasons and years"],
            ["What it answers", "Where I&I enters, and how much, in each subcatchment", "The baseline infiltration load, and how it varies through the year"],
            ["Best used for", "Ranking subcatchments for CCTV, manhole surveys and repairs, and storm data for model calibration", "Seasonal groundwater infiltration and persistent defects that short studies can miss"],
            ["Capital decisions", "Fast evidence for rehabilitation and planning decisions", "Whether a capacity upgrade or targeted rehabilitation is better value"],
            ["After the works", "A baseline to measure against", "Proof of whether past works succeeded"],
          ],
        },
      },
      {
        heading: "How we monitor",
        nav: "How we monitor",
        list: [
          "High-resolution logging, typically every 1 to 5 minutes, to capture storms and the daily pattern",
          "Inspections of hydraulics, access and the risk of rag or debris before a site is chosen",
          "Intrinsically safe equipment for live networks, certified under ATEX and IECEx",
          "Rain gauges in the catchment, so each wet weather response is tied to the rain that caused it",
          "QA/QC throughout: data validation, calibration checks and remote telemetry",
        ],
      },
      {
        heading: "Where to repair first",
        shot: { name: "heat-map", alt: "The FlowSense I/I heat map: severity painted along the sewer network over aerial imagery, with the inspection priority list of the pipes most likely to be sources.", caption: "The I/I heat map in FlowSense, from the platform's demonstration account: severity along the pipes, and a ranked list of those worth sending a camera down." },
        nav: "Data to Action",
        lede: "In our experience, and across the water industry, about 20% of a sewer network typically carries 80% of its I&I. Finding that 20% is what makes a program pay back.",
        items: [
          ["Targeted repairs", "The data finds the worst sections for relining, grouting and manhole sealing, so you don't have to rehabilitate everything."],
          ["Capital works planning", "I&I analysis built into long-term asset plans, reducing the need for costly upgrades."],
          ["Performance measurement", "Monitoring after the works shows whether each repair delivered."],
        ],
      },
      {
        heading: "Common Questions",
        faq: [
          ["What is the difference between inflow and infiltration?", "Inflow is stormwater that enters directly, through cross connections, unapproved private connections and faulty manholes. It arrives quickly during a storm. Infiltration is groundwater that seeps in through cracks, joints and faulty connections. It builds slowly and lingers."],
          ["How are the two told apart?", "By reading flow against rainfall. Gauges in the catchment and historical climate data separate the fast response of inflow from the slow, groundwater-driven response of infiltration."],
          ["How many flow meters does a study need?", "It depends on the size of the network and the question being asked. We choose sites by their hydraulics, after inspecting them. One regional council's study, ahead of a treatment plant upgrade, used 20 short-term flow meters."],
          ["What do we receive at the end?", "Validated data, and a report that ranks subcatchments by how much they contribute, with a prioritised repair plan. Monitoring after the works shows whether they cut I&I."],
        ],
      },
    ],
    figures: [
      { photo: "infiltration-joints", alt: "Groundwater streaming into a manhole through the joints in its concrete wall, over an instrument mounted below", caption: "Infiltration: groundwater seeping in through failing joints, long after the rain has stopped." },
      { photo: "inflow-manhole-rain", alt: "Water cascading down the step irons of a manhole during heavy rain", caption: "Inflow: stormwater pouring into a manhole while a storm is under way." },
    ],
    widget: "lab",
    related: ["sewer-flow-monitoring", "thermal-infiltration-surveys", "sewer-model-calibration"],
    solutions: ["network-thermal-monitoring", "wastewater-monitoring"],
    products: ["detectronic", "beadedstream"],
    papers: ["measuring-the-invisible", "thermistor-strings"],
  },
  {
    slug: "data-as-a-service",
    title: "Sewer Flow Data as a Service",
    pageTitle: "Sewer Flow Data as a Service (DaaS) | EDS",
    short: "Data as a Service (DaaS)",
    icon: "database-zap",
    group: "sewer",
    featured: true,
    summary: "Sewer flow monitoring with no capital outlay. EDS supplies, installs and looks after the equipment, and you get validated data.",
    tags: ["No capital outlay", "Validated data"],
    intro: [
      "With Data as a Service you don't buy flow meters. You buy the answers. We choose the sites, install and maintain the equipment, and validate the data continuously. You pay for data you can rely on, with no capital outlay and nothing to own.",
      "We've run sewer flow monitoring across Australia for more than three decades. With DaaS, we answer for the data, not just the equipment.",
    ],
    blocks: [
      {
        heading: "DaaS Against Traditional Monitoring",
        lede: "What changes when EDS answers for the data, not just the equipment.",
        table: {
          left: "Traditional monitoring",
          right: "EDS DaaS",
          rows: [
            ["Data quality", "Variable, often inconsistent", "Reliable and validated"],
            ["Calibration", "Periodic", "Continuous"],
            ["What you receive", "Raw data only", "Real-time insights"],
            ["Installation", "Depends on the installer", "Hydraulic site selection and expert install"],
            ["QA/QC", "Limited validation", "Continuous QA/QC"],
            ["Depth and velocity", "Often misaligned", "Relationship verified"],
            ["Capital outlay", "Equipment purchase", "None"],
          ],
        },
      },
      {
        heading: "The Meter We Use",
        lede: "EDS runs the Detectronic MSFM in its own monitoring fleet, so the advice you get comes from people who install it.",
        items: [
          ["Detectronic MSFM area velocity flow meter", "The MSFM S2.5T measures velocity from 0.03 to 4 m/s and depth to 3.5 m. It logs every 1 to 60 minutes, and lasts more than 15 weeks on one battery at 2-minute logging."],
          ["Certified for Zone 0", "Intrinsically safe under ATEX and IECEx, the most hazardous classification, for live sewers."],
          ["4G straight into FlowSense", "Readings arrive as they're taken, with email and SMS alarms when something changes, or by API into your own systems."],
        ],
      },
      {
        heading: "How it runs, end to end",
        shot: { name: "fleet-health", alt: "FlowSense Fleet Health: every logger on the account with its battery, delivery record and a replace-by date.", caption: "Fleet Health in FlowSense, from the platform's demonstration account: every logger's battery and delivery record, watched for you." },
        lede: "A managed fleet with continuous oversight, delivered with 99.95% data availability.",
        steps: true,
        list: [
          "Hydraulic site selection",
          "Expert installation",
          "Continuous QA/QC and validation",
          "Real-time monitoring and anomaly detection",
          "Verification of the depth-to-velocity relationship",
          "Ongoing maintenance and performance checks",
          "Delivery of insight you can act on",
        ],
      },
      {
        heading: "Common Questions",
        faq: [
          ["Is there any capital outlay?", "No. We supply, install and maintain the equipment, so there's nothing to buy. You pay for validated data and the insight that comes with it."],
          ["What data availability can we expect?", "99.95%, from a managed fleet with continuous oversight, continuous calibration and real-time alerts."],
          ["How do we see the data?", "In EDS FlowSense, with alarms by email and SMS when something changes, or by API into your own systems."],
          ["How is DaaS different from buying a monitoring program?", "Everything that makes the data trustworthy is included: site selection, continuous QA/QC, depth and velocity checks, and ongoing maintenance."],
        ],
      },
    ],
    figure: { photo: "sewer-sensors-chamber", alt: "A sewer chamber with a level float and an area velocity sensor on a stainless steel bracket, both installed in the flow", caption: "Level and velocity sensors in a chamber on an EDS-monitored site. Under DaaS, we choose the site, then install and maintain the equipment." },
    related: ["sewer-flow-monitoring", "real-time-monitoring", "inflow-infiltration-studies"],
    solutions: ["wastewater-monitoring"],
    products: ["detectronic"],
  },
  {
    slug: "sewer-model-calibration",
    title: "Sewer Model Calibration",
    pageTitle: "Hydraulic & Sewer Model Calibration | EDS",
    short: "Model Calibration",
    icon: "drafting-compass",
    group: "sewer",
    process: true,
    featured: true,
    summary: "Flow and rainfall monitoring designed to calibrate your hydraulic model, scored storm by storm.",
    description: "Flow and rainfall monitoring designed to calibrate your hydraulic model: logged every 1 to 5 minutes, scored storm by storm and ready for EPA SWMM.",
    intro: [
      "A hydraulic model is only as good as the field data behind it. We design and run the monitoring that calibrates new models and brings existing ones back into line, from the first site visit to the final dataset.",
      "To simulate a network properly, in dry weather and in storms, a model needs high-resolution flow and rainfall data from the pipes themselves.",
      "Today's modelling platforms can take flow and rainfall data in near real time. The limit is no longer the software. It's the accuracy of what goes in.",
      "Whether you're building your first model or recalibrating an old one, we can help. We've worked with major councils and utilities across Australia, and we know what engineers need from data they have to stand behind.",
      "Measured data can change the plan as well as the model. When a regional water authority recalibrated its model with temporary flow monitoring, infiltration proved well below what had been modelled. Rehabilitation funds were moved, and the high-risk catchments came first.",
    ],
    blocks: [
      {
        heading: "What a calibration program needs",
        items: [
          ["High-resolution flow and rainfall", "Flow logged typically every 1 to 5 minutes, with rain gauges in the catchment, to capture storm peaks and the daily pattern."],
          ["Dry and wet weather", "A model has to match the network in dry weather and in storms, so monitoring runs long enough to record both."],
          ["Sites chosen by their hydraulics", "We inspect hydraulics, access and the risk of rag or debris before a meter goes in."],
          ["Validated data", "Continuous QA/QC, calibration checks and depth and velocity checks, so the model is never tuned to a faulty reading."],
        ],
      },
      {
        heading: "Calibration Scored Storm by Storm",
        shot: { name: "rtk-calibration", alt: "A rainfall response (RTK) calibration scored in FlowSense: the fit score beside the best score available on this record, and each storm scored separately.", caption: "A calibration scored storm by storm in FlowSense, from the platform's demonstration account." },
        lede: "A single score across a whole record can look fine while the model misses every storm peak. EDS FlowSense scores each storm on its own, to the CIWEM UDG Code of Practice (2017).",
        items: [
          ["Published acceptance bands", "Peak flow within −15% to +25%, event volume within −10% to +20%, and peak timing within one hour. An event passes on peak and volume together."],
          ["At least three storms", "A calibration needs three usable storms before it can be called verified. With fewer, it's reported as insufficient, not quietly passed."],
          ["Validated on independent storms", "RTK hydrographs fitted to each catchment are checked against storms not used to fit them, with a scorecard for each."],
          ["Ready for your modelling platform", "RTK parameters compatible with EPA SWMM, and exports in EPA SWMM 5, GeoJSON, Excel and CSV."],
        ],
      },
      {
        heading: "Common Questions",
        faq: [
          ["How long should calibration monitoring run?", "Long enough to record dry weather flow and several big storms. A calibration needs at least three usable storms, so it depends on the season and the rain. Short programs commonly run 6 to 12 weeks."],
          ["Can you work with our existing model?", "Yes. We deliver flow and rainfall data in formats modelling platforms can import, or by API."],
          ["Who carries out the calibration?", "We design and run the monitoring, and can work through the calibration with your modelling team or consultant. FlowSense scorecards keep everyone on the same results."],
        ],
      },
    ],
    figure: { photo: "sewer-manhole-bracket", alt: "Looking down a manhole to a sensor bracket fixed across the invert of the pipe, with the sensor cable running up the shaft", caption: "A monitoring site: the sensor bracket across the bottom of the pipe, cabled to a logger at the top of the shaft. We choose sites by their hydraulics, so the model gets readings it can trust." },
    related: ["sewer-flow-monitoring", "inflow-infiltration-studies", "network-assessment"],
    products: ["detectronic", "hach-flow"],
  },
  {
    slug: "thermal-infiltration-surveys",
    diagram: "thermal",
    title: "Thermal Infiltration Surveys",
    icon: "thermometer",
    group: "sewer",
    process: true,
    summary: "Thermistor strings and open channel flow meters, used together to pinpoint where groundwater gets into a sewer.",
    intro: [
      "Flow monitoring shows how much infiltration a catchment has. Temperature shows where it gets in. Groundwater and surface water are usually a different temperature from wastewater. A string of sensors along the pipe picks up the change where they enter.",
      "We pair Beadedstream thermistor strings with sewer flow meters. When a crack opens, the nearest sensors shift and the flow meter records the extra water. So you get the location and the amount.",
      "It's not just for sewers. We also run short and long temperature studies in water networks and most other piped networks, pressurised or not.",
    ],
    blocks: [
      {
        heading: "Why combine temperature and flow",
        items: [
          ["Accuracy and sensitivity", "Temperature finds infiltration and flow measures it, so even small entry points show up early."],
          ["Continuous monitoring", "Both record in near real time, so new entry points are picked up as they appear."],
          ["No digging, no shutdown", "Strings go in through existing manholes and inspection points."],
          ["Built for sewers", "Robust, waterproof sensors that stand up to corrosion, chemicals and physical damage."],
          ["Targeted repairs", "Knowing where water enters narrows the scope and cost of repairs."],
        ],
      },
      {
        heading: "Typical Uses",
        list: [
          "Locating the infiltration an I&I study has measured",
          "Prioritising CCTV inspections and repairs",
          "Intermittent infiltration that conventional methods miss",
          "Temperature studies in water and other pressurised networks",
        ],
      },
    ],
    related: ["inflow-infiltration-studies", "sewer-flow-monitoring", "rehabilitation-verification"],
    solutions: ["network-thermal-monitoring", "asset-network-assessment"],
    products: ["beadedstream", "detectronic"],
    papers: ["thermistor-strings"],
  },
  {
    slug: "blockage-overflow-alarms",
    title: "Blockage & Overflow Alarms",
    pageTitle: "Sewer Blockage & Overflow Alarms | EDS",
    icon: "siren",
    group: "sewer",
    summary: "Level alarms that warn as a sewer surcharges, and Blockage Watch, which finds a blockage weeks before it overflows.",
    intro: [
      "Blockages and surcharges give warning if something is watching. Our level monitoring alerts crews as wastewater rises, so they can act on a blockage or sewer collapse before it becomes a spill.",
      "Detectronic's LIDoTT Alarm puts a radar level sensor, battery, modem and antenna into one Zone 0 certified device, for main, domestic and lateral sewers. We supply and install it across Australia and run it in our own fleet. We're also a Sydney Water panel provider for sewer flow and level instruments.",
      "Where flow meters are in, the data watches too. A steady rise in depth with no rain to explain it points to a blockage or sediment building up, often long before crews would report it.",
    ],
    blocks: [
      {
        heading: "How it works",
        items: [
          ["Three alarm states", "Such as normal, high and high-high, set on site, with a message when levels return to normal."],
          ["Alarms that reach people", "By SMS, email and website, with GIS options and optional weather-managed filtering."],
          ["Daily heartbeat", "A daily message confirms each sensor is working."],
        ],
      },
      {
        heading: "Level Alarms for Every Chamber",
        nav: "Level Alarms",
        lede: "Three Detectronic radar instruments, all ATEX and IECEx certified for Zone 0, the most hazardous classification.",
        products: [
          { name: "LIDoTT Alarm", maker: "Detectronic", href: "products/lidott-alarm.html", image: img("lidott-alarm-cut.png"), fit: 92,
            text: "Radar measuring up to 8.4 m to ± 5 mm, with three alarm states and up to seven years on battery, in a submersible, self-cleaning enclosure." },
          { name: "Alarm2", maker: "Detectronic", href: "products/alarm2.html", image: img("detectronic-alarm2.png"), fit: 92,
            text: "Radar level from 0 to 20 m with no deadband, accurate to ± 5 mm at 20 m. High and low, rate of change and profile alarms." },
          { name: "LIDoTT R", maker: "Detectronic", href: "products/detectronic.html#lidott-r", image: img("lidott-sensor-r-cut.png"), fit: 96,
            text: "Radar and pressure level together, up to 17 m in total with zero deadband, for continuous monitoring through surcharge." },
        ],
      },
      {
        heading: "Blockage Watch in FlowSense",
        shot: { name: "blockage-watch", alt: "FlowSense Blockage Watch: a site coming off the list, with its score, the numbers behind it and its case, and the clear sites folded below.", caption: "Blockage Watch in FlowSense, from the platform's demonstration account: each site with its score, the numbers behind it and its case." },
        nav: "Blockage Watch",
        lede: "Where flow meters are in, FlowSense reads the dry weather record and finds a blockage weeks before it overflows. It's included on every site. It tells you a line is blocking, not exactly where, so you still want a level alarm in the chamber.",
        items: [
          ["Eight blockage signatures", "Six use level alone. The strongest also uses velocity."],
          ["Scored, not just flagged", "Each case is scored: watch from 35, warning from 55 and critical from 75. A case closes itself once the signature goes."],
          ["A likely cause and an action", "Silt or grease, a sudden obstruction, a downstream restriction or more load. Then a suggested response: desilt, CCTV, inspect below the meter, or no action."],
          ["Tested against your history", "A backtest against your own overflow register shows how much warning it would have given."],
        ],
      },
      {
        heading: "What it helps you catch",
        nav: "What it catches",
        list: [
          "Blockages in main, domestic and lateral sewers",
          "Surcharges caused by sewer collapses",
          "Sediment build-up, cleared before the next storm",
          "Partial obstructions, sags and displaced joints",
          "Rising risk of a wet weather overflow",
        ],
      },
    ],
    figure: { photo: "sewer-overflow-street", alt: "Wastewater surging up around a manhole cover and across a flooded street", caption: "A surcharging sewer. A level alarm in the chamber warns of the rising depth before a blockage becomes a spill like this one." },
    widget: "lidott",
    related: ["sewer-flow-monitoring", "real-time-monitoring", "pump-station-monitoring"],
    solutions: ["wastewater-monitoring", "asset-network-assessment"],
    products: ["detectronic"],
    papers: ["unforeseen-benefits"],
  },
  {
    slug: "rehabilitation-verification",
    diagram: "beforeafter",
    title: "Rehabilitation & Works Verification",
    pageTitle: "Sewer Rehabilitation & Works Verification | EDS",
    short: "Works Verification",
    icon: "badge-check",
    group: "sewer",
    summary: "Before-and-after flow monitoring that shows whether relining, cleaning and repair works delivered what was paid for.",
    description: "Before-and-after flow monitoring, with rainfall alongside, that shows whether relining, cleaning and repair works delivered what was paid for.",
    intro: [
      "Rehabilitation is a big investment, and flow data is the most direct way to show it worked. We monitor before and after relining, cleaning and repairs, so the change is measured, not assumed.",
      "Utilities increasingly use these comparisons to check contractor performance, which means fewer disputes and clearer accountability.",
    ],
    figures: [
      { photo: "pipe-sensor-cable", alt: "Looking into a large sewer pipe from a manhole, with a yellow sensor cable fixed along the pipe wall and flow running out across the floor", caption: "A flow sensor's cable run into a large sewer pipe on an EDS install.", pos: "50% 50%" },
      { photo: "velocity-check-manhole", alt: "A technician kneeling at an open manhole beside a tripod winch, reading a handheld flow meter whose sensor is lowered into the sewer", caption: "A spot check of velocity at a manhole with an FH950 handheld meter. Photo: Hach.", pos: "50% 60%" },
    ],
    blocks: [
      {
        heading: "A Before-and-After Approach",
        list: [
          "Baseline monitoring before works begin",
          "Rainfall recorded alongside flow, to compare wet weather response before and after",
          "Monitoring through and after the works",
          "Depth, flow and wet weather response compared against the baseline",
          "A report that documents the outcome for asset and planning teams",
        ],
      },
      {
        heading: "What it tells you",
        items: [
          ["Whether capacity was restored", "Flow profiles show the network returning to baseline."],
          ["Whether infiltration fell", "Less variation in depth and flow during rain confirms infiltration fell."],
          ["Whether the model was right", "Measured results confirm, or correct, the improvements the model predicted."],
          ["Where to spend next", "Long-term monitoring proves past works and guides the next round of spending."],
        ],
      },
    ],
    related: ["inflow-infiltration-studies", "data-analysis-reporting", "sewer-flow-monitoring"],
    solutions: ["asset-network-assessment"],
    products: ["detectronic"],
    papers: ["unforeseen-benefits", "measuring-the-invisible"],
  },
  {
    slug: "water-quality-monitoring",
    title: "Water Quality Monitoring",
    icon: "droplet",
    group: "water",
    summary: "pH, EC, turbidity and nutrient monitoring for wastewater, process water and the environment, from one sensor to a whole network.",
    intro: [
      "We've measured water quality for the wastewater industry since we began, and it's still a big part of what we do. From one EC point to thousands of instruments reporting in real time, we supply, install and look after the equipment.",
      "We make our own pH, EC and turbidity sensors and the iLab multi-parameter range, and we represent Aquamonitrix for real-time nitrate and nitrite. Readings go straight to FlowSense, or to your own SCADA or telemetry system.",
    ],
    blocks: [
      {
        heading: "What we measure",
        diagram: "wqstation",
        items: [
          ["pH, EC and turbidity", "EDS-made sensors for continuous measurement in water and wastewater."],
          ["Several parameters at once", "The iLab 901 measures up to seven at once, from a list including pH, ORP, conductivity, turbidity, dissolved oxygen, ammonia and nitrate. The handheld iLab Sonde covers field checks."],
          ["Nitrate and nitrite", "Aquamonitrix measures both from one sample, with no pre-treatment. Detection limits are 1.5 ppm nitrate and 0.25 ppm nitrite."],
          ["Flow and quality together", "One program can cover both, as EDS has done for the wastewater industry for decades."],
        ],
      },
      {
        heading: "Where it is used",
        list: [
          "Wastewater networks and treatment processes",
          "Raw, process and effluent water",
          "Trade waste discharges",
          "Rivers, stormwater and surface water",
          "Baseline, impact and compliance monitoring for projects",
        ],
      },
      {
        heading: "Built for Long Deployments",
        items: [
          ["Readings where you need them", "Continuous readings to SCADA, telemetry or a building management system, as well as to EDS FlowSense."],
          ["Few site visits", "Aquamonitrix runs more than 600 samples between services: over three months at six a day. The iLab 901 cleans itself."],
          ["Sensors that stay clear in a sewer", "Sensor Fort, designed and built by EDS, holds pH, EC and other sensors in the manhole chase of a gravity sewer with only their tips in the flow, so rag has nothing to hold."],
          ["Up and running quickly", "Aquamonitrix can be running within a couple of hours, and its calibration stays stable over long deployments."],
          ["Calibrated in place", "We audit and calibrate analytical equipment on site, so the readings stay trustworthy."],
        ],
      },
    ],
    figure: { photo: "treatment-plant-clarifier", alt: "The circular clarifier of a wastewater treatment plant on a clear day, with its scraper bridge and weir", caption: "A treatment plant clarifier. We monitor quality from the inlet to the effluent, and in the network and environment around it." },
    related: ["sampling-programs", "trade-waste", "auditing-calibration"],
    solutions: ["wastewater-monitoring", "environmental-monitoring"],
    products: ["eds", "aquamonitrix", "ori"],
  },
  {
    slug: "sampling-programs",
    asideFigure: { src: img("nemo-1-mh-cut.png"), alt: "The ORI NEMO 1 M mobile sampler: a black drum with its pump and controller on top, and the suction hose coiled beside it", caption: "ORI NEMO 1 M, approved under ATEX and IECEx for Zones 1 and 2.", w: 322, h: 457 },
    title: "Sampling & Sampler Hire",
    pageTitle: "Sampling Programs & Sampler Hire | EDS",
    icon: "test-tubes",
    group: "water",
    summary: "Automatic water and wastewater samplers to buy or hire, including the only true intrinsically safe sampler in Australia.",
    intro: [
      "EDS has the widest range of automatic water and wastewater samplers in Australia. Buy the setup that suits the job, or hire from our rental fleet for a short study or a long program.",
      "The range includes mobile and stationary samplers from ORI, recognised as the world's leading maker of ATEX and IECEx certified sampling systems. MicroLevel adds portable, fixed and refrigerated composite samplers.",
    ],
    blocks: [
      {
        heading: "What we offer",
        items: [
          ["Purchase", "The widest range of sampler configurations in Australia."],
          ["Hire", "A rental fleet for short or long projects."],
          ["Certified for hazardous areas", "ATEX and IECEx certified ORI samplers for sewers and other demanding sites."],
          ["Composite and refrigerated", "MicroLevel MICROSAMPLER units for portable, fixed and refrigerated composite sampling."],
          ["Expert advice", "Help choosing the right sampler for the job."],
        ],
      },
      {
        heading: "Suitable For",
        list: [
          "Wastewater, sewer and pretreatment sludge sampling",
          "Trade waste and process water monitoring",
          "Stormwater, surface water, river and bore sampling",
          "Catchment monitoring",
          "Product sampling for quality verification",
        ],
      },
      {
        heading: "Choosing a Sampler",
        diagram: "sampling",
        items: [
          ["ORI NEMO 1 M", "Mobile sampler approved under ATEX and IECEx for Zones 1 and 2. Inputs for up to 10 digital and 2 analogue sensors, and an optional LTE modem. Peristaltic, vacuum and hybrid pump versions."],
          ["ORI AquaSamp Mini", "A light portable sampler for spot and timed samples, with 6 m suction lift and up to 144 samples on one charge. An ATEX version is available."],
          ["ORI PumpModul", "Starts on an event: a contact such as a push-button, an RS485 command or an ORI logger. Available with ATEX approval for Zone 1."],
          ["ORI BASIC mobil", "Battery-powered mobile samplers for hazardous Zones 1 and 2, including a version with active cooling."],
          ["MicroLevel MICROSAMPLER", "Composite samplers in portable (10P), fixed (10B) and refrigerated (10R) configurations."],
          ["Flow-proportional sampling", "Detectronic MSFM flow meters can pulse a sampler, so samples are taken in proportion to the flow."],
        ],
      },
    ],
    related: ["water-quality-monitoring", "trade-waste", "equipment-rental"],
    solutions: ["automatic-sampling", "environmental-monitoring"],
    products: ["ori", "microlevel"],
  },
  {
    slug: "trade-waste",
    diagram: "tradewaste",
    title: "Trade Waste Monitoring",
    pageTitle: "Trade Waste Monitoring & Compliance | EDS",
    icon: "factory",
    group: "water",
    featured: true,
    summary: "Flow, sampling, quality and reporting for industrial discharge, from one team, so staying compliant is simple.",
    description: "Trade waste flow, sampling and quality monitoring for industrial discharge. EDS supplies, installs and services all three, so staying compliant is simple.",
    intro: [
      "Trade waste monitoring keeps your business compliant and your discharge under control. EDS works with some of Australia's largest companies to measure, sample and report on what leaves their sites.",
      "A trade waste program usually covers flow, sampling and quality. We supply, install and service all three, so you deal with one team, not three suppliers.",
      "For utilities, flow data also shows trade waste where it shouldn't be. In one Queensland catchment, steady overnight flow with no rain to explain it revealed a trade waste connection wrongly tied into the sewer.",
    ],
    figures: [
      { photo: "sampler-open-channel", alt: "A portable automatic sampler being set up beside a concrete channel, its intake line laid into the flow", caption: "A portable sampler beside an open channel, its intake in the flow. Photo: Hach.", pos: "40% 60%" },
      { photo: "fl1500-logger-post", alt: "A Hach FL1500 flow logger in an open weatherproof case on a post at an outdoor site, with a technician plugging in a USB stick", caption: "An FL1500 logger on its post, downloading to a USB stick on site. Photo: Hach.", pos: "50% 45%" },
    ],
    blocks: [
      {
        heading: "Trade Waste Services",
        items: [
          ["Compliance monitoring", "Monitoring that keeps you within local and national regulations."],
          ["Real-time data", "Continuous readings, so you can step in before a problem becomes a breach."],
          ["Built around your site", "Systems matched to your operations and your waste streams."],
          ["Kept working", "Ongoing servicing, so your monitoring works every day, not just the day it's checked."],
        ],
      },
      {
        heading: "What a program can include",
        items: [
          ["Flow", "Discharge measured in open channels with area velocity meters, or in full pipes with Dynaflox ultrasonic and other closed channel meters."],
          ["Sampling", "ORI samplers certified under ATEX and IECEx, and MicroLevel composite samplers, with flow-proportional sampling where required."],
          ["Quality", "EDS pH, EC and turbidity sensors, and Aquamonitrix for nitrate and nitrite. In the sewer itself, Sensor Fort keeps pH and EC sensors clear of rag."],
          ["Data and reporting", "Readings in real time to FlowSense or your own systems, and reports for your compliance records."],
        ],
      },
      {
        heading: "Why EDS",
        items: [
          ["Decades in the industry", "We've been measuring water and wastewater since 1991, and it shows in the advice you get."],
          ["Crews who do the work", "Our own crews are trained in installation, maintenance and calibration, and work from four offices across Australia."],
          ["Calibrated in place", "We audit and calibrate your meters and analytical equipment where they're installed, so the readings stay trustworthy."],
        ],
      },
    ],
    related: ["sampling-programs", "water-quality-monitoring", "auditing-calibration"],
    solutions: ["automatic-sampling", "wastewater-monitoring"],
    products: ["ori", "microlevel", "dynaflox", "aquamonitrix"],
  },
  {
    slug: "closed-channel-flow",
    title: "Closed Channel Flow Monitoring",
    pageTitle: "Closed Channel & Full Pipe Flow Monitoring | EDS",
    short: "Closed Channel Flow",
    icon: "cylinder",
    group: "water",
    summary: "Magnetic, ultrasonic and contacting meters that measure flow in full pipes.",
    description: "Magnetic, ultrasonic, pressure and contacting flow meters for full pipes. EDS helps you choose, then supplies, installs, audits and calibrates them.",
    intro: [
      "Measuring flow in a full pipe comes down to the right technology for the liquid, the pipe and the job.",
      "The options include magnetic and ultrasonic meters, pressure transmitters, and contacting types such as capacitance, TDR (time domain reflectometry) and paddle wheel.",
      "We've supplied, installed and calibrated all of them, and we're glad to talk through which one suits your job.",
    ],
    blocks: [
      {
        heading: "The Technologies",
        diagram: "fullpipe",
        items: [
          ["Magnetic", "Measures the voltage a conductive liquid creates as it moves through a magnetic field. Nothing blocks the flow and there are no moving parts, but the liquid must be conductive."],
          ["Ultrasonic transit time", "Times sound pulses with and against the flow. Suits clean liquids, and comes inline, as an insertion meter or clamped to the outside of the pipe."],
          ["Ultrasonic Doppler", "Bounces sound off particles and bubbles in the liquid, so it suits wastewater, slurries and other liquids with solids."],
          ["Pressure transmitters", "Infer flow from the differential pressure across a restriction, and measure level and head."],
          ["Contacting technologies", "Capacitance and TDR sensors measure level, and paddle wheels measure velocity directly. Simple and economical where conditions suit."],
        ],
      },
      {
        heading: "Choosing a Meter",
        lede: "These are the questions that decide it.",
        list: [
          "The liquid: its conductivity, and the solids and bubbles it carries",
          "The pipe: material, diameter, lining and condition",
          "The straight run of pipe available upstream and downstream of the meter",
          "Whether the line can be cut, or the meter must clamp on or be hot tapped",
          "The accuracy required, whether for billing, compliance or operations",
          "Power, communications, and the systems the readings must reach",
        ],
      },
      {
        heading: "How EDS helps",
        items: [
          ["Selection and supply", "Advice on what suits the job, and supply from one of Australia's largest ranges of monitoring instruments."],
          ["Installation and commissioning", "Installed and commissioned by EDS technicians, and connected to your SCADA or telemetry."],
          ["Audit and calibration", "On-site audits and calibration of meters already in service."],
          ["Hire", "Short- and long-term hire for temporary measurement."],
        ],
      },
    ],
    figure: { photo: "clamp-on-ultrasonic", alt: "A pair of ultrasonic transducers strapped to a green pipe, cabled to a wall-mounted flow transmitter with a keypad and display", caption: "Clamp-on ultrasonic transducers measure flow from outside the pipe, with no cut into the line and nothing in the flow." },
    related: ["auditing-calibration", "equipment-rental", "real-time-monitoring"],
    products: ["dynaflox", "eds"],
  },
  {
    slug: "rainfall-monitoring",
    title: "Rainfall Monitoring",
    pageTitle: "Rainfall Monitoring & Rain Gauges | EDS",
    icon: "cloud-drizzle",
    group: "water",
    process: true,
    summary: "Tipping bucket gauges beside the flow meters, so each change in flow is read against the rain that caused it.",
    description: "Tipping bucket rain gauges installed alongside flow meters, so every change in the network can be read against the rain that caused it.",
    intro: [
      "Flow data shows that something changed. Rainfall data shows why. We put RIMCO 7499 tipping bucket rain gauges in the catchments we monitor, so each wet weather response can be read against the rain that caused it.",
      "Rainfall is how inflow is told apart from infiltration. Inflow arrives quickly during a storm. Infiltration builds slowly and lingers. On-site gauges and historical climate data separate the two.",
      "Rainfall is in our history too. We developed the data logger for the Bureau of Meteorology in the 1990s, and those loggers are still in use.",
    ],
    blocks: [
      {
        heading: "What is included",
        diagram: "rainfall",
        items: [
          ["Tipping bucket rain gauges", "RIMCO 7499 gauges sited within the catchment being monitored."],
          ["High-resolution logging", "Rain recorded typically every 1 to 5 minutes, to capture storm peaks."],
          ["Rainfall-dependent I&I analysis", "Flow split into fast inflow and slower, groundwater-driven infiltration."],
          ["Historical context", "Site records read against historical climate data."],
          ["Rainfall in FlowSense", "Weather on the network map, and a rainfall outlook that states its odds."],
        ],
      },
      {
        heading: "Applications",
        list: [
          "Inflow and infiltration studies",
          "Hydraulic model calibration in dry and wet weather",
          "Wet weather overflow risk",
          "Environmental monitoring programs",
        ],
      },
    ],
    asideFigure: { src: img("tipping-bucket-rain-gauge.png"), alt: "A tipping bucket rain gauge: a stainless steel cylinder with a bronze funnel on a levelling base", caption: "A tipping bucket rain gauge.", w: 360, h: 500 },
    related: ["inflow-infiltration-studies", "sewer-model-calibration", "sewer-flow-monitoring"],
    solutions: ["environmental-monitoring"],
    products: ["eds"],
    papers: ["measuring-the-invisible"],
  },
  {
    slug: "real-time-monitoring",
    title: "Real-Time Monitoring",
    pageTitle: "Real-Time Wireless Monitoring | EDS",
    icon: "radio-tower",
    group: "data",
    featured: true,
    summary: "Rugged 4G monitoring that reports to one map and to the SCADA you already run, with alarms that reach people.",
    description: "Rugged 4G monitoring that reports to one map and to the SCADA you already run, with email and SMS alarms when a level rises or a logger goes quiet.",
    intro: [
      "When a level rises or a logger goes quiet, you want to know now, not next week. Our rugged wireless equipment is built for the toughest sites, and reports over 4G to one map and your SCADA.",
      "And we don't just ship the boxes. We install, commission and support the equipment, so the data keeps arriving for the life of the program.",
    ],
    blocks: [
      {
        heading: "Key Features",
        items: [
          ["Built tough", "Made for harsh conditions, including a surcharged manhole."],
          ["Wireless from the start", "4G telemetry built in, so a site can go wherever the mobile network reaches."],
          ["Fits your SCADA", "Works with ClearSCADA, Schneider CITECT, ELPRO and many more."],
        ],
      },
      {
        heading: "What you can count on",
        items: [
          ["Instruments we build ourselves", "The Hawk logger, and the EVO AV and E-Flow 3 flow meters, are designed and built by EDS, alongside the ranges we represent."],
          ["Support from the people who install it", "Our crews put this equipment in, so the advice you get comes from the field."],
          ["Data that keeps arriving", "99.95% data availability under EDS DaaS, from a managed fleet with continuous oversight."],
        ],
      },
      {
        heading: "What we monitor in real time",
        list: [
          "Sewer flow, depth and velocity",
          "Wet well levels, pump runs and alarms",
          "Blockage and overflow levels in chambers and lateral sewers",
          "Water quality, including pH, EC, turbidity, nitrate and nitrite",
          "Rainfall in the catchments we monitor",
          "Pressure in water networks, with the EPM-2 portable 4G logger",
        ],
      },
      {
        heading: "How the data reaches you",
        shot: { name: "overview", alt: "The FlowSense network overview: a headline of where the network stands over the network map, with the sites needing attention named on it and status figures beneath.", caption: "The network overview in FlowSense, from the platform's demonstration account: open alarms and quiet loggers first." },
        items: [
          ["4G from the field", "EDS and Detectronic loggers report over the mobile network. The battery-powered EDS Hawk lives inside the manhole, with no cabinet or mains power."],
          ["EDS FlowSense", "Every site on one map, refreshed every 60 seconds, worst first: open alarms, quiet loggers and sites outside their normal range."],
          ["Alarms that reach people", "Threshold and no-data rules, sent once by email and SMS when the state changes. A dead logger gets caught as well as a high level."],
          ["Your own systems", "Feeds to your SCADA or historian, and a read API, with nothing installed on your control network."],
        ],
      },
    ],
    figure: { photo: "telemetry-pole-solar", alt: "A solar panel and a telemetry enclosure mounted on a pole beside a monitoring site, with a manhole in the long grass below", caption: "A solar-powered telemetry site. Readings leave over the mobile network as they are taken.", pos: "50% 18%" },
    related: ["data-as-a-service", "sewer-flow-monitoring", "facility-management"],
    products: ["eds", "detectronic"],
  },
  {
    slug: "pump-station-monitoring",
    diagram: "wetwell",
    title: "Pump Station Monitoring",
    icon: "fan",
    group: "data",
    summary: "Wet well levels, pump runs and alarms watched around the clock, from the company that built the Pump Station Manager.",
    description: "Wet well levels, pump runs and alarms watched around the clock and linked to your SCADA, from the company that built the Pump Station Manager.",
    intro: [
      "Pump stations are where EDS began. We launched in 1991 with our flagship product, the Pump Station Manager (PSM), and we still design and build the instruments that watch over pump stations.",
      "We supply and install monitoring for wet well levels, pump runs and alarms, and connect it to your SCADA. Flow data from upstream adds what SCADA can't show: how the catchment responds to rain, and whether pump start and stop levels suit the flows arriving.",
      "Utilities have used flow data from LIDoTT Smart sensors to refine those levels, cutting run time and power use.",
    ],
    blocks: [
      {
        heading: "What we provide",
        items: [
          ["Pump Station Manager", "The EDS flagship since 1991, designed and built by EDS."],
          ["Wet well level", "Radar and pressure level sensing with the LIDoTT R, or EDS ultrasonic level sensors."],
          ["Loggers and telemetry", "EDS EMS data loggers and the 4G Metalog send readings in real time."],
          ["SCADA integration", "Works with ClearSCADA, Schneider CITECT, ELPRO and other SCADA systems."],
        ],
      },
      {
        heading: "Applications",
        list: [
          "Wet well level and overflow alarms",
          "Refining pump start and stop levels",
          "Reducing pump run time and power consumption",
          "Cross-checking network flow data against pump station records",
        ],
      },
      {
        heading: "Pump Station Manager in FlowSense",
        lede: "FlowSense works out station flow and pump condition from the level and run signals a station already has. No flow meter needed. It then shows the station as a live 3D model, through its highest flows, which no other platform does.",
        shot: { name: "psm", alt: "The FlowSense Pump Station Manager: one station with four answers under its name, a line on what needs a person, its five tabs and period, and the wet well as a 3D model.", caption: "The Pump Station Manager in FlowSense (demonstration account): four answers under the station's name, and the wet well as a 3D model." },
        items: [
          ["What it needs", "The wet well level signal, the run state of each pump, and the dimensions of the well. Most stations already produce the first two."],
          ["What it reports", "Volume in and out, pump starts and run hours, and energy per megalitre pumped."],
          ["Capacity against nameplate", "Each pump's delivered capacity, set against its nameplate rating, shows wear before it becomes a failure."],
          ["Honest about gaps", "Cycles the record can't support are left out and reported, not estimated."],
        ],
      },
    ],
    related: ["real-time-monitoring", "scada-telemetry-integration", "blockage-overflow-alarms"],
    solutions: ["wastewater-monitoring"],
    products: ["eds", "detectronic"],
    papers: ["unforeseen-benefits"],
  },
  {
    slug: "scada-telemetry-integration",
    title: "SCADA & Telemetry Integration",
    short: "SCADA & Telemetry",
    icon: "plug-zap",
    group: "data",
    summary: "Monitoring data delivered into the SCADA, telemetry and building management systems you already run.",
    description: "Monitoring data delivered into the SCADA, telemetry and building systems you already run: ClearSCADA, Schneider CITECT and ELPRO, or by API and MQTT.",
    intro: [
      "Telemetry is in our roots. Before EDS, founder Graham Harper started ELPRO, now one of the world's largest SCADA suppliers.",
      "Our equipment works with SCADA systems including ClearSCADA, Schneider CITECT and ELPRO. Data can also reach you from our platform by API, and analytical sensors can feed new or existing building management systems.",
    ],
    blocks: [
      {
        heading: "Ways to Connect",
        items: [
          ["Direct to SCADA", "Instruments that work with ClearSCADA, Schneider CITECT, ELPRO and many more."],
          ["4G telemetry", "4G built into flow meters and loggers, for real-time data."],
          ["Hosted SFTP", "Files dropped into a folder EDS hosts, so nothing is exposed at your end."],
          ["Building management systems", "Real-time analytical sensors integrated into new or existing BMS."],
          ["Analysers to telemetry", "Aquamonitrix sends nitrate and nitrite readings straight to SCADA or telemetry."],
        ],
      },
      {
        heading: "Applications",
        list: [
          "Pump stations and wet wells",
          "Network flow and level sites",
          "Treatment process and quality analysers",
          "Facilities and buildings",
        ],
      },
      {
        heading: "From FlowSense to Your Systems",
        diagram: "connect",
        lede: "Validated data can flow back out of EDS FlowSense to the SCADA, historian or reporting tools your teams already use.",
        items: [
          ["Scheduled files", "CSV files delivered to your server over SFTP or FTPS, for SCADA file importers and historians."],
          ["MQTT", "Messages to your broker as JSON or CSV. The closest thing to live."],
          ["Read API", "Pulled over HTTPS on your schedule, into tools such as Power BI, Excel, Grafana or ArcGIS. Read only, with one exception: a key can be allowed to record what a crew found on a work order."],
          ["Webhooks", "Signed messages posted when an alarm is raised or cleared, a forecast puts a site at risk, or Blockage Watch flags a blockage."],
        ],
      },
      {
        heading: "Common Questions",
        faq: [
          ["Does anything need to be installed on our SCADA?", "No. There's no agent, connector or gateway to install. OPC UA, DNP3 and Modbus aren't touched in either direction, and there's no control path into your systems."],
          ["Are the readings changed on the way?", "No. Values are sent exactly as stored, with no gap filling and no smoothing. A missing reading is left blank, not estimated."],
          ["How long does a connection take to commission?", "Usually an afternoon. We commission each one with you, and it isn't done until a reading has arrived and been checked."],
        ],
      },
    ],
    figure: { photo: "telemetry-cabinet", alt: "An open site cabinet with a data logger, a modem and a power supply mounted inside, wired to the instruments on site", caption: "Inside a site cabinet: logger, telemetry and power supply, wired to the station's instruments and on to SCADA.", pos: "50% 62%" },
    related: ["real-time-monitoring", "pump-station-monitoring", "facility-management"],
    products: ["eds", "aquamonitrix"],
    papers: ["one-platform-many-sources"],
  },
  {
    slug: "data-analysis-reporting",
    screen: { name: "report", alt: "An executive summary generated by EDS FlowSense: the period and sites covered, headline figures, the daily volume across the network stacked by site, and telemetry health for every site.", caption: "A FlowSense executive summary, from the platform's demonstration account. Every report is built from the same validated record." },
    title: "Data Analysis & Reporting",
    pageTitle: "Flow Data Analysis & Reporting | EDS",
    icon: "chart-line",
    group: "data",
    summary: "Validated flow, depth and rainfall data turned into reports that show where the problems are and what to fix first.",
    description: "Validated flow, depth and rainfall data turned into reports that show where the problems are and what to fix first. Our data validation is ISO compliant.",
    intro: [
      "Data is only valuable if it leads to a decision. We validate what we collect and turn it into clear reports for planning, investment and compliance.",
      "Our data validation is ISO compliant. Readings are checked continuously. Where it matters, anomalies are cross-checked against SCADA pump station records and field inspections.",
      "In our experience, about 20% of a sewer network typically carries 80% of its I&I. Good analysis finds that 20%, so repairs go where they pay back.",
    ],
    blocks: [
      {
        heading: "What we deliver",
        items: [
          ["Continuous QA/QC", "Data validated as it arrives, with calibration checks and remote telemetry throughout the program."],
          ["Rainfall-dependent I&I analysis", "Inflow separated from infiltration using on-site rain gauges and historical climate data."],
          ["Prioritised repair plans", "Subcatchments ranked by contribution, with cost-benefit analysis and a staged program of works."],
          ["Asset condition insights", "Shifts in the depth-to-velocity relationship that point to blockages, sediment and structural defects."],
          ["Cross connection detection", "Dry weather flow signatures that reveal illegal discharges and stormwater tied into the sewer."],
          ["Full access to your data", "Through FlowSense, or by API into your own systems."],
        ],
      },
      {
        heading: "How the analysis is done",
        lede: "Every calculated figure in EDS FlowSense shows how it was worked out: the method, the constants and the assumptions, in plain language.",
        shot: { name: "rdii-hydrograph", alt: "An RDII hydrograph in EDS FlowSense: measured flow in blue, the modelled dry weather baseline dashed beneath it, and the rainfall-derived inflow in red, over two months of storms.", caption: "Measured flow, the dry weather baseline and the rainfall-derived inflow in FlowSense, from the platform's demonstration account." },
        items: [
          ["Dry weather flow", "Sanitary flow and groundwater infiltration separated from qualifying dry days only, with a daily pattern for each type of day."],
          ["Every storm on its own", "Isolated storms detected automatically, each with its peak, volume, lag and rise above dry weather flow."],
          ["A split that adds up", "Sanitary flow, groundwater infiltration and rainfall-derived inflow add up exactly to the metered total."],
          ["Priced at your rates", "Unwanted water costed at your own treatment and pumping rates, and repair options ranked by NPV, benefit-cost ratio and cost per kilolitre removed."],
          ["The measured record is kept", "Data is checked for flatlines, spikes, drift and impossible values. Repairs are for export only: a gap fill never overwrites what was measured."],
          ["Catchments that close", "Upstream and downstream sites compared, aligned on travel time, to show where flow is gained or lost."],
        ],
      },
    ],
    related: ["data-as-a-service", "inflow-infiltration-studies", "rehabilitation-verification"],
    solutions: ["asset-network-assessment"],
    products: ["detectronic"],
    papers: ["one-platform-many-sources", "measuring-the-invisible", "unforeseen-benefits"],
  },
  {
    slug: "network-assessment",
    title: "Network Assessment & Review",
    pageTitle: "Water & Wastewater Network Assessment | EDS",
    icon: "network",
    group: "data",
    featured: true,
    summary: "A clear picture of how your water or wastewater network performs, where it struggles, and what to fix first.",
    description: "A clear picture of how your water or wastewater network is performing, where it is struggling, and what to fix first, from validated monitoring data.",
    intro: [
      "We've worked with some of Australia's largest water and wastewater networks for more than thirty years. We know what a healthy network looks like in the data, and a struggling one. An assessment turns your monitoring into a clear picture of performance and condition, and a list of what to do about it.",
      "We've built sewer models for councils and governments across the country, to evaluate their networks, solve problems and rank improvements by cost.",
    ],
    blocks: [
      {
        heading: "What an assessment can show",
        shot: { name: "scattergraph", alt: "A FlowSense scattergraph of depth against velocity, coloured by flow, with the correlation, ranges and sample count beneath it.", caption: "Depth against velocity in FlowSense, from the platform's demonstration account. A shift in this relationship can reveal a blockage, sediment or a sag." },
        items: [
          ["Where the inflow is worst", "Inflow severity mapped across catchments, so CCTV inspections and rehabilitation budgets go where they're needed."],
          ["Asset condition", "Shifts in the depth-to-velocity relationship that reveal blockages, sediment, sags, displaced joints and infiltration points before crews report them."],
          ["What should not be there", "Dry weather flow signatures that reveal cross connections, illegal discharges and stormwater tied into the sewer."],
          ["Capacity and level of service", "Pipe capacity and self-cleansing velocity checked against the WSA 02 Sewerage Code of Australia."],
        ],
      },
      {
        heading: "What you receive",
        items: [
          ["Validated data", "Validated monitoring data, and full access to it."],
          ["A performance report", "The performance and operating condition of the network, in one report."],
          ["Problems explained", "Each problem located and explained, with the evidence behind it."],
          ["Costed priorities", "A prioritised list of improvements, with costs."],
        ],
      },
      {
        heading: "Alongside an Assessment",
        list: [
          "Model development",
          "Flow monitoring for model calibration and I&I assessment",
          "An improvement program",
          "Training your staff in modelling and monitoring practices",
          "Real-time evaluation as events happen, with instant alarms",
        ],
      },
    ],
    figure: { photo: "sewer-pipe-downstream", alt: "Looking along a large sewer pipe from a manhole, with the sensor mounting band fixed inside the entry and flow running away into the dark", caption: "Looking downstream from a manhole. Flow and depth measured at sites like this show how the network is performing, and where it isn't." },
    related: ["sewer-model-calibration", "data-analysis-reporting", "sewer-flow-monitoring"],
    solutions: ["asset-network-assessment"],
    products: ["detectronic", "eds"],
    papers: ["unforeseen-benefits", "measuring-the-invisible"],
  },
  {
    slug: "auditing-calibration",
    title: "Auditing & Calibration",
    pageTitle: "Flow Meter Auditing & Calibration | EDS",
    icon: "clipboard-check",
    group: "field",
    featured: true,
    calculator: true,
    summary: "Audits and calibration of your monitoring equipment where it's installed, by experienced EDS technicians, so your data holds up.",
    intro: [
      "A drifting instrument costs you twice: once in readings you can't trust, and again in the decisions made on them. Our technicians audit and calibrate equipment where it's installed: closed channel, open channel, level, pressure, rainfall and analytical.",
      "We've worked with most of the monitoring technologies available, so we know how each one drifts and how to put it right.",
      "Calibration keeps a long record trustworthy. We've calibrated long-term sewer flow gauges across multiple Yarra Valley Water sites, keeping the data reliable for modelling and planning.",
    ],
    blocks: [
      {
        heading: "What we audit and calibrate",
        items: [
          ["Open channel flow", "Area velocity flow meters, level sensors and loggers in sewers, drains and channels."],
          ["Closed channel flow", "Magnetic, ultrasonic and other full pipe meters."],
          ["Level, pressure and rainfall", "Level sensors, pressure transmitters and rain gauges, and the loggers that record them."],
          ["Analytical", "pH, EC, turbidity and multi-parameter sensors, and nutrient analysers."],
        ],
      },
      {
        heading: "What an audit covers",
        figure: { photo: "velocity-check-manhole", alt: "A technician kneeling at an open manhole beside a tripod winch, reading a handheld flow meter whose sensor is lowered into the sewer", caption: "A spot check of velocity with an FH950 handheld meter: an independent reading to set an installed meter against. Photo: Hach.", pos: "50% 60%" },
        list: [
          "The site: its hydraulics, access, and the condition of the installation",
          "The instrument's readings against an independent reference measurement",
          "For flow meters, the relationship between depth and velocity",
          "The logger, power supply and telemetry, so readings keep reaching you",
          "A record of findings, adjustments and recommendations",
        ],
      },
      {
        heading: "Why it matters",
        items: [
          ["Data that stands up", "Readings that hold up in a model, a compliance report or a capital works decision."],
          ["Problems found early", "A drifting sensor or a fouled site found at the audit, not months later in the data."],
        ],
      },
    ],
    figure: { photo: "site-crew-manhole", alt: "A manhole in a park, with an access hatch behind a safety rail and a white van parked beyond it", caption: "A manhole and a railed access hatch in a park, the kind of site where we audit and calibrate instruments in place." },
    related: ["closed-channel-flow", "trade-waste", "equipment-rental"],
    products: ["hach-flow", "dynaflox", "eds"],
  },
  {
    slug: "equipment-rental",
    title: "Equipment Rental",
    pageTitle: "Monitoring Equipment Hire & Rental | EDS",
    icon: "package-check",
    group: "field",
    summary: "Long- and short-term hire of rugged monitoring and analytical equipment, installed by you or by trained EDS crews.",
    description: "Hire flow meters, loggers, samplers and analytical equipment from the EDS fleet, short or long term, installed by you or by trained EDS crews.",
    intro: [
      "You don't have to own the instruments. Our hire fleet covers flow meters, loggers, samplers and analytical equipment, all built for the toughest jobs, for a short study or a long program.",
      "The hire fleet is the same equipment our own crews run, so the advice that comes with it is from people who use it in the field.",
      "Difficult sites are our specialty. Ask us for an off-the-shelf system or a custom package, for one site or a national or international project.",
    ],
    figure: { photo: "crew-van-roadside", alt: "An EDS technician in a hard hat at the back of the EDS van beside a road, with cones and a barrier set out around a manhole", caption: "A trained EDS crew setting up at a roadside manhole. Hire the equipment, or have us install it.", pos: "50% 30%" },
    blocks: [
      {
        heading: "In the Hire Fleet",
        lede: "Flow meters, loggers and samplers, with analytical instruments for water quality programs.",
        products: [
          { name: "MSFM flow meters", maker: "Detectronic", href: "products/msfm-s2-5t.html", image: img("detectronic-msfm-s2-lidott.png"), fit: 100,
            text: "Area velocity flow meters for temporary flow surveys. The fleet runs on the MSFM S2.5T, intrinsically safe and certified under ATEX and IECEx." },
          { name: "Hawk 4G loggers", maker: "EDS", href: "products/hawk.html", image: img("hawk.png"), fit: 88,
            text: "Battery-powered 4G loggers for temporary flow surveys, made by EDS." },
          { name: "Automatic samplers", maker: "ORI and MicroLevel", href: "products/ori.html", image: img("nemo-1-mh-cut.png"), fit: 92,
            text: "Automatic water and wastewater samplers for short or long projects." },
        ],
      },
      {
        heading: "How hire works",
        steps: true,
        list: [
          "Tell us the job, the site and how long you need the equipment",
          "We recommend the right setup, from an off-the-shelf system to a custom package",
          "Install it yourself, or have trained EDS crews install and commission it",
          "Readings from 4G instruments arrive in EDS FlowSense or your own systems",
        ],
      },
      {
        heading: "When hire makes sense",
        list: [
          "Short-term inflow and infiltration studies",
          "Monitoring for model calibration",
          "Before-and-after monitoring around rehabilitation works",
          "Trade waste and compliance sampling campaigns",
        ],
      },
    ],
    related: ["sewer-flow-monitoring", "trade-waste", "auditing-calibration"],
    products: ["detectronic", "eds", "ori", "microlevel", "hach-flow", "dynaflox"],
  },
  {
    slug: "facility-management",
    title: "Facility Management",
    icon: "building-2",
    group: "field",
    summary: "Facility management with the monitoring built in, for major corporate and government organisations including Defence and Transurban.",
    intro: [
      "For more than thirty years, major corporate and government organisations have trusted EDS with their facilities. That includes Defence since 2003 and Transurban since 2015.",
      "Facility management is more than maintenance. It's keeping your assets performing, safe and sustainable, with little downtime and every standard met. And because one team delivers several services, costs come down.",
      "We're a monitoring company, so the monitoring comes built in: sensors, data platforms and real-time reporting. No two facilities are the same, so we build each service around your site, budget, risks and legal requirements.",
    ],
    blocks: [
      {
        heading: "Our Facility Management Services",
        items: [
          ["Asset management", "Proactive maintenance and lifecycle planning, to get the most from every asset."],
          ["24/7 support and monitoring", "Continuous oversight and a rapid response when something goes wrong, so disruption stays small."],
          ["Sustainability and compliance", "Energy efficiency, environmental responsibility and the regulations your facility must meet."],
          ["Custom integration", "New technology and processes built into your existing facility, including your BMS."],
        ],
      },
      {
        heading: "Where we have delivered",
        items: [
          ["Australian Defence facility", "Servicing and monitoring since 2003, under a contract still in place."],
          ["Transurban", "Looked after since 2015, and now servicing and maintaining key tunnel infrastructure under a contract awarded in 2026."],
          ["Amberley Fire Training Facility", "Built by EDS in 2001 and 2002."],
        ],
      },
    ],
    figures: [
      { photo: "fire-training-pad", alt: "A live fire burning across a concrete training pad under a clear sky, with bushland behind", caption: "A live fire training pad." },
      { photo: "fire-training-fuselage", alt: "An aircraft fuselage fire trainer marked Royal Australian Air Force, standing on a concrete pad", caption: "An aircraft fire trainer at a Defence training facility." },
    ],
    related: ["real-time-monitoring", "scada-telemetry-integration", "auditing-calibration"],
    solutions: ["structure-performance"],
    products: ["eds"],
  },
  {
    slug: "training-support",
    title: "Training & Technical Support",
    short: "Training & Support",
    icon: "graduation-cap",
    group: "field",
    summary: "Training for your staff in monitoring and modelling practice, and support for the instruments and software we supply.",
    intro: [
      "We train your staff in monitoring and modelling, so the people who own a network understand its data and get the most from it.",
      "Our own crews are trained in installation, maintenance and calibration, because that's what keeps data quality high over a long program.",
      "We also support the instruments and software we supply. Manuals, software and drivers are on our Resources page, and EDS, Hach Flo-Ware and Dynaflox software is available on request.",
    ],
    figure: { photo: "crew-manhole-harness", alt: "An EDS technician in a hard hat and harness at the bottom of a manhole, fitting a sensor in the flow, with the rescue line running up the shaft", caption: "Fitting a sensor at the bottom of a manhole, on a harness and rescue line. Confined space work, done by a trained crew.", pos: "50% 40%" },
    blocks: [
      {
        heading: "How we help",
        screen: { name: "ems-flow-wizard", alt: "The EMS-Flow setup wizard on its first step, zeroing the depth with the sensor held in air, with the five steps across the top: zero depth, site details, averaging, verify and commission.", caption: "Step one of the EMS-Flow setup wizard, from its user manual." },
        items: [
          ["Monitoring and modelling practice", "Training for your staff in the practices behind network monitoring and hydraulic models."],
          ["Software and drivers", "FSDATA Desktop and USB-serial drivers to download, with EDS (EMS2001, EMS4000), Hach Flo-Ware and Dynaflox software on request."],
          ["Advice on equipment", "Our team has installed, serviced and calibrated the instruments we sell, and can tell you which suits your application."],
          ["Ongoing support", "Maintenance and support for the instruments and software we supply, so they keep working."],
          ["EMS-Flow", "EDS software for commissioning area velocity sensors. A five-step wizard sets pipe profile, level, velocity calibration and logging mode, then reads every setting back to confirm it."],
        ],
      },
    ],
    related: ["auditing-calibration", "network-assessment", "equipment-rental"],
    products: ["eds", "hach-flow", "dynaflox"],
    downloads: [["resources.html#downloads", "Software, drivers and manuals"], [localDoc("eds-ems-flow-user-manual.pdf"), "EMS-Flow software user manual"]],
  },
];

/* ------------------------------------------------------------------ */
/* Solutions (the old site's "Applications")                           */
/* ------------------------------------------------------------------ */
export const solutions = [
  {
    slug: "structure-performance",
    short: "Structure Performance",
    tags: ["One score, 0 to 1000", "Alarms on change"],
    title: "Structure Performance & Monitoring",
    icon: "landmark",
    summary: "24/7 condition scoring of critical structures with the EDS Asset Score (EAS).",
    description: "24/7 condition monitoring of critical structures with the EDS Asset Score: one number from 0 to 1000, and alarms to the right people when it changes.",
    intro: [
      "A structure can change faster than an annual inspection will catch. We've delivered detailed condition reports on critical assets for Australia's largest industries, and we offer the products and service to report condition in real time.",
      "At its heart is the patent-pending EDS Asset Score (EAS): one number from 0 to 1000, recorded around the clock. It tells you how a structure is doing and whether it's changing. When something shifts, the people responsible hear about it as soon as possible.",
      "Every job is different, from buildings to hydraulic assessments. On one government asset, we fitted light, moisture, seismic and temperature sensors at critical points, for 24/7 monitoring and evaluation.",
      "The score's history can also raise alarms on a trigger you set. If any reading moves more than 5% in 60 minutes, say, site managers and key stakeholders are alerted.",
    ],
    figure: { photo: "concrete-structure-water", alt: "The piers and deck of a weathered concrete structure standing in calm water, stained where the water level has risen and fallen", caption: "A concrete structure in water. Its condition can change faster than an annual inspection will catch." },
    blocks: [
      {
        heading: "How the EDS Asset Score works",
        items: [
          ["Sensors chosen for the structure", "Light, moisture, seismic and temperature sensors, or whatever combination the asset needs, placed at critical structure points."],
          ["One score from 0 to 1000", "EDS algorithms combine the readings into a single score of condition and change, recorded around the clock."],
          ["Alarms on change", "Triggers set on the score's history, such as any monitored parameter moving more than 5% in 60 minutes."],
          ["The right people told", "Site managers and key stakeholders alerted as soon as possible to any change."],
        ],
      },
      {
        heading: "Where it applies",
        list: [
          "Buildings and critical structures",
          "Government and corporate assets",
          "Hydraulic assessments",
          "Facilities managed under an EDS facility management service",
        ],
      },
    ],
    widget: "eas",
    related: ["asset-network-assessment", "environmental-monitoring"],
  },
  {
    slug: "asset-network-assessment",
    cardPhoto: { photo: "sewer-pipe-downstream", pos: "50% 55%" },
    diagram: "scatter",
    tags: ["Blockages and sediment", "Cross connections"],
    title: "Asset & Network Assessment",
    icon: "scan-search",
    summary: "Catch blockages, structural defects and cross connections early, and see where to spend first.",
    description: "Network assessments that catch blockages, structural defects and cross connections early, and map inflow across catchments so you know where to spend.",
    intro: [
      "A deteriorating network rarely fails all at once. Long before anything fails outright, it starts costing more to run, in staff time and maintenance.",
      "Regular assessments from EDS catch that slide early and keep your network performing at its best.",
      "Accurate flow data shows far more than inflow. At one regional council, a sudden shift between depth and velocity revealed a partial blockage in a rising main, and CCTV confirmed the debris.",
    ],
    blocks: [
      {
        heading: "What we look for",
        items: [
          ["Blockages and sediment", "A steady rise in depth with no rain to explain it, found and cleared before the next storm."],
          ["Structural defects", "Depth anomalies that point to sags, displaced joints and infiltration points."],
          ["Cross connections", "Overnight flow in dry weather, or a rainfall response a residential catchment shouldn't have."],
          ["Where to spend", "Inflow severity mapped across catchments, so inspections and rehabilitation go where they're needed."],
        ],
      },
      {
        heading: "How we assess",
        list: [
          "Flow and depth monitoring at hydraulically sound sites",
          "Temperature studies to locate where water enters",
          "Level alarms on lines at risk of blockage or overflow",
          "Validated analysis, and a report with priorities and costs",
          "Monitoring repeated after the works, to confirm the result",
        ],
      },
    ],
    related: ["structure-performance", "network-thermal-monitoring"],
  },
  {
    slug: "network-thermal-monitoring",
    cardPhoto: { photo: "temperature-string-install", pos: "40% 50%" },
    diagram: "thermal",
    tags: ["Up to 125 sensors", "± 0.1 °C"],
    title: "Network Thermal Monitoring",
    icon: "thermometer",
    summary: "Temperature studies that find exactly where water gets into a pipe, in water and wastewater networks alike.",
    description: "Temperature studies that pinpoint where water gets into a pipe, with Beadedstream cables of up to 125 sensors, in water and wastewater networks alike.",
    intro: [
      "Water getting into a pipe is usually a different temperature from what's already in it. Our temperature studies use that difference to find exactly where it gets in. They work in water, wastewater and most other piped networks, pressurised or not.",
      "It's a growing practice in network assessment: accurate, low cost, and able to pinpoint each source.",
    ],
    figures: [
      { photo: "temperature-probe-beads", pos: "50% 85%", alt: "A clear rigid temperature probe with its sensors showing inside as yellow beads, held in a bracket on a wall", caption: "A rigid temperature probe, its sensors set along its length. Photo: Beadedstream." },
      { photo: "temperature-string-install", alt: "Two technicians in hi-vis on open grassland fixing a logger post, with a temperature cable laid across the ground", caption: "Fitting a temperature string and its logger in the field. Photo: Beadedstream.", pos: "40% 55%" },
    ],
    blocks: [
      {
        heading: "How it works",
        items: [
          ["A string of sensors", "Up to 125 temperature sensors spaced along one cable and laid in the pipe, through existing manholes."],
          ["A flow meter alongside", "An open channel flow meter measures the volume the network is carrying at the same time."],
          ["Located and measured", "When a defect lets water in, the nearest sensors change and the flow meter records the extra water. You get the location and the amount."],
        ],
      },
      {
        heading: "The Equipment",
        items: [
          ["Beadedstream Digital Temperature Cable", "Up to 750 m long with up to 125 sensors, accurate to ± 0.1 °C between −10 and 30 °C. IP68, and rated to 3.5 MPa fluid pressure."],
          ["Loggers for remote sites", "The Beadedstream D605 reports by two-way Iridium satellite, pole to pole, with four cable ports for up to 500 sensors."],
          ["Into your systems", "The Beadedstream MLink converts a temperature cable to Modbus or JSON over RS-485 for other loggers and SCADA."],
        ],
      },
    ],
    related: ["asset-network-assessment", "wastewater-monitoring"],
    productLinks: ["beadedstream"],
  },
  {
    slug: "wastewater-monitoring",
    tags: ["Our founding focus", "No capital outlay with DaaS"],
    title: "Wastewater Monitoring",
    pageTitle: "Wastewater Flow & Quality Monitoring | EDS",
    icon: "droplets",
    summary: "Flow and quality monitoring, from a single EC point to thousands of deployed field instruments.",
    description: "Wastewater flow and quality monitoring from Australia's largest service contractor for water and wastewater studies, from one EC point to thousands.",
    intro: [
      "Flow and quality monitoring for the wastewater industry is where EDS began, and decades later it's still the heart of what we do.",
      "Today we're Australia's largest service contractor for water and wastewater monitoring studies, short and long term.",
      "Whatever you need to measure, we have the equipment and the people, from a single EC point to thousands of instruments reporting in real time.",
    ],
    blocks: [
      {
        heading: "What we monitor",
        shot: { name: "network-map", alt: "The map on the FlowSense Network Overview: every site on aerial imagery, the sites that need attention named beside it, and the Layers panel narrowing it to alarms, telemetry and hydraulic risk.", caption: "Every site on one map in FlowSense, from the platform's demonstration account." },
        items: [
          ["Flow", "Area velocity flow meters in sewers and channels, including the Detectronic MSFM, EDS EVO AV and E-Flow 3, and the Hach range."],
          ["Level and alarms", "Radar and pressure level sensors, and self-contained alarms that warn of blockages and surcharges."],
          ["Quality", "pH, EC, turbidity and multi-parameter sensors, and Aquamonitrix for nitrate and nitrite."],
          ["Sampling", "ORI and MicroLevel automatic samplers, for purchase or hire."],
          ["Rainfall", "Tipping bucket rain gauges in the catchments we monitor."],
          ["Data", "Every reading in EDS FlowSense, with alarms by email and SMS, and feeds to your own systems."],
        ],
      },
      {
        heading: "Programs of Every Length",
        list: [
          "Short-term studies for inflow and infiltration and model calibration",
          "Long-term monitoring that tracks performance across seasons",
          "Permanent monitoring stations, installed and maintained by EDS",
          "Managed monitoring as Data as a Service, with no capital outlay",
        ],
      },
    ],
    figure: { photo: "treatment-plant-aerial", alt: "Aerial view of a circular clarifier at a wastewater treatment plant, its walkway reaching the centre, beside a channel across the grass", caption: "From the network to the plant: flow and quality monitored at every stage of treatment." },
    related: ["automatic-sampling", "environmental-monitoring"],
    productLinks: ["detectronic", "hach-flow", "aquamonitrix"],
  },
  {
    slug: "automatic-sampling",
    cardPhoto: { photo: "ori-sampler-manhole", pos: "50% 92%" },
    diagram: "sampling",
    tags: ["Intrinsically safe", "Buy or hire"],
    title: "Automatic Sampling",
    pageTitle: "Automatic Water & Wastewater Sampling | EDS",
    icon: "flask-conical",
    summary: "Australia's widest range of automatic water and wastewater samplers, for sale or hire.",
    description: "Australia's widest range of automatic water and wastewater samplers, including the only true intrinsically safe sampler in the country. Buy or hire.",
    intro: [
      "EDS has the widest range of automatic water and wastewater samplers in Australia, and supplies the only true intrinsically safe sampler in the country.",
      "Buy the setup your site needs, or hire one for a short study or a long program.",
    ],
    blocks: [
      {
        heading: "Suitable For",
        list: [
          "Water, stormwater and surface water sampling",
          "River and bore sampling",
          "Catchment monitoring",
          "Process water monitoring",
          "Product sampling for quality verification",
          "Wastewater and pretreatment sludge sampling",
          "Monitoring of sewer systems",
        ],
      },
      {
        heading: "Choosing the Right Sampler",
        figure: { photo: "sampler-open-channel", alt: "A portable automatic sampler being set up beside a concrete channel, its intake line laid into the flow", caption: "A portable sampler beside an open channel, its intake in the flow. Photo: Hach.", pos: "40% 60%" },
        items: [
          ["Hazardous area", "The site's hazardous area classification, and the ATEX and IECEx approval it needs."],
          ["Sample type", "Spot, timed or composite samples, and how many bottles."],
          ["Time or flow", "Time-proportional or flow-proportional sampling."],
          ["Refrigeration", "Whether samples must be refrigerated until collection."],
          ["Power", "Battery or mains power, and how long the sampler must run unattended."],
          ["Telemetry", "Whether readings and alarms need to be sent by telemetry."],
        ],
      },
    ],
    related: ["wastewater-monitoring", "environmental-monitoring"],
    productLinks: ["ori", "microlevel"],
  },
  {
    slug: "environmental-monitoring",
    tags: ["Rivers, drains, surface water", "Every stage of a project"],
    title: "Environmental Monitoring",
    icon: "trees",
    summary: "Water quality, rainfall, temperature and sampling, designed around your project, from the baseline to compliance.",
    description: "Water quality, rainfall, temperature and sampling designed around your project, to set the baseline, assess the impacts and demonstrate compliance.",
    intro: [
      "Every environmental project has its own questions. We work with you to design monitoring around them, drawing on decades on the toughest sites.",
      "Accurate, reliable data shows you the environment you work in, and your effect on it.",
      "It matters at every stage, from guiding the design to showing compliance.",
    ],
    blocks: [
      {
        heading: "Data for Every Stage of a Project",
        steps: true,
        list: [
          "Guide the design",
          "Establish the baseline",
          "Predict and assess the impacts",
          "Validate mitigation and management procedures",
          "Demonstrate compliance",
        ],
      },
      {
        heading: "What we measure",
        figure: { photo: "nitrate-analyser-river", alt: "The Aquamonitrix analyser cabinet on a timber stand beside a river, with sample troughs and a laptop on the bench and a stone bridge behind", caption: "Aquamonitrix measuring nitrate and nitrite beside a river. Photo: Aquamonitrix.", pos: "60% 50%" },
        items: [
          ["Water quality", "Multi-parameter sondes and sensors for rivers, stormwater and surface water, and Aquamonitrix for nitrate and nitrite."],
          ["Rainfall", "Tipping bucket rain gauges, logged at short intervals so storm peaks are captured."],
          ["Temperature", "Beadedstream loggers and temperature cables for air, soil and water, proven in the extremes of Alaska."],
          ["Sampling", "Automatic samplers for river, bore, stormwater and catchment programs."],
        ],
      },
    ],
    figure: { photo: "stormwater-culvert", alt: "A sensor cable running into a concrete stormwater culvert with a shallow stream flowing out of it between rocks", caption: "A stormwater culvert fitted for monitoring. The same equipment suits rivers, drains and surface water." },
    related: ["wastewater-monitoring", "automatic-sampling"],
    productLinks: ["eds", "beadedstream", "aquamonitrix"],
  },
];

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */
// `docs` on a product is downloadable from its card; the brand page's
// Documents panel lists those plus any brand-wide `docs`.
// The network work leads the solutions (index, menu, footer and form): it is
// where EDS began and what most visitors come for.
const SOLUTION_ORDER = ["wastewater-monitoring", "asset-network-assessment", "network-thermal-monitoring", "automatic-sampling", "environmental-monitoring", "structure-performance"];
solutions.sort((a, b) => SOLUTION_ORDER.indexOf(a.slug) - SOLUTION_ORDER.indexOf(b.slug));

export const brands = [
  {
    slug: "eds",
    name: "EDS",
    title: "EDS Instruments",
    pageTitle: "EDS Data Loggers, Sensors & Pump Station Manager",
    icon: "cpu",
    tag: "Designed and built by EDS",
    tagShort: "Loggers, sensors and flow meters",
    summary: "Data loggers, sensors and the Pump Station Manager, manufactured by EDS.",
    description: "Data loggers, sensors and the Pump Station Manager, designed and built by EDS, including the 4G Hawk logger and the EVO AV and E-Flow 3 sewer flow meters.",
    cover: img("e-flow-3.png"),
    intro: [
      "We design and build our own instruments, and represent leading manufacturers, across water supply, wastewater, flow monitoring and process control. Buy an EDS instrument, and the people who designed it are the people who support it.",
      "We make the EMS “D” Series loggers, the Pump Station Manager that launched the company in 1991, the 4G Hawk and Metalog loggers, the EVO AV and E-Flow 3 sewer flow meters, and the Sensor Fort sensor mount for gravity sewers. We also make data loggers for the Bureau of Meteorology, under contract.",
    ],
    groups: [
      {
        name: "Data Loggers",
        items: [
          { name: "Hawk", type: "logger", note: "Battery-powered 4G sewer logger", image: img("hawk.png"), href: "products/hawk.html", docs: [{ label: "Datasheet", href: localDoc("eds-hawk-datasheet.pdf") }, { label: "Brochure", href: localDoc("eds-hawk-brochure.pdf") }] },
          { name: "Metalog 4G", type: "logger", note: "4G logger for 4 to 20 mA and Modbus instruments", image: img("metalog-4g.png"), href: "products/metalog-4g.html", docs: [{ label: "Datasheet", href: localDoc("eds-metalog-4g-datasheet.pdf") }, { label: "Brochure", href: localDoc("eds-metalog-4g-brochure.pdf") }] },
          { name: "iLab Sonde", type: "quality", note: "Multi-parameter handheld", image: img("ilab-and-sensor.jpg") },
          { name: "EPM-2", type: "logger", note: "Portable 4G pressure logger", image: img("epm-2.png") },
          { name: "EMS-003", type: "logger", note: "Dual-channel logger", image: img("003d.jpg") },
          { name: "EMS-050D", type: "logger", note: "Multi-channel logger", image: img("050d.jpg") },
          { name: "Pump Station Manager", type: "logger", note: "PSM, the EDS flagship since 1991", image: img("psm.jpg") },
        ],
      },
      {
        name: "Sensors",
        items: [
          { name: "EVO AV", type: "flow", note: "Area velocity sewer flow sensor", image: img("evo-av.png"), href: "products/evo-av.html", docs: [{ label: "Datasheet", href: localDoc("eds-evo-av-datasheet.pdf") }, { label: "Brochure", href: localDoc("eds-evo-av-brochure.pdf") }] },
          { name: "E-Flow 3", type: "flow", note: "Dual-mode sewer flow meter", image: img("e-flow-3.png"), href: "products/e-flow-3.html", docs: [{ label: "Datasheet", href: localDoc("eds-e-flow-3-datasheet.pdf") }, { label: "Brochure", href: localDoc("eds-e-flow-3-brochure.pdf") }] },
          { name: "iLab 901", type: "quality", note: "Multi-parameter water quality sonde", image: img("ilab-901.png"), href: "products/ilab-901.html", docs: [{ label: "Datasheet", href: localDoc("eds-ilab-901-datasheet.pdf") }] },
          { name: "Sensor Fort", type: "quality", note: "Sensor mount for 150 to 350 mm gravity sewers, installed from the lid", image: img("sensor-fort.jpg"), href: "products/sensor-fort.html", docs: [{ label: "Datasheet", href: localDoc("eds-sensor-fort-datasheet.pdf") }, { label: "Brochure", href: localDoc("eds-sensor-fort-brochure.pdf") }] },
          { name: "ULS-B", type: "level", note: "Split type ultrasonic level transmitter, to 15 m", image: img("uls-b.png"), href: "products/uls-b.html", docs: [{ label: "Datasheet", href: localDoc("eds-uls-b-datasheet.pdf") }] },
          { name: "Rugged Ultrasonic", type: "level", note: "Compact ultrasonic level sensor, to 30 m", image: img("rugged-ultrasonic.png"), href: "products/rugged-ultrasonic.html", docs: [{ label: "Datasheet", href: localDoc("eds-rugged-ultrasonic-datasheet.pdf") }] },
          { name: "EC", type: "quality", note: "Electro-conductivity sensor", image: img("cos41.jpg") },
          { name: "pH", type: "quality", note: "pH sensor", image: img("eds-ph-sensor.jpg") },
          { name: "Turbidity", type: "quality", note: "Turbidity sensor", image: img("turbidity-sensor.jpg") },
        ],
      },
    ],
  },
  {
    slug: "detectronic",
    name: "Detectronic",
    title: "Detectronic",
    pageTitle: "Detectronic Flow Meters & Level Monitors in Australia | EDS",
    icon: "radar",
    tag: "Sewer and wastewater network monitoring",
    // the same in fewer words, for the home page's list of ranges
    tagShort: "Sewer and wastewater monitoring",
    summary: "Ultrasonic flow, level and water quality instruments engineered for sewer networks.",
    description: "Detectronic ultrasonic flow, level and water quality instruments for sewer networks, including the MSFM and LIDoTT, supplied and installed by EDS.",
    logo: img("detectronic-logocolour.png"),
    cover: img("detectronic-msfm-s2-lidott.png"),
    coverName: "MSFM flow meter and LIDoTT level sensor",
    intro: [
      "Detectronic specialises in sewer and wastewater network monitoring: measuring, recording, reporting and reacting to depth and flow.",
      "It designs and makes ultrasonic flow, level and water quality instruments for sewers, wastewater systems and trade waste.",
      "Its flow meters support early flood detection, I&I assessment, combined sewer overflow (CSO) monitoring and smart sewer networks, in short studies and long-term programs.",
      "We supply and install Detectronic instruments across Australia and run them in our own fleet, so the advice comes from people who install them.",
    ],
    field: [
      { photo: "msfm-sensor-flow", alt: "An MSFM area velocity sensor on its band at the bottom of an incoming sewer line, its yellow cable running out through the flow", caption: "An MSFM sensor installed by EDS at the bottom of an incoming line, measuring depth and velocity.", pos: "50% 45%" },
      { photo: "lidott-sensor-chamber", alt: "A LIDoTT Sensor on a stainless bracket in a concrete chamber, looking down at the channel below", caption: "A LIDoTT Sensor on its bracket in a chamber, measuring the level from above. Photo: Detectronic.", pos: "50% 40%" },
    ],
    blocks: [
      {
        heading: "Across the Range",
        lede: "Every instrument here is ATEX and IECEx certified for Zone 0, the most hazardous classification, and built for the sewer.",
        items: [
          ["MSFM S2.5T flow meter", "Velocity 0.03 to 4.00 m/s and depth to 3.5 m, logging every 1 to 60 minutes. More than 15 weeks on one battery at 2-minute logging. Can pulse a sampler for flow-proportional sampling."],
          ["LIDoTT Sensor", "Ultrasonic level to 1.5 m, accurate to ± 2 mm. Switches to pressure, up to 10 m, when the chamber surcharges."],
          ["LIDoTT R", "Radar level to 7 m, accurate to ± 5 mm, with pressure to 10 m: up to 17 m in total with zero deadband."],
          ["LIDoTT Smart logger", "Logs every 2 to 15 minutes and reports every 5 minutes to 24 hours over 4G LTE-M1 or NB-IoT. Battery life of up to seven years."],
          ["Alarm2", "Radar level from 0 to 20 m with no deadband. High and low, rate of change and profile alarms. Typical battery life of five years or more."],
          ["LIDoTT Alarm", "Sensor, battery, modem and antenna in one device, measuring to 8.4 m with three alarm states."],
        ],
      },
    ],
    groups: [
      {
        name: "Flow, Level and Logging",
        items: [
          { name: "MSFM S2.5T", type: "flow", note: "Rugged 4G area velocity flow meter", image: img("s2.5-04-small-766x1024.png"), href: "products/msfm-s2-5t.html", docs: [{ label: "Datasheet", href: localDoc("detectronic-msfm-s2-5t-datasheet.pdf") }, { label: "Manual", href: localDoc("detectronic-msfm-s2-5t-manual.pdf") }] },
          { name: "LIDoTT Smart", type: "level", note: "LIDoTT Sensor and Smart logger: a long-life, rugged, patented 4G level monitor", image: img("dete01-01.24-600x452.png"), docs: [{ label: "LIDoTT Sensor datasheet", href: localDoc("detectronic-lidott-sensor-datasheet.pdf") }] },
          { name: "LIDoTT Alarm", type: "level", note: "Self-contained level measurement and alarm device", image: img("lidott-alarm-3.png"), href: "products/lidott-alarm.html", docs: [{ label: "Datasheet", href: localDoc("detectronic-lidott-alarm-datasheet.pdf") }] },
          { name: "Alarm2", type: "level", note: "All-in-one radar level monitor with alarms, up to 20 m, LoRaWAN or 4G", image: img("detectronic-alarm2.png"), href: "products/alarm2.html", docs: [{ label: "Datasheet", href: localDoc("detectronic-alarm2-datasheet.pdf") }, { label: "4G manual", href: localDoc("detectronic-alarm2-4g-manual.pdf") }] },
          { name: "LIDoTT R", type: "level", note: "High-precision radar and pressure sensor for continuous monitoring", image: img("lidott-sensor-r-1.png"), docs: [{ label: "Datasheet", href: localDoc("detectronic-lidott-r-datasheet.pdf") }] },
          { name: "2 Channel Data Logger", type: "logger", note: "GPRS logger for pulse output water meters, with optional pressure to 200 m and alarms on each channel", image: img("new-2-channel-logger-1001x1024.jpg"), docs: [{ label: "Datasheet", href: localDoc("detectronic-msfm-gprs-2-channel-data-logger-datasheet.pdf") }] },
        ],
      },
    ],
  },
  {
    slug: "ori",
    name: "ORI",
    title: "ORI Samplers",
    pageTitle: "ORI ATEX & IECEx Certified Samplers in Australia | EDS",
    icon: "flask-conical",
    tag: "ATEX and IECEx certified sampling",
    summary: "Rugged mobile and stationary samplers from the maker recognised as the world leader in certified sampling systems.",
    description: "ORI mobile and stationary samplers from the maker recognised as the world leader in ATEX and IECEx certified sampling, brought to Australia by EDS.",
    logo: img("ori-logo.png"),
    intro: [
      "EDS represents ORI in Australia. Over a long partnership, we've put its rugged, reliable samplers to work in the field.",
      "ORI has made sampling, measuring and laboratory equipment for over 60 years. Still 100% family owned, it's recognised as the world's leading maker of ATEX and IECEx certified sampling systems.",
      "ORI samplers come with one of two controls: BASIC, for simple programs, or NEMO, which adds logging, telemetry and control.",
    ],
    field: [
      { photo: "ori-sampler-manhole", alt: "An ORI AquaSamp Mini sampler standing beside an open manhole, with its suction hose and strainer held over the shaft on a yellow pole", caption: "An AquaSamp Mini set up beside a manhole, its strainer going down into the flow. Photo: ORI.", pos: "50% 96%" },
      { photo: "ori-display-manhole", alt: "An ORI handheld display lying on a manhole cover, its cable tied off and running down into the shaft", caption: "An ORI display on a manhole cover, cabled to the instrument below. Photo: ORI.", pos: "50% 40%" },
    ],
    blocks: [
      {
        heading: "Choosing an ORI Sampler",
        items: [
          ["NEMO 1 M", "Approved under ATEX and IECEx for Zones 1 and 2. Up to 10 digital and 2 analogue sensors such as pH, conductivity, oxygen and level, 8 GB of memory and an optional LTE modem. Peristaltic (PP), vacuum (V) and hybrid (H) pumps."],
          ["AquaSamp Mini", "Spot and timed sampling with 6 m suction lift and up to 144 samples per charge, at 4.1 kg with its battery. IP65, with an ATEX version available."],
          ["PumpModul", "Event-triggered: started by a contact such as a push-button, an RS485 command or an ORI Mlog logger. ATEX approved for Zone 1, or as a standard version."],
          ["BASIC mobil", "Battery-powered mobile samplers for hazardous Zones 1 and 2, with a version that actively cools 35 litres of sample."],
        ],
      },
    ],
    groups: [
      {
        name: "Mobile Samplers",
        items: [
          { name: "AquaSamp Mini", type: "sampling", note: "Portable sampler, up to 144 samples per charge", image: img("aquasamp-mini-teaser.png"), docs: [{ label: "Brochure", href: localDoc("ori-aquasamp-mini-brochure.pdf") }] },
          // One datasheet covers all three NEMO 1 M versions.
          { name: "NEMO 1 MH", type: "sampling", note: "ATEX Zone 1 mobile sampler, hybrid pump", image: img("nemo-1-mh.png"), docs: [{ label: "Datasheet", href: localDoc("ori-nemo-1-m-datasheet.pdf") }] },
          { name: "NEMO 1 M PP", type: "sampling", note: "ATEX Zone 1 mobile sampler, peristaltic pump", image: img("csm-nemo1-m-pp-6a7052503d.png"), docs: [{ label: "Datasheet", href: localDoc("ori-nemo-1-m-datasheet.pdf") }] },
          { name: "NEMO 1 M V", type: "sampling", note: "ATEX Zone 1 mobile sampler, vacuum pump", image: img("csm-nemo1-m-vac-6a5f2d98ac.png"), docs: [{ label: "Datasheet", href: localDoc("ori-nemo-1-m-datasheet.pdf") }] },
          { name: "BASIC mobil", type: "sampling", note: "Battery-powered sampler for hazardous zones", image: img("basic-mobil.png") },
        ],
      },
      {
        name: "Measuring Technology",
        items: [
          { name: "Mlog", type: "logger", note: "Multitool logger", image: img("mlog-multitool-logger-gps-01.jpg") },
          { name: "Mlog Z2", type: "logger", note: "ATEX and IECEx", image: img("atex-mlog.jpg") },
          { name: "iLink", type: "software", note: "1-wire Bluetooth", image: img("ilink.jpg") },
          { name: "X-zone Com", type: "gas", note: "Gas monitoring", image: img("x-zone-com.jpg") },
          { name: "Optical", type: "quality", note: "Optical sensors", image: img("ori-optical.png") },
        ],
      },
    ],
    docs: [{ label: "ORI water analytics catalogue", href: localDoc("ori-water-analytics-catalogue.pdf") }, { label: "PumpModul datasheet", href: localDoc("ori-pumpmodul-datasheet.pdf"), pageOnly: true }],
  },
  {
    slug: "hach-flow",
    name: "Hach Flow",
    title: "Hach Flow",
    pageTitle: "Hach Flow Meters, Loggers & Sensors in Australia | EDS",
    icon: "gauge",
    tag: "Open channel flow measurement",
    summary: "Loggers and sensors from Hach, including the Sigma and Marsh-McBirney legacy lines.",
    description: "Hach flow loggers and sensors, including the FL900, FL1500, Flo-Dar and the Sigma and Marsh-McBirney lines. Supplied by EDS since the 1990s.",
    intro: [
      "Hach Flow, with its legacy brands Sigma and Marsh-McBirney, has a long record of innovation and accuracy in open channel flow measurement. We've supplied the range since the Marsh-McBirney days in the 1990s.",
      "Hach meters collect flow data and get it to you reliably, for fixed, portable, permanent or temporary use. Sensors range from non-contact types above the flow, which limit fouling, to rugged submerged AV sensors.",
    ],
    field: [
      { photo: "flodar-manhole", alt: "A Flo-Dar sensor on its frame at the top of a sewer channel, seen from the manhole opening, with the flow running beneath it", caption: "A Flo-Dar on an EDS-monitored site: radar velocity and ultrasonic level, from above the flow.", pos: "50% 55%" },
      { photo: "flo-station-cabinet", alt: "An open stainless site cabinet under a solar panel frame, with a Flo-Station logger, its power supply and a telemetry unit inside", caption: "A Flo-Station in its site cabinet, with power and telemetry, on the same program.", pos: "50% 40%" },
    ],
    blocks: [
      {
        heading: "Choosing a Hach System",
        lede: "Based on Hach's own selection guide. We can help you match the system to the site.",
        items: [
          ["Non-contact", "A flow logger with the Flo-Dar sensor: radar velocity and ultrasonic level from above the flow. Hach's most versatile option, it limits fouling and avoids confined space entry after installation."],
          ["Submerged area velocity", "Doppler velocity and pressure level from a sensor in the flow, for a wide range of conditions. The Flo-Tote 3 suits very clean water and low velocities or levels."],
          ["Ultrasonic level", "Down-looking sensors for flumes and weirs, and an in-pipe sensor that removes the ultrasonic deadband in near full pipes."],
          ["Redundant level", "A submerged AV sensor with an in-pipe ultrasonic sensor, for billing and overflow monitoring."],
          ["Permanent power", "The Flo-Station with Flo-Dar, with four 4–20 mA outputs to SCADA, or a Sigma 950 with a submerged AV sensor."],
          ["Process control and spot checks", "The SC200 controller takes one or two ultrasonic sensors and has a weir and flume library. The FH950 handheld meter covers spot checks and stream gauging."],
        ],
      },
    ],
    groups: [
      {
        name: "Loggers",
        items: [
          { name: "FL1500 Logger", type: "flow", image: img("landing-fl1500-2.jpg"), docs: [{ label: "FSDATA Desktop 32-bit", href: localDoc("hach-flow-fsdata-desktop-32bit.zip") }, { label: "FSDATA Desktop 64-bit", href: localDoc("hach-flow-fsdata-desktop-64bit.zip") }] },
          { name: "FH950 Velocity Meter", type: "flow", note: "Handheld meter for spot checks and stream gauging", image: img("hach-fh950.jpg") },
          { name: "FL900 Portable", type: "flow", note: "Flow logger at the core of most Hach systems", image: img("landing-fl900-2.jpg") },
          { name: "SC200 Controller", type: "flow", note: "Controller for ultrasonic level and process control", image: img("landing-sc200.jpg") },
          { name: "Flo-Station", type: "flow", note: "Mains-powered flow monitor for Flo-Dar", image: img("landing-flo-station.jpg") },
        ],
      },
      {
        name: "Sensors",
        items: [
          { name: "Flo-Dar", type: "flow", note: "Non-contact radar velocity and ultrasonic level", image: img("flo-dar.jpg") },
          { name: "Sub AV Sensor", type: "flow", note: "Submerged Doppler velocity and pressure level", image: img("landing-sigma-av.jpg") },
          { name: "Flo-Tote 3", type: "flow", note: "Submerged AV for clean water and low flows", image: img("landing-flo-tote.jpg") },
          { name: "AV Flow Sensor with Bubbler", type: "flow", note: "Submerged AV with bubbler level", image: img("landing-sigma-av-bubbler.jpg") },
          { name: "Ultrasonic Sensors", type: "flow", note: "Non-contact level for flumes, weirs and pipes", image: img("landing-sigma-ultrasonic.jpg") },
        ],
      },
    ],
    docs: [{ label: "Hach Flow selection guide", href: localDoc("hach-flow-selection-guide.pdf") }],
  },
  {
    slug: "beadedstream",
    name: "Beadedstream",
    title: "Beadedstream",
    pageTitle: "Beadedstream Temperature Loggers in Australia | EDS",
    icon: "thermometer",
    tag: "Temperature data logging",
    summary: "Temperature loggers, thermistor strings and cloud data, proven in the extremes of Alaska.",
    description: "Beadedstream temperature loggers, thermistor strings and cloud data, proven in Alaska. EDS lays the cables in sewers to find where groundwater gets in.",
    logo: img("logo-dark.png"),
    intro: [
      "We represent Beadedstream, whose loggers, sensors and data systems measure air, soil and water temperature in the toughest places.",
      "Its reputation for reliability was earned in the extremes of Alaska, on research, industrial and remote sites.",
      "In sewers, we lay Beadedstream cables alongside flow meters to find where groundwater gets in.",
    ],
    field: [
      { photo: "temperature-string-river", alt: "A temperature string on a post on a river bank, with its logger and a radiation shield fixed to the post", caption: "A temperature string and logger on a river bank. Photo: Beadedstream.", pos: "50% 50%" },
      { photo: "d605-logger-post", alt: "A Beadedstream D605 data logger clamped to a post outdoors", caption: "The D605 logger, clamped to its post in the field. Photo: Beadedstream." },
    ],
    blocks: [
      {
        heading: "The Range at a Glance",
        items: [
          ["Digital Temperature Cable", "Made to length, up to 750 m with up to 125 sensors, accurate to ± 0.1 °C between −10 and 30 °C. IP68, rated to 3.5 MPa fluid pressure."],
          ["D605 logger", "Two-way Iridium satellite, pole to pole. Four cable ports for up to 500 sensors, and more than six months on battery without sun when reporting daily."],
          ["MLink", "Moulded in line with the cable at the factory, it converts temperature readings to Modbus or JSON over RS-485 for other loggers and SCADA."],
          ["Spot Logger", "A battery-powered logger with a D-size lithium battery you can replace. Swipe a magnet to check its status."],
        ],
      },
    ],
    groups: [
      {
        name: "Product Range",
        items: [
          { name: "D605", type: "temperature", note: "Satellite logger for temperature cables", image: img("front-view-of-beadedstream-d605-temperature-data-logger-without-antenna.png"), docs: [{ label: "Datasheet", href: localDoc("beadedstream-d605-datasheet.pdf") }] },
          { name: "Spot Logger", type: "temperature", note: "Battery-powered temperature logger", image: img("spot-logger-side-view-with-raymo-connector.png"), docs: [{ label: "Battery install and replacement guide", href: localDoc("beadedstream-spot-logger-battery-guide.pdf") }] },
          { name: "Digital Temperature Cable", type: "temperature", note: "Thermistor string with up to 125 sensors on one cable", image: img("standard-dtc-bar-code-144-1.jpg"), docs: [{ label: "Spec sheet", href: localDoc("beadedstream-digital-temperature-cable-spec-sheet.pdf") }, { label: "EDS white paper", href: localDoc("eds-white-paper-thermistor-strings.pdf") }] },
          { name: "MLink", type: "software", note: "Temperature cables to Modbus or JSON", image: img("beadedstream-mlink-temperature-data-logger-connector.png"), docs: [{ label: "Spec sheet", href: localDoc("beadedstream-mlink-spec-sheet.pdf") }] },
          { name: "Capture Mobile App", type: "software", note: "Mobile app for Beadedstream loggers", image: img("beadedstream-capture-ios-app-1.png") },
          { name: "Beadedcloud Data", type: "software", note: "Cloud data for Beadedstream loggers", image: img("beadedcloud-dashboard-in-all-devices-1.png") },
        ],
      },
    ],
  },
  {
    slug: "microlevel",
    name: "MicroLevel",
    title: "MicroLevel Samplers",
    pageTitle: "MicroLevel Composite Samplers in Australia | EDS",
    icon: "test-tubes",
    tag: "Composite samplers",
    summary: "Portable, permanent and refrigerated composite samplers for wastewater and process liquids.",
    description: "MicroLevel MICROSAMPLER composite samplers: the portable 10P, fixed 10B and refrigerated 10R, for wastewater, drains, manholes and process liquids.",
    intro: [
      "The MicroLevel MICROSAMPLER range takes composite samples from wastewater, factory drains and manholes, water channels and any liquid that needs testing.",
      "The portable 10P goes where you need it. The fixed 10B suits industrial wastewater, manholes, streams and channels. The refrigerated 10R keeps samples cool until collection.",
      "We supply MicroLevel alongside ORI, and we're happy to advise on what suits your site.",
    ],
    groups: [
      {
        name: "MICROSAMPLER Range",
        items: [
          { name: "MICROSAMPLER 10P", type: "sampling", note: "Portable composite sampler for wastewater, factory drains, manholes and water channels", image: img("6d2b2a76351a2d8f5edefdcc12c5ea49.png") },
          { name: "MICROSAMPLER 10B", type: "sampling", note: "Fixed composite sampling unit for industrial wastewater, manholes, streams and channels", image: img("0d15002ac7d0c03f9837eecc2143e2ce.png") },
          { name: "MICROSAMPLER 10R", type: "sampling", note: "Stationary refrigerated composite sampling unit", image: img("4830446c6b2ce4c663ab9e4c3a0b1c51.png") },
        ],
      },
    ],
  },
  {
    slug: "aquamonitrix",
    name: "Aquamonitrix",
    title: "Aquamonitrix",
    pageTitle: "Aquamonitrix Nitrate & Nitrite Analyser | EDS",
    icon: "flask-round",
    tag: "Nitrate and nitrite analyser",
    summary: "Real-time nitrate and nitrite measurement with laboratory accuracy in the field.",
    description: "Aquamonitrix measures nitrate and nitrite in the field in real time, with laboratory accuracy, and handles wastewater without sample pre-treatment.",
    logo: img("aquamonitrix-logo.png"),
    intro: [
      "Aquamonitrix brings laboratory accuracy for nitrate and nitrite into the field. It measures raw, process and effluent water in real time, and sends results straight to your SCADA or telemetry and to its own Datamonitrix platform.",
      "Its calibration stays stable over long deployments, with little need for intervention. It can be running within a couple of hours, and it's easy to operate and service, which keeps costs low.",
      "It measures nitrate and nitrite from one sample. It's portable, and its built-in sample system handles wastewater with no pre-treatment or costly add-ons.",
    ],
    field: [
      { photo: "nitrate-analyser-river", alt: "The Aquamonitrix analyser cabinet on a timber stand beside a river, with sample troughs and a laptop on the bench and a stone bridge behind", caption: "Aquamonitrix measuring nitrate and nitrite beside a river. Photo: Aquamonitrix.", pos: "60% 50%" },
      { photo: "nitrate-analyser-kiosk", alt: "A portable Aquamonitrix analyser inside an open green kiosk on an estuary wall", caption: "A portable analyser in a kiosk on an estuary wall. Photo: Aquamonitrix.", pos: "40% 50%" },
    ],
    blocks: [
      {
        heading: "Performance",
        items: [
          ["Nitrate", "Up to 500 ppm as NO₃, with a detection limit of 1.5 ppm as NO₃ (0.34 ppm as N)."],
          ["Nitrite", "Up to 100 ppm as NO₂, with a detection limit of 0.25 ppm as NO₂ (0.08 ppm as N)."],
          ["Method", "Ion chromatography with optical detection, measuring as often as every 15 minutes."],
          ["Service interval", "More than 600 sampling runs between services: over three months at six samples a day."],
          ["Integration", "Modbus over RS232 or RS485 to SCADA and telemetry, in an IP65 enclosure weighing 12 kg."],
        ],
      },
    ],
    groups: [
      {
        name: "The Analyser",
        items: [
          { name: "Aquamonitrix", type: "quality", note: "Nitrate and nitrite, rugged and portable", image: img("aquamonitrix-analyser.jpg"), docs: [{ label: "Performance datasheet", href: localDoc("aquamonitrix-performance-datasheet.pdf") }] },
        ],
      },
    ],
  },
  {
    slug: "dynaflox",
    name: "Dynaflox",
    title: "Dynaflox",
    pageTitle: "Dynaflox Ultrasonic Water & Flow Meters | EDS",
    icon: "audio-waveform",
    tag: "Ultrasonic water and flow meters",
    summary: "Ultrasonic water meters and flow meters to ISO and AWWA standards.",
    description: "Dynaflox ultrasonic water meters and flow meters, made to ISO and AWWA standards. EDS supplies, installs and calibrates them for full pipe flow.",
    intro: [
      "Dynaflox (formerly Dynameters) has made ultrasonic water and flow meters since 1998.",
      "Its meters are made to ISO and AWWA standards and carry the CE mark. Its quality system is certified to ISO 9001:2008 and ISO 14001, and every meter is individually tested and inspected.",
      "We supply, install and calibrate Dynaflox meters for full pipes, from plant inlets to trade waste discharge.",
    ],
    groups: [
      {
        name: "Select Your Technology",
        items: [
          { name: "UltraD", type: "flow", image: img("i-ultrad.jpg") },
          { name: "Ultra F", type: "flow", image: img("ultrasonicbulk-2.jpg") },
          { name: "Insertion Flow Meter", type: "flow", image: img("hot-tapped.png") },
          { name: "3 in 1", type: "flow", image: img("p-3in1-bulk1.jpg") },
          { name: "UltraD Small", type: "flow", image: img("ultrad-small-1.png") },
          { name: "Clamp-on Flow Meter", type: "flow", note: "Ultrasonic, for full pipe flow", image: img("i-doppler-clamp.jpg") },
        ],
      },
    ],
  },
];

// What each product measures or does. Every product above carries one `type`,
// which drives the instrument finder on the products page and search.
export const productTypes = [
  { id: "flow", label: "Flow", icon: "waves" },
  { id: "level", label: "Level", icon: "ruler" },
  { id: "quality", label: "Water quality", icon: "droplet" },
  { id: "sampling", label: "Sampling", icon: "test-tubes" },
  { id: "logger", label: "Data loggers", icon: "hard-drive" },
  { id: "temperature", label: "Temperature", icon: "thermometer" },
  { id: "software", label: "Connectivity and apps", icon: "smartphone" },
  { id: "gas", label: "Gas detection", icon: "wind" },
];

// The illustrations drawn by diagrams.mjs, each on the page that names it
// with `diagram`. They show how a method works, not a real site, and every
// caption says so. `labels` are the words in the drawing (kept short: they
// grow a step on phones), `alt` describes the whole drawing for screen
// readers, and two-panel drawings take `panels` and a `legend`.
export const diagrams = {
  wqstation: {
    alt: "Illustration of a water quality station on a riverbank, in section. A multi-parameter sonde sits under the surface in a slotted guard pipe fixed down the bank, measuring pH, EC, turbidity and dissolved oxygen. Its cable runs up the bank to a cabinet on a post with a solar panel and an antenna, which sends the readings to EDS FlowSense or your own SCADA.",
    caption: "One sonde in a river measures several parameters at once, and its readings go straight to EDS FlowSense or your own SCADA.",
    labels: { data: "To EDS FlowSense or your SCADA", sensors: ["pH", "EC", "Turbidity", "Dissolved oxygen"], more: "Up to seven at once" },
  },
  connect: {
    alt: "Illustration of data flowing out of EDS FlowSense. Flow meters and loggers at a manhole and a pump station send their readings over 4G to EDS FlowSense. From there, four one-way links carry the data out to your SCADA, historian and reporting tools: scheduled files, MQTT, the read API and webhooks. There's no control path back into your systems.",
    caption: "Readings arrive over 4G, and validated data flows one way out of EDS FlowSense to the tools your teams already use.",
    labels: { platform: "EDS FlowSense", g4: "4G", links: ["Scheduled files", "MQTT", "Read API", "Webhooks"], none: ["No control", "path back"], yours: ["Your SCADA, historian", "and reporting tools"], sites: "Flow meters and loggers" },
  },
  thermal: {
    alt: "Illustration of a sewer in section between two manholes. A thermistor string runs along the invert from a logger, and a flow meter sits at the downstream manhole. Groundwater seeps in through a cracked joint, and a chart beneath shows the temperature along the pipe changing at the sensors nearest the crack.",
    caption: "A thermistor string along the pipe and a flow meter downstream. The temperature changes at the sensors nearest the defect.",
    labels: { groundwater: "Groundwater", defect: "Defect", string: "Thermistor string", logger: "Logger", meter: "Flow meter", chart: "Temperature along the pipe", change: ["The sensors nearest", "the defect change"] },
  },
  wetwell: {
    alt: "Illustration of a sewage pump station in section. Sewage arrives from the network into the wet well, two pumps at the bottom lift it into the rising main, and the level rises and falls between the start and stop levels, below the surcharge and overflow levels. A LIDoTT R at the top of the well reads the level, the pump run signals go to the Pump Station Manager in a cabinet at the surface, and its readings go on to SCADA and EDS FlowSense.",
    caption: "Level from a LIDoTT R and pump runs from the Pump Station Manager, sent in real time to SCADA and EDS FlowSense.",
    labels: { overflow: "Overflow", surcharge: "Surcharge", start: "Start", stop: "Stop", main: "Rising main", radar: ["LIDoTT R", "Radar and pressure"], inlet: "From the network", pumps: "Pump run signals", manager: "Pump Station Manager", data: "To SCADA and EDS FlowSense" },
  },
  hawk: {
    alt: "Illustration of a Hawk logger in a sewer manhole, in section. The Hawk hangs from its stainless wall bracket inside the shaft, below the lid. Its RS485 cable runs down the shaft wall to an E-Flow 3 at the crown of the pipe, whose radar beams reach the flow below. The Hawk reports over 4G LTE through the lid, and keeps logging if the chamber surcharges. There is nothing at the surface.",
    caption: "The Hawk in the manhole, reading an E-Flow 3 over RS485 and reporting over 4G.",
    labels: {
      hawk: ["Hawk", "On its wall bracket"],
      cable: "RS485",
      sensor: "E-Flow 3",
      data: "4G LTE to FlowSense and your systems",
      surcharge: ["Surcharge", "IP68, still logging"],
      surface: "Nothing at the surface",
      flow: "Flow",
    },
  },
  alarm2: {
    alt: "Illustration of an Alarm2 in a chamber, in section. The unit is fixed under the cover, looking straight down, and its radar beam reaches the water surface below. A high alarm level is dashed across the chamber above the water and a low alarm level below it. A cable runs from the unit to its external antenna under the cover, which sends levels and alarms over LoRaWAN or 4G.",
    caption: "Alarm2 reads the level by radar from above and alarms on high and low set-points.",
    labels: {
      unit: ["Alarm2", "All in one"],
      radar: ["Radar, up to 20 m", "No deadband"],
      high: "High alarm",
      low: "Low alarm",
      data: ["LoRaWAN or 4G", "to your monitoring platform"],
    },
  },
  msfm: {
    alt: "Illustration of an MSFM S2.5T flow meter in a sewer manhole, in section. The meter, in its yellow protection frame, is fixed to the step irons high in the shaft. Its two sensor cables run down the shaft wall and along the bottom of the incoming pipe to an area velocity sensor on a stainless ring, facing upstream, whose ultrasonic beam reaches up into the flow. The meter sends its readings over the mobile network through the lid, and is sealed to IP68 if the manhole surcharges.",
    caption: "The MSFM S2.5T high in the manhole, its sensor on a ring at the bottom of the pipe.",
    labels: {
      unit: ["MSFM S2.5T", "On the step irons"],
      cables: "Sensor cables",
      sensor: ["Area velocity sensor", "On a stainless ring"],
      surcharge: ["Surcharge", "Sealed to IP68"],
      data: "4G LTE",
      flow: "Flow",
    },
  },
  uls: {
    alt: "Illustration of a wet well in section, with sewage falling in from the network. The ULS-B probe hangs from a stainless bracket on the well wall, looking straight down, and its ultrasonic beam reaches the water below. A shaded band under the probe face is the blind zone, and the highest level is marked at its foot. The level is marked from the floor of the well to the surface. The probe cable runs under the slab and through a conduit to the transmitter on a post at the surface, whose 4 to 20 mA, RS485 and relay outputs go on to a PLC, SCADA or logger.",
    caption: "The probe reads the level from above, and the transmitter shows it and sends it on.",
    labels: {
      probe: ["ULS-B probe", "IP68"],
      blind: "Blind zone",
      high: "Highest level",
      level: "Level",
      tx: ["Transmitter", "Display and keypad"],
      inflow: "Inflow",
      out: ["4 to 20 mA, RS485 and relays", "To your PLC, SCADA or logger"],
    },
  },
  rugged: {
    alt: "Illustration of a narrow well in section, with sewage falling in from the network. The Rugged Ultrasonic Level Sensor is clamped to a stainless bracket plate in the middle of the well, looking straight down, and its narrow ultrasonic beam reaches the water clear of the walls. A thin shaded band under the sensor face is the blind zone, and the highest level is marked at its foot. The level is marked from the floor of the well to the surface. The sensor cable runs under the slab and through a conduit to a logger kiosk with an antenna, beside a solar panel on a pole.",
    caption: "The narrow beam reaches the water clear of the walls.",
    labels: {
      probe: ["Rugged Ultrasonic", "M60 body"],
      blind: "Blind zone",
      high: "Highest level",
      beam: "Beam under 12°",
      level: "Level",
      logger: ["Logger or RTU", "On solar power"],
      inflow: "Inflow",
    },
  },
  tradewaste: {
    alt: "Illustration of a trade waste discharge point. A drain runs from an industrial site to a sampling pit on its way to the sewer. In the pit a flow sensor sits on the invert and a quality probe hangs in the flow; beside it a sampler draws through a hose, and a logger with an antenna sends the readings on for reporting.",
    caption: "Flow, sampling and quality at one discharge point, with a logger sending the readings on for reporting.",
    labels: { site: "Your site", sewer: "To the sewer", data: "Data and reporting", sampling: "Sampling", quality: "Quality", flow: "Flow" },
  },
  scatter: {
    alt: "Illustration of a scattergraph of depth against velocity. Most readings follow one curve, the site's usual relationship, while a group of later readings sits well above it, deeper for the same velocity.",
    caption: "A site's depth against its velocity. Readings that leave the usual relationship can point to a blockage, sediment or a structural defect, before anything fails outright.",
    labels: { velocity: "Velocity", depth: "Depth", usual: "The usual relationship", shift: ["A shift away from it", "can point to a blockage"] },
  },
  beforeafter: {
    alt: "Illustration of two hydrographs with comparable storms. Before the works, measured flow rises far above the dry weather flow pattern during and after the rain. After the works, it rises only a little above it.",
    caption: "What to look for: comparable storms before and after the works. If the works did their job, measured flow rises far less above dry weather flow.",
    panels: [["Before the works", ""], ["After the works", ""]],
    legend: [["rain", "Rainfall"], ["meas", "Measured flow"], ["dwf", "Dry weather flow"], ["band", "Inflow and infiltration"]],
  },
  sampling: {
    alt: "Illustration of one day's flow, with a storm in the afternoon, sampled two ways. Time-proportional sampling takes twelve samples evenly through the day. Flow-proportional sampling takes the same twelve, bunched where the flow is highest.",
    caption: "One day's flow, sampled two ways. Sampling in proportion to flow puts more samples where more water passed. Detectronic MSFM flow meters can pulse a sampler to do it.",
    panels: [["Time-proportional", "A sample at set intervals"], ["Flow-proportional", "A sample for every set volume of flow"]],
    legend: [["meas", "Flow"], ["sample", "A sample taken"]],
  },
  eflowModes: {
    alt: "Illustration of E-Flow 3 at the top of a sewer pipe beside a manhole, in two conditions. In normal flow the pipe is partly full. One radar beam reaches the surface upstream for velocity, another reaches straight down for depth, and arrows show the velocity through the depth and its mean. In surcharge the pipe is full and water has risen up the manhole. An ultrasonic beam reaches into the water for velocity, the pressure transducer reads depth, and the radar stands by.",
    caption: "E-Flow 3 at the top of the pipe, in normal flow and in surcharge.",
    panels: [
      ["Normal flow: non-contact radar", "Nothing touches the water", [[1, "radar", "24 GHz Doppler radar reads surface velocity, corrected to mean velocity through the depth"], [2, "radar", "120 GHz radar reads depth from above the flow"]]],
      ["Surcharge: Doppler ultrasonic and pressure", "Measuring through the full water column", [[3, "us", "Dual 1 MHz Doppler ultrasonic reads velocity from particles carried in the flow"], [4, "us", "Sealed 316 stainless pressure transducer reads depth, to 10 m of surcharge"]]],
    ],
    legend: [["radar", "Radar beam"], ["us", "Ultrasonic beam"], ["profile", "Velocity through the depth"], ["mean", "Mean velocity"]],
    labels: { surface: "Surface velocity", profile: "Velocity profile", mean: "Mean", flow: "Flow", above: "Free surface present", full: "Pipe full: radar stands by", head: ["Pressure", "head"] },
    three: {
      alts: [
        "Inside a concrete sewer in 3D, looking along the pipe in normal flow: E-Flow 3 on a stainless saddle at the top of the pipe, with the water running beneath it. One green radar beam reaches upstream to the moving water surface for velocity, another reaches straight down for depth.",
        "Under the water in the same sewer, surcharged: the pipe runs full and E-Flow 3 is submerged. Two blue ultrasonic beams reach upstream into the water from the nose of E-Flow 3, and rings spread from the pressure port beneath it. The radar stands by.",
      ],
      tags: { surface: "Surface velocity", depth: "Depth", flow: "Flow", standby: "Radar standing by", head: "Pressure head", manhole: "Manhole", logger: "Logger" },
      caption: "Inside a 600 mm sewer, above the water and then beneath it.",
    },
  },
  eflowObvert: {
    alt: "Illustration of two sewer pipes in section. In the first, a conventional flow sensor sits on the invert, with rag, grease and silt carried past it by the flow. In the second, E-Flow 3 sits at the obvert above the water, reading the surface by radar, while the same solids pass beneath it.",
    caption: "Where the sensor sits decides how often someone has to visit it.",
    panels: [
      ["A conventional sensor on the invert", "In the path of everything the sewer carries"],
      ["E-Flow 3 at the obvert", "Above the flow, and in the water only when the pipe runs full"],
    ],
    legend: [["solid", "Rag, grease and silt"], ["radar", "Radar beam"]],
    labels: { invert: "Sensor on the invert", fouled: ["Rag, grease and silt", "pass over it"], obvert: "E-Flow 3 at the obvert", clear: ["Solids pass beneath,", "with nothing to foul"], flow: "Flow" },
    three: {
      alts: [
        "An old brick sewer cut away in 3D, with a conventional flow sensor strapped to the bottom of the pipe. Strands of rag, lumps of grease and grit carried by the flow pass over it.",
        "The same brick sewer with E-Flow 3 at the top of the pipe. Its radar reads the moving surface, and the same rag, grease and grit pass beneath it, clear of the sensor.",
      ],
      tags: { invert: "Sensor on the invert", fouled: ["Rag, grease and silt", "pass over it"], obvert: "E-Flow 3 at the obvert", clear: ["Solids pass beneath,", "with nothing to foul"], flow: "Flow" },
      control: "How much the sewer carries",
      states: ["Everyday flow", "After rain"],
      caption: "The same solids pass both sensors. Where the sensor sits decides how often someone has to visit it. The two views turn together.",
    },
  },
  eflowProfile: {
    alt: "Illustration in two parts. Along the pipe, E-Flow 3's velocity radar reads the water surface, and arrows beneath the beam show velocity through the depth, fastest near the surface and slowing to nothing at the bed. A dashed line marks the mean, and the depth radar measures the depth. Across the pipe, the wetted area below the surface is shaded by velocity, lighter where the water moves faster, with the depth marked.",
    caption: "Mean velocity times wetted area is flow, worked out in the sensor itself.",
    panels: [
      ["Velocity: from the surface through the depth", "What the radar reads, and the mean it gives"],
      ["Area: from depth and the pipe profile", "The wetted cross-section, shaded by velocity"],
    ],
    sum: [["v̄", "Mean velocity", "Radar 2 % of reading, ultrasonic 1 %"], ["A", "Wetted area", "From depth, 0.2 % of full scale ± 1 mm"], ["Q", "Flow", "Computed in the sensor"]],
    legend: [["radar", "Radar beam"], ["profile", "Velocity through the depth"], ["mean", "Mean velocity"]],
    labels: { surface: ["Surface velocity, read across", "the 24 GHz radar footprint"], mean: ["Corrected through the depth", "to mean velocity"], depth: ["Depth by", "120 GHz radar"], flow: "Flow", area: "Wetted area A", key: ["Slower", "Faster"] },
    three: {
      alt: "A 600 mm pipe bedded on crushed rock and cut away in 3D, along its length and across its end, with E-Flow 3 at the top of it. A green radar beam reaches upstream to the moving water surface for velocity, and another reaches straight down for depth, which is marked from the surface to the bed. Right beneath the velocity beam, arrows in the water show the velocity through the depth, fastest a little below the surface and slowing to nothing at the bed, with the mean marked. Across the pipe, the wetted area is shaded by velocity, lighter where the water moves faster. The depth can be raised and lowered.",
      control: "Depth of flow",
      tags: { surface: "Surface velocity, 24 GHz radar", profile: "Velocity through the depth", mean: "Mean velocity", depth: "Depth, 120 GHz radar", area: "Wetted area", flow: "Flow", short: { surface: "Surface velocity", depth: "Depth" } },
      key: ["Slower", "Faster"],
      units: { v: "m/s", a: "m²", q: "L/s" },
      note: "Worked out for a 600 mm sewer.",
      caption: "Mean velocity times wetted area is flow, worked out in the sensor itself. Change the depth to see the area and the velocity follow.",
    },
  },
  eflowXray: {
    alt: "Illustration of E-Flow 3 seen through its housing as it hangs from the top of the pipe. It shows the stainless mounting bracket, the composite housing, the potted electronics, the radar windows with their beams reaching the water, the ultrasonic windows and pressure port on the nose, and the cable leaving towards the manhole. Numbered markers match the list beneath.",
    caption: "How E-Flow 3 is built, seen through its housing.",
    items: [
      ["Obvert mounting sheds debris.", "Fixed to the pipe crown on an EDS bracket, out of the flow path, so material can't build up on the sensor face."],
      ["Tough composite housing.", "Alloy and engineering plastic composite that resists corrosion, impact and water."],
      ["Fully potted, sealed for life.", "The electronics are fully potted and unaffected by temperature cycling."],
      ["316 stainless where it's wet.", "A sealed 316 stainless steel pressure transducer reads depth to 10 m of surcharge."],
      ["Sealed ultrasonic windows.", "Dual 1 MHz transducers sealed behind two round windows in the nose. Velocity is signed, so reverse flow shows up too."],
      ["Integral cable.", "Power and RS485 in one cable, sized to suit the manhole. Firmware updates run over it through an EDS logger."],
    ],
    three: {
      alt: "E-Flow 3 in 3D, hanging from a length of concrete pipe crown on its stainless bracket, with its cable leaving towards the manhole. Its housing can turn to clear glass to show the potted electronics, the radar modules behind the sloping face and in the dome, the two ultrasonic transducers behind the round windows, the stainless pressure transducer at the port and the cable cores. Numbered markers match the list beneath.",
      caption: "How E-Flow 3 is built, seen through its housing.",
      control: "Housing",
      modes: [["outside", "Outside"], ["inside", "Inside"]],
    },
  },
  eflowInstall: {
    alt: "Four illustrations of one manhole, each adding the next part. First, E-Flow 3 is fitted at the top of the pipe from the manhole opening. Second, its cable is clipped up the shaft wall. Third, the logger hangs near the top of the shaft and reports over 4G. Fourth, a tablet at the surface commissions it through the logger.",
    caption: "An E-Flow 3 installation, step by step, all from the surface.",
    steps: [
      ["Fit the sensor at the crown", "On an EDS bracket sized to the pipe, sensor face towards the incoming flow, from the manhole opening."],
      ["Run the cable up the shaft", "The integral cable is clipped to the shaft wall, its length specified to suit the manhole."],
      ["Hang the logger near the top", "The EDS logger powers and polls the sensor over RS485, and reports over 4G. Any RS485 device can take its place."],
      ["Commission from the surface", "Set up and verified with EMS-Flow through the logger, with no confined space entry."],
    ],
    three: {
      alt: "A street worksite in 3D, with the road, kerb and traffic cones above and the manhole and sewer cut away beneath. The system is installed in four steps from the road. E-Flow 3 is lowered through the opening on an install pole and slid into its bracket, already fitted at the top of the pipe, facing the incoming flow. Its cable is clipped up the shaft wall. The logger is lowered and hung near the top of the shaft and sends a 4G signal. With the cover back on, a tablet at the roadside commissions the sensor through the logger, and the radar starts measuring.",
      stepsLabel: "Installation steps",
      tags: {
        bracket: "Bracket at the crown", sensor: "E-Flow 3 slid into its bracket", pole: "Install pole", cable: "Cable clipped to the wall", logger: "EDS logger, 4G", tablet: "EMS-Flow", measuring: "Measuring",
        screen: { title: "EMS-Flow", device: "E-Flow 3", status: "Sensor OK", depth: "Depth", velocity: "Velocity", flow: "Flow" },
      },
      caption: "An E-Flow 3 installation, step by step, all from the surface. Pick a step, or let it play.",
    },
  },
  eflowCompare: {
    alt: "Illustration of one storm recorded by three kinds of flow meter. Each row shows the flow that actually passed as a dashed line, with the time the pipe ran full shaded. A non-contact radar alone records the flow until the pipe surcharges, then has a gap until the surface returns. A sensor on the invert records through the surcharge, though its reading can drift low if rag and grease build up on it. E-Flow 3 records the whole storm, by radar before and after the surcharge and by ultrasonic and pressure through it, with no gap.",
    caption: "How three kinds of flow meter can record the same storm. A record with a gap, or one that drifts, has to be corrected or discarded.",
    rows: [
      ["radar", "Non-contact radar alone", "A gap when the pipe runs full"],
      ["wetted", "Sensor on the invert", "Can drift if rag and grease build up"],
      ["eflow", "E-Flow 3", "The whole storm, with no gap"],
    ],
    gap: "No reading",
    legend: [["truth", "What actually flowed"], ["band", "Pipe running full"], ["recr", "Recorded by radar"], ["recu", "Recorded by ultrasonic and pressure"], ["recw", "Recorded by a sensor on the invert"]],
  },
  rainfall: {
    alt: "Illustration of a catchment in section during a storm. A tipping bucket rain gauge on a post records the rain, with a logger strapped to the post. Below ground, rain reaches the sewer two ways: quickly, straight in at a manhole, and slowly, through the groundwater and a cracked joint. A flow meter sits on the invert. A chart beneath shows the storm's rainfall above the flow: inflow arrives quickly, in a sharp peak soon after the rain, then infiltration builds slowly and lingers above dry weather flow.",
    caption: "A wet weather response read against the rain that caused it. Inflow arrives quickly. Infiltration builds slowly and lingers.",
    labels: { gauge: ["RIMCO 7499", "rain gauge"], groundwater: "Groundwater", inflow: "Inflow", infiltration: "Infiltration", meter: "Flow meter", flow: "Flow", rain: "Rainfall", fast: ["Inflow", "arrives quickly"], slow: ["Infiltration builds", "slowly and lingers"], measured: "Flow", dry: "Dry weather flow" },
  },
  fullpipe: {
    alt: "Illustration of three full pipes in long section, flow left to right. Magnetic: coils above and below the pipe set up a magnetic field across it, and seen end on, two electrodes in the pipe wall pick up the voltage a conductive liquid creates as it moves through the field. Ultrasonic transit time: two transducers strapped to the outside of the pipe time sound pulses across it, with the flow and against it. Ultrasonic Doppler: one transducer on the outside of the pipe sends sound into the liquid, and it bounces back off particles and bubbles.",
    caption: "Three ways to measure flow in a full pipe.",
    labels: { magnetic: "Magnetic", field: "Magnetic field", voltage: "Voltage", transit: "Ultrasonic transit time", with: "With the flow", against: "Against the flow", doppler: "Ultrasonic Doppler", bounce: ["Bounces sound off", "particles and bubbles"], flow: "Flow" },
  },
};

export const lidott = {
  title: "LIDoTT Alarm",
  tag: "Self-contained water level alarm",
  maker: "Detectronic",
  lede: "Self-contained water level measurement and alarm device.",
  image: img("lidott-alarm-3.png"),
  image2: img("lidott-alarm-interior-drawing-web.jpg"),
  datasheet: localDoc("detectronic-lidott-alarm-datasheet.pdf"),
  // Detectronic's drawing of the alarm in place. Not shown since 25 November
  // 2026: its own lettering says "2G fallback" (the alarm is 4G LTE) and the
  // demo above it shows the same thing in the site's own drawing style.
  figure: { photo: "lidott-alarm-site", alt: "Cutaway illustration of a LIDoTT Alarm mounted at the top of a manhole beneath a street, measuring the sewer level below by radar and sending level alarms to the cloud over the mobile network", caption: "Where it sits: in the manhole, measuring the level by radar and reporting alarms over the mobile network.", plain: true },
  photo: { photo: "lidott-alarm-culvert", alt: "A red LIDoTT Alarm bolted to the stone headwall of a culvert, above floodwater held back by a floating barrier", caption: "A LIDoTT Alarm on a culvert headwall, above the water it watches. Photo: Detectronic.", pos: "50% 45%" },
  highlights: [
    ["radar", "Radar sensor", "5° beam angle"],
    ["ruler", "Range", "Measures up to 8.4 m"],
    ["package", "All in one", "Sensor, battery, modem and antenna"],
    ["shield-check", "Zone 0", "ATEX and IECEx certified"],
    ["bell", "3 alarm states", "Configured on site"],
    ["battery-full", "Long life", "Battery up to 7 years"],
  ],
  description: [
    "LIDoTT Alarm puts a level sensor, battery, modem and Detectronic's unique Neptune antenna into one compact device. It warns you when wastewater depth changes, so you can act fast on blockages and on surcharges from sewer collapses.",
  ],
  sections: [
    ["Continuous measurement and alarm delivery", "Alarm levels are set on site during installation, and a “return to normal” message goes out when levels fall back. Level sampling can be set to 5 or 15 minutes, and a daily heartbeat confirms the sensor is working. 15-minute logging is optional."],
    ["Designed for convenience", "Simple to install, and zero maintenance by design. The enclosure is a tough, naturally self-cleaning polymer, and it's submersible."],
    ["Widespread deployment", "Suits every part of a sewer network, including domestic and lateral sewers, and other watercourses too. It offers up to three level states, such as normal, high and high-high (green, amber, red), and keeps reporting as levels return to normal."],
    ["Easy to mount", "During installation, a laser pointer clips onto the fixing pole to mark the measuring point. The LIDoTT Alarm then replaces the pointer and locks in place. It lifts out and goes back in exactly the same position."],
    ["Data communications", "Reports over 4G LTE. Each threshold crossed sends an alarm with the current level, going high and returning to normal. Alarms come through Detectronic Cloud by SMS, email and website, with GIS options and optional weather-managed filtering."],
  ],
  specs: [
    ["Sensor type", "Pulsed coherent microwave radar (PCR)"],
    ["Range", "Up to 8.4 m"],
    ["Accuracy", "± 5 mm"],
    ["Operating temperature", "−20 to 70 °C"],
    ["Protection", "IP68 / NEMA 6P"],
    ["Dimensions", "92 × 196 × 122 mm (W × H × D)"],
    ["Communications", "4G LTE (LTE-M and NB-IoT), internal hi-gain antenna"],
    ["Battery", "Up to 7 years"],
    ["Approvals", "ATEX Zone 0, IECEx Zone 0"],
  ],
};

export const alarm2 = {
  title: "Alarm2",
  tag: "Radar level monitor with alarms",
  maker: "Detectronic",
  lede: "All-in-one radar level monitor with alarms, up to 20 m, LoRaWAN or 4G.",
  image: img("detectronic-alarm2.png"),
  datasheet: localDoc("detectronic-alarm2-datasheet.pdf"),
  manual: localDoc("detectronic-alarm2-4g-manual.pdf"),
  highlights: [
    ["radar", "Radar sensor", "No deadband"],
    ["ruler", "Range", "Measures up to 20 m"],
    ["package", "All in one", "Sensor, battery and modem, with an external antenna"],
    ["bell-ring", "Multiple alarms", "High, low and rate of change"],
    ["wifi", "Connectivity", "LoRaWAN or 4G mobile"],
    ["battery-full", "Long life", "Battery over 5 years"],
  ],
  description: [
    "Alarm2 is a complete level monitor and alarm for remote sites. Radar sensor, battery and modem share one compact enclosure, with an external antenna. It measures up to 20 m with no deadband, accurate to ± 5 mm. An alarm goes out the moment a threshold is crossed and hourly while it lasts, and a daily heartbeat confirms it's working.",
  ],
  sections: [
    ["Precise across the whole range", "Radar measures from 0 to 20 m with no deadband, and stays accurate to ± 5 mm even at 20 m."],
    ["Flexible alarm configuration", "High and low set-points, rate of change and profile alarms are all set during installation. Alarms go out immediately, then hourly while the condition lasts."],
    ["Robust deployment", "Sealed to IP68 and built for manholes and chambers. Choose the LoRaWAN or 4G version to suit the network at each site."],
    ["Real-time monitoring", "Data goes to your monitoring platform at each send interval, and straight away when a level changes state. A daily heartbeat confirms the unit is working, and a JSON API links it to cloud platforms and SCADA."],
    ["Low maintenance", "No external sensors or wiring. Battery life of over five years means fewer site visits."],
  ],
  scene: {
    heading: "Radar level and alarms in one unit.",
    diagram: "alarm2",
    list: [
      "Reads the level by radar from above, without touching the water",
      "Measures 0 to 20 m with no deadband, accurate to ± 5 mm",
      "High and low set-points, rate of change and profile alarms",
      "Alarms go out immediately, then hourly while the condition lasts",
      "A daily heartbeat confirms it's working",
    ],
  },
  specs: [
    ["Sensor type", "Contactless radar"],
    ["Range", "0 to 20 m"],
    ["Accuracy", "± 5 mm at 20 m"],
    ["Deadband", "None"],
    ["Operating temperature", "−20 to 60 °C"],
    ["Protection", "IP68"],
    ["Dimensions", "160 × 80 × 80 mm (L × W × D), indicative"],
    ["Weight", "500 g"],
    ["Communications", "LoRaWAN or 4G LTE Cat-1"],
    ["Approvals", "ATEX Zone 0, IECEx Zone 0"],
    ["Battery", "Over 5 years typical"],
  ],
};

/* ------------------------------------------------------------------ */
/* Instruments with a page of their own                                */
/* ------------------------------------------------------------------ */
// Each is built at products/<slug>.html. `name` matches the product card in
// its range, which links here: the EDS range unless `brand` names another
// (the MSFM S2.5T is Detectronic's). `keywords` adds words the search
// should find the page by. `specs` is [[group, [[label, value]]]],
// and `worksWith` is [[href, title, line]]. Optional: `terminals` draws the
// terminal block, its groups in the order they sit on the block, each with
// its pins as [[pin, name, function]] and a note, numbered from the pin 1
// end; and `applications` is a row of [icon, title, line] cards. `features`
// is optional too. E-Flow 3 adds `anatomy` (the product shot with its sensors
// numbered, beside the opening text), `modes` and `upkeep` (bands built round
// an illustration in diagrams.mjs), `demo` (the changeover demo on the deep
// teal, widgets.js) and `tough` (a split band). Each band's `nav` is its label
// in the section bar, which a page with several bands gets.
export const productPages = [
  // EVO AV, from EVO AV DS 001 and BR 001 Rev F (December 2026) and the white
  // paper WP 001 Rev B. Released 17 December 2026 on EDS's word. Every picture
  // on it is a 3D scene (ef3d-evo-*.js) around one model, evo-model.js, drawn
  // to the datasheet's dimensions; tools/evo_stills.py photographs those
  // scenes for visitors without WebGL, and tools/evo_images.py cuts the
  // product shot.
  {
    slug: "evo-av",
    built: true,
    three: true,
    name: "EVO AV",
    icon: "waves",
    tag: "Area velocity sewer flow sensor",
    title: "EVO AV Area Velocity Sewer Flow Sensor | EDS",
    lede: "The new era of sewer flow monitoring. EVO AV measures the whole flow profile and calculates the flow itself, all in one smart sensor. It makes flow monitoring possible at more sites than ever before.",
    description: "EDS EVO AV: a smart, non-fouling sewer sensor that measures the whole flow profile and calculates flow on board. Built in Australia.",
    image: img("evo-av.png"),
    hero: {
      alt: "A sewer pipe cut open along its length with EVO AV fixed at the invert on a stainless steel ring, under flowing sewage",
      caption: "EVO AV on a pipe ring in a 450 mm sewer. Designed and built by EDS in Australia.",
      // the hero the width of the page: the visitor sets the flow
      flood: {
        handle: ["Drag the water", "Depth of flow"],
        control: "Choose a flow",
        reads: [["depth", "Depth of flow", "mm"], ["vnow", "Instant velocity", "m/s"], ["vel", "Average velocity", "m/s"], ["vmax", "Instant peak", "m/s"], ["flow", "Flow", "L/s"]],
        states: [["night", "Overnight"], ["morning", "Morning peak"], ["storm", "Storm"], ["reverse", "Reverse flow"]],
      },
    },
    docs: [
      { label: "Datasheet", note: "Rev F: how it measures, full specifications, installation, wiring and Modbus.", href: localDoc("eds-evo-av-datasheet.pdf") },
      { label: "Brochure", note: "Rev F: why it stays clear, how it measures and where it fits.", href: localDoc("eds-evo-av-brochure.pdf") },
      // The white paper is off the page until its next revision. Put its line
      // back here and the link returns to the "Tested" band as well.
    ],
    highlights: [
      ["waves", "The whole flow profile", "Velocity in up to 32 windows, from the sensor to the water surface"],
      ["cpu", "Smarts in the sensor", "Models the whole flow area and calculates flow on board"],
      ["arrow-left-right", "Both directions", "Forward and reverse flow up to 10 m/s, ±1 % of reading"],
      ["ruler", "Independent depth of flow", "Vented pressure sensor, 0 to 10 m at ±0.2 % of full scale"],
      ["shield-check", "Stays clear", "A smooth body 37 mm high, with nothing for debris to catch on"],
      ["cable", "Open RS485 Modbus", "Connects to any logger or controller, with nothing proprietary"],
      ["battery-full", "Very low power", "Draws just 38 mA at 12 VDC while reading, under half a watt"],
      ["activity", "Three velocity readings", "Instant, average and instant peak velocity, as standard"],
      ["droplets", "Reads shallow flow", "Depth of flow from 7 mm and velocity from 18 mm"],
    ],
    intro: [
      "EVO AV is a complete area velocity flow meter in one sensor, built solely for sewers. It's the first of its type designed and built in Australia.",
      "Its low profile comes from thousands of hours of modelling. It's designed to disturb fast flow as little as possible, for better depth of flow and velocity data.",
      "It sits at the invert (the bottom of the pipe), facing upstream. Two 1 MHz ultrasonic beams profile the velocity from the sensor to the water surface, and a vented pressure sensor measures depth of flow. From that profile, the processor inside calculates velocity right across the sewer, then flow rate and volume.",
      "There's no transmitter to power or house, and the open RS485 Modbus output connects to any logger, RTU or PLC. It's also very low power, drawing just 38 mA at 12 VDC while reading. That makes it practical to monitor far more sites than before.",
      "EVO AV is CE and CSA certified and comes with a two-year warranty.",
    ],
    glance: {
      heading: "At a Glance",
      rows: [
        ["Velocity", "±10 m/s, 1 % of reading"],
        ["Velocity profile", "Up to 32 windows through the full depth of flow"],
        ["Depth of flow", "0 to 10 m, vented pressure"],
        ["Low flow", "Reads depth from 7 mm and velocity from 18 mm"],
        ["Conductivity (EC)", "Optional, from 37 mm depth of flow"],
        ["Output", "RS485 Modbus RTU, up to 200 m"],
        ["Power", "38 mA at 12 VDC while reading, 17 mA in ECO mode"],
        ["Size", "218 × 79 × 37 mm"],
        ["Protection", "IP69, submersible to 10 m"],
      ],
    },
    era: {
      nav: "New era",
      heading: "The new era of sewer flow monitoring.",
      lede: "Sewer flow meters have typically been kept to a few key sites. EVO AV makes it practical to monitor far more.",
      items: [
        ["cpu", "Smarts in the Sensor", "It measures the whole flow profile and calculates flow in the sensor itself. You don't need a proprietary logger to make it work."],
        ["network", "Measure Across the Network", "There's no transmitter to power or house, so each site is simpler to set up. You can work catchment by catchment and see where the flow comes from."],
        ["shield-check", "Less Time in the Sewer", "One smooth body gives debris nothing to hold on to, so there's less cleaning to send a crew for."],
        ["droplets", "Field-Tested", "Trialled on the sewer network of Australia's largest water authority, where it has recorded dry and wet weather flow alike."],
      ],
    },
    anatomy: {
      model: "evo",
      selected: 1,
      nav: "In 3D",
      heading: "Built to stay clear",
      lede: "Turn it to see where it measures and how it sheds debris. Pick a part for a closer look.",
      size: [2000, 958],
      alt: "EVO AV from the front and side: a black streamlined body with two yellow acoustic windows in its sloped front, side panels over the lugs and the cable elbow at the rear",
      caption: "EVO AV as it sits on the invert, facing upstream.",
      pairs: [
        ["us", "Measuring", [
          [1, "Dual 1 MHz transducers", "Behind the flush yellow windows, aimed upstream through the flow", 22, 59],
          [2, "Pressure and temperature", "Vented port under the front, for depth of flow and sewage temperature", 33, 77],
        ]],
        ["body", "Staying clear", [
          [3, "Sloped, rounded front", "A long, shallow ramp lifts debris over the sensor or turns it aside", 11, 75],
          [4, "Side panels over the lugs", "Fixings come up from underneath, so no screw head faces the flow", 54, 63],
          [5, "Cable elbow", "Leads the cable out across the flow, behind the body", 84, 33],
        ]],
      ],
    },
    streamline: {
      nav: "Stays clear",
      heading: "Streamlined, so debris has nothing to hold on to.",
      lede: "Wipes, rag, hair and fat drape over flat faces and catch on edges. The data suffers, and a crew has to enter the sewer to clean it. EVO AV is one smooth body, so the flow and whatever it carries pass over and around it.",
      figure: {
        scene: "clear", still: img("evo/clear.webp"), size: [1600, 800],
        alt: "EVO AV at the invert of a sewer, with threads of dye and pieces of rag carried up its sloped front, over the top and away behind it",
        control: "Choose a view", views: [["side", "From the side"], ["above", "From above"], ["front", "From upstream"]],
        key: [["Lifted at the front.", "The slope raises debris over the sensor or turns it aside."], ["Carried over the top.", "The flow stays close to the body, with no step or edge to snag on."], ["Released at the rear.", "The body tapers and the flow closes behind it."]],
        caption: "The pale threads follow the flow, like dye.",
      },
      items: [
        ["Sloped front", "A long, shallow ramp, rounded in plan, lifts debris over the sensor or turns it aside."],
        ["Flush windows", "The beams pass through windows cast flush with the front, in a material EDS developed for EVO AV."],
        ["Flush toe", "The underside curves very slightly at the front, so the sensor sits flush on the invert with no sealant."],
        ["Clean cable exit", "An elbow leads the cable out across the flow, behind the body. The fixings stay underneath."],
      ],
      note: ["Why it matters.", "Debris blocks the signal and disturbs the flow being measured. A sensor that stays clear keeps measuring between site visits and saves cleaning trips."],
    },
    lowProfile: {
      nav: "Low profile",
      heading: "Low profile, shaped for fast flow.",
      lede: "At high velocity, anything standing in the flow can lift it. Depth of flow then reads high, and air in the turbulent water upsets the velocity signal. EVO AV is 37 mm high, shaped over thousands of hours of modelling to disturb the flow as little as possible.",
      figure: {
        scene: "hydro", still: img("evo/hydro.webp"), size: [1600, 800],
        alt: "Close view of EVO AV at the invert of a sewer, with threads of fast flow running up its sloped front, quickening over the top and closing behind it",
        vel: "Velocity", scale: ["Slower", "Faster"],
        head: ["Height in the speed", "v² ÷ 2g: how high water at this speed can climb when it's stopped."],
        facts: [["Height", "37 mm", "From the invert to the top of the sensor."], ["Inside", "The whole meter", "Velocity, depth of flow and flow rate, all on board, with no separate monitor."]],
        about: ["Bernoulli, in brief", "Water can trade speed for height. Stop it and it climbs. Keep it moving and most of that energy stays as speed."],
        key: [["Eased up.", "The front meets the invert flush and turns the flow gradually."], ["Kept moving.", "Over the low, rounded top the flow picks up speed."], ["Let go.", "The tapered rear lets the flow close up behind."]],
      },
      items: [
        ["Designed for minimal lift", "A shallow ramp and a low, rounded body give fast flow an easy path, for a low impact on site hydraulics."],
        ["Better depth, better flow", "The less a sensor lifts the flow, the truer the depth of flow reading. Flow rate is calculated from that depth, so it's better too."],
        ["Less air in the signal", "Air scatters ultrasound, and smooth flow draws in less of it."],
        ["No need to be submerged", "It reads depth of flow from 7 mm and velocity from 18 mm, so it starts measuring with most of the sensor still out of the water. Only the optional conductivity needs the flow over the top, from 37 mm."],
      ],
      note: ["Made for fast flow.", "EVO AV measures velocity up to 10 m/s, forward and reverse."],
    },
    sound: {
      nav: "With sound",
      alt: "A dark sewer drawn in points of light: EVO AV's beams find the flow, 32 windows give a velocity profile, and the profile spreads across the pipe to give the flow",
      beats: [
        ["It sees with sound.", "There's no light down here. EVO AV sends ultrasound up through the flow and listens for the echoes."],
        ["32 windows, sensor to surface.", "Echoes are sorted by their depth in the flow. Each window gives its own velocity and direction.", ["pair", ["win", "Window", "of 32"], ["winv", "Velocity", "m/s"]]],
        ["The whole flow profile.", "Slower near the invert, faster above. It's measured, so you don't have to assume its shape."],
        ["The whole flow area.", "From that profile, EVO AV calculates the velocity right across the sewer, wall to wall."],
        ["One answer: flow.", "Calculated in the sensor and sent straight to your logger.", ["sum", ["q", "Flow", "L/s"], ["mean", "Mean velocity", "m/s"], ["area", "Wetted area", "m²"]]],
      ],
    },
    measure: {
      nav: "Measuring",
      heading: "It measures the whole flow profile.",
      lede: "Sewage flows slower near the invert and faster above, and that velocity profile changes with depth of flow and flow rate. EVO AV doesn't assume the shape. It measures velocity in up to 32 windows, from the sensor to the water surface, so you get a true average.",
      figure: {
        scene: "measure", still: img("evo/measure.webp"), size: [1600, 800],
        alt: "EVO AV under water with two ultrasonic beams leaving its front, beside a bar for the velocity in each of 32 windows and a line at their mean",
        control: "Choose a flow condition",
        conds: [
          ["free", "Free flow", "Normal dry weather flow. A fixed factor set here agrees with the measured mean."],
          ["shallow", "Low flow", "Overnight, the sewer runs shallow. The profile is steeper, so the same factor reads high."],
          ["backwater", "Backwater", "A downstream restriction backs the flow up and changes the profile. The same factor reads high again."],
          ["reverse", "Reverse", "Surcharge or tidal backflow. Every window measures direction, so reverse flow is never counted as forward."],
        ],
        window: "Window", echo: ["Echoes in window", "Echoes from two pulses, moments apart. The shift between them shows how far the flow moved."],
        mean: ["Measured mean", "The average of every window"], fixed: ["Peak × fixed factor", "How some sensors estimate it"],
      },
      items: [
        ["Sample", "The onboard processor sorts the echoes from each pulse into up to 32 windows, each at a different depth in the flow."],
        ["Correlate", "In each window, it matches one echo pattern to the next to find how far the flow moved."],
        ["Convert", "That distance over the time between pulses gives the local velocity and its direction."],
        ["Reject", "Windows without a clear match are left out, so only confident readings count."],
      ],
      note: ["More than an average, as standard.", "EVO AV gives you instant velocity, average velocity and the instant peak within each averaged reading. You can see how steady the flow was behind every average, and trust the data more for it."],
    },
    flowRate: {
      nav: "Smarts",
      heading: "The smarts are in the sensor.",
      lede: "Sensors like this have typically relied on a logger to do the thinking. EVO AV has the processing power built in. From the measured profile, its hydraulic model calculates velocity right across the sewer, then multiplies the mean velocity by the wetted area to give flow rate.",
      figure: {
        scene: "flow", still: img("evo/flow.webp"), size: [1200, 1000],
        alt: "A sewer in cross-section, flowing part full, with the velocity across the flow standing out from the cut face as a rounded solid",
        control: "Channel shape", shapes: [["circular", "Circular"], ["egg", "Egg"], ["u", "U-shaped"], ["rectangular", "Rectangular"], ["trapezoidal", "Trapezoidal"]],
        depth: "Depth of flow", vel: "Mean velocity",
        sum: [["v̄", "Mean velocity", "vel", "Area weighted, from the measured profile"], ["A", "Wetted area", "area", "From depth of flow and channel shape"], ["Q", "Flow rate", "q", "Calculated in the sensor, at every reading"]],
        caption: "The solid shape shows velocity across the sewer: fastest near the middle, slowest at the walls.",
      },
      items: [
        ["Follows the flow", "When the profile changes shape, the measured average changes with it."],
        ["Corrects as it goes", "It measures sewage temperature, then corrects the speed of sound and the depth of flow reading."],
        ["Sends finished answers", "Velocity, depth of flow, flow rate, and forward, reverse and net volumes go straight to your logger."],
      ],
      lists: [
        ["x", "How it's typically been", ["Little or no processing in the sensor", "Flow calculated in a proprietary logger", "Tied to one maker's logger", "Without that logger, the sensor can't be used"]],
        ["check", "With EVO AV", ["The processing power is in the sensor", "Flow calculated in the sensor, at every reading", "No proprietary logger needed", "Works with any RS485 Modbus logger, RTU or PLC"]],
      ],
    },
    vented: {
      nav: "Depth",
      heading: "True depth of flow, whatever the weather.",
      lede: "Depth of flow sets the wetted area, so any error in it becomes a flow error, even when velocity is perfect. EVO AV measures it with a pressure sensor under the front, and corrects for the three things that throw a raw reading out.",
      figure: {
        scene: "depth", still: img("evo/depth.webp"), size: [1200, 1000],
        alt: "EVO AV in a sewer with air pressure pressing on the sewage and the vent tube in its cable carrying the same pressure to the back of the depth sensor",
        stepsLabel: "Three corrections",
        steps: [["Vented to the air", "A tube in the cable carries air pressure to the back of the sensor, so the weather cancels out. Without it, a change of 1 hPa would read as about 10 mm of water."], ["Corrected for temperature", "The sensor measures sewage temperature and corrects for it, so warm trade waste or cold stormwater inflow doesn't shift the reading."], ["Measured from the invert", "Installation height and any silt offset are set in software, so depth of flow is measured from the true invert."]],
      },
      note: ["Every millimetre counts.", "In a 350 mm sewer flowing 110 mm deep, 1 mm of depth is about 1.3 % of the wetted area. At 50 mm deep it's about 2.9 %. Foam, floating debris and surface turbulence don't affect the reading, and it keeps working through surcharge."],
    },
    inside: {
      nav: "Inside",
      heading: "The whole flow meter, potted in one body.",
      lede: "The transducers, pressure sensor and electronics are sealed inside a body 218 mm long, with one cable out the back. There's no transmitter or box to mount.",
      figure: {
        scene: "inside", still: img("evo/inside.webp"), size: [1600, 800],
        alt: "EVO AV with its body turned to clear glass, showing two round transducers behind the windows, a pressure sensor, a circuit board and the cable",
        control: "Show the sensor", modes: [["outside", "Outside"], ["inside", "Inside"]],
        key: [
          ["Dual 1 MHz transducers.", "Behind the flush windows, aimed upstream."],
          ["Pressure and temperature.", "A vented port under the front, for depth of flow and sewage temperature."],
          ["Measurement electronics.", "Signal processing, flow, totals and RS485 Modbus."],
          ["Cable with vent tube.", "Power, RS485 and vent in one cable, through a sealed elbow."],
          ["Lugs and side panels.", "Four fixings under smooth panels, screwed in from underneath."],
          ["Streamlined front.", "Sloped, rounded and formed as one with the body."],
          ["Conductivity (EC), optional.", "Two flush electrodes on top at the rear, covered from 37 mm depth of flow."],
        ],
      },
      note: ["Add conductivity if you need it.", "EC is fitted at the factory and uses the same Modbus output, so there's no second probe or cable. It reads once the flow is over the sensor, from 37 mm deep. Use it to pick up saline groundwater infiltration, tidal ingress and trade waste."],
    },
    applications: {
      nav: "Uses",
      heading: "Where EVO AV fits.",
      items: [
        ["waypoints", "Gravity and Trunk Sewers", "Sewer flow monitoring and catchment studies."],
        ["cloud-rain", "Inflow and Infiltration", "Wet weather flow compared with the dry weather baseline."],
        ["fan", "Sewage Pumping Stations", "Station inflow and wet well drawdown checks."],
        ["factory", "Trade Waste", "Trade waste discharges, treatment plant inlets and transfer structures."],
      ],
    },
    system: {
      nav: "System",
      heading: "From the sewer to your desk.",
      lede: "EVO AV calculates flow in the sewer. A Hawk logger reads it over RS485 and sends the data to FlowSense over 4G. Any other RS485 logger or RTU can read it too, once the sensor is set up in EMS-Flow.",
      nodes: [
        { kind: "product", name: "EVO AV", line: "Velocity, depth of flow, flow rate, temperature and optional conductivity, at the invert", image: img("evo-av.png") },
        { kind: "product tall", name: "Hawk 4G logger", line: "Powers and reads the sensor, and sends the data over 4G", image: img("hawk.png") },
        { kind: "screen", name: "EDS FlowSense", line: "Data, hydrographs, alarms, auditing, export and API", shot: "overview" },
        { kind: "team", name: "Your team", line: "Engineers, operators, modelling and reporting" },
      ],
      links: ["RS485 Modbus", "4G", "Web and API"],
      alt: "The FlowSense network overview screen, with alarms, a site list and a map of the network",
      ems: ["EMS-Flow", "on Windows or Mac connects directly to the sensor for setup, datum, velocity profiling of the site and live readings."],
      caption: "Open by design: EVO AV connects to any instrument with an RS485 Modbus input, with no proprietary link.",
    },
    evidence: {
      nav: "Tested",
      heading: "Tested on the bench and in the sewer.",
      lede: "Repeatable on our rig, and reliable in a live sewer.",
      bench: {
        heading: "On the bench",
        text: "We tested EVO AV on our open channel rig, a 101 mm pipe running part full. Velocity scatter was 1.6 % or less at every steady condition, with no dropouts.",
        columns: ["Depth of flow", "Velocity", "Readings", "Scatter"],
        rows: [["76 mm", "0.453 m/s", "3,211", "1.6 %"], ["80 mm", "0.448 m/s", "5,105", "0.9 %"], ["49 mm", "0.186 m/s", "1,956", "0.7 %"], ["57 mm", "0.241 m/s", "1,265", "0.5 %"]],
        note: "Scatter shows how closely repeated readings agree (the coefficient of variation).",
      },
      field: {
        heading: "In the sewer",
        text: "The first sensor installed, in a gravity sewer on the network of Australia's largest water authority.",
        points: [["A steady record", "Momentary dips are rare, and the next readings recover."], ["Velocity tracked depth of flow", "The two moved together through each daily cycle, with a correlation of about 0.89."], ["Wet weather, start to finish", "Depth of flow and velocity rose together to about 0.26 m and 0.96 m/s, then both came back cleanly."], ["Every daily cycle", "The record follows the daily rise and fall of the sewer, peak after peak, in both depth of flow and velocity."]],
      },
      note: ["Still to come.", "These results show precision and behaviour in service. The next step is checking accuracy against an independent reference measurement."],
      link: "Read the white paper",
    },
    site: {
      nav: "Site",
      heading: "Pick a straight, steady reach.",
      lede: "An area velocity sensor is only as good as the flow it sits in. Allow at least ten pipe diameters of straight pipe upstream and five downstream, so the flow settles before it's measured.",
      figure: {
        scene: "site", still: img("evo/site.webp"), size: [1600, 800],
        alt: "A length of sewer seen from above with its top removed: the flow swirls after a bend, then runs straight and even by the time it reaches EVO AV",
        caption: "Flow is unsettled after a bend, and even again ten diameters on.",
      },
      lists: [
        ["check", "Look for", ["A straight reach of uniform diameter, grade and lining", "Smooth, even flow, with no swirl or standing waves", "At least 18 mm depth of flow at the overnight minimum, or 37 mm for conductivity", "Safe manhole access, and a cable run of 200 m or less"]],
        ["x", "Avoid", ["Bends, drops, junctions and changes of size close by", "Lateral inlets and rising main discharges just upstream", "Reaches where silt settles, and damaged or stepped inverts", "Sewers that surcharge in normal operation"]],
      ],
    },
    fitting: {
      nav: "Installation",
      heading: "Six steps from install to data.",
      lede: "EVO AV goes on a mounting plate or pipe ring up to 4 mm thick, with one cable to the logger. Our field crews install and commission it, Australia-wide.",
      figure: {
        scene: "install", still: img("evo/install.webp"), size: [1200, 1200],
        alt: "EVO AV fixed to a stainless steel pipe ring with countersunk screws, then lowered to the invert of a sewer cut open along its length",
        stepsLabel: "Six steps",
        steps: [
          ["Mount", "Screw the sensor to the plate or ring from underneath. The four countersunk heads finish flush. Fix it on the centreline, facing upstream, with no sealant."],
          ["Route the cable", "Lead it across the flow and flat along the band, then up the manhole wall in conduit. Leave some slack at the sensor."],
          ["Connect", "Power on red and black, RS485 on blue and green. Keep the vent tube open, dry and pointing down."],
          ["Set up", "In EMS-Flow (Windows or Mac), choose the channel shape, then enter its size, the installation height and the averaging period."],
          ["Profile the site", "Run a velocity profile of the site to match the readings to its hydraulics. Where there's silt, set a silt offset."],
          ["Verify", "Check depth of flow against a staff gauge at low and high flow, and confirm velocity. Keep the readings with the site record."],
        ],
        caption: "Shown in a 450 mm sewer. A sewer manhole is a confined space: entry needs trained people, permits and gas testing.",
      },
      items: [],
      note: ["In service.", "There are no moving parts and no routine adjustment. At each visit, look over the front and check depth of flow against a staff gauge. If the silt has changed, update the silt offset in EMS-Flow rather than raising the sensor."],
    },
    specs: [
      ["Velocity", [
        ["Method", "Dual 1 MHz Doppler ultrasonic; pulsed cross correlation in up to 32 windows through the full depth of flow"],
        ["Profile", "Measured from the sensor to the water surface, then calculated across the wetted area by a hydraulic model on board"],
        ["Range", "Bidirectional, up to 10 m/s forward and reverse"],
        ["Minimum depth of flow", "18 mm"],
        ["Accuracy", "±1 % of reading ±0.005 m/s"],
        ["Resolution", "0.001 m/s"],
        ["Readings", "Instant, average and instant peak velocity, as standard"],
        ["Averaging", "Set from 1 to 60 seconds per reading"],
      ]],
      ["Depth of Flow, Temperature and Conductivity", [
        ["Depth of flow", "Vented pressure transducer, temperature compensated, 0 to 10 m"],
        ["Minimum depth of flow", "7 mm; the sensor doesn't need to be submerged"],
        ["Depth accuracy", "±0.2 % of full scale ±0.001 m"],
        ["Temperature", "0 to 60 °C, ±1 °C; also corrects the speed of sound"],
        ["Conductivity", "Optional, fitted at the factory: 0 to 10 mS/cm, ±2 % of reading"],
        ["Minimum depth for conductivity", "37 mm, so the flow covers the electrodes on top of the sensor"],
      ]],
      ["Flow", [
        ["Processing", "On board: signal processing, hydraulic model, flow and totals"],
        ["Flow rate", "Area weighted mean velocity × wetted area, Q = V × A"],
        ["Volume", "Forward, reverse and net totals"],
        ["Channels", "Circular, rectangular, trapezoidal, U-shaped and egg-shaped"],
        ["Datum", "Installation height set in software; silt offset applied in EMS-Flow"],
      ]],
      ["Electrical and Communications", [
        ["Supply", "8 to 14 VDC"],
        ["Current", "About 38 mA while reading, or 17 mA in ECO interval mode, at 12 VDC"],
        ["Output", "RS485 Modbus RTU, to any instrument with an RS485 Modbus input"],
        ["Settings", "9600 baud, 8N1; address 1 by default, 0 to 254; function codes 03 read, 16 write"],
        ["Data format", "32-bit IEEE 754 float, big endian, two registers per value"],
        ["Cable run", "Up to 200 m on shielded twisted pair"],
        ["Open access", "No proprietary link; any RS485 Modbus logger can read it once set up"],
        ["Setup", "EMS-Flow on Windows or Mac, connected directly to the sensor"],
        ["Loggers", "Hawk 4G, or any RS485 logger or RTU once set up in EMS-Flow"],
      ]],
      ["Mechanical and Environmental", [
        ["Dimensions", "218 × 79 × 37 mm, plus the cable elbow"],
        ["Materials", "Potted engineering polymer body"],
        ["Colour", "Black, with yellow acoustic windows"],
        ["Protection", "IP69"],
        ["Submersion", "Fully submersible: 100 kPa (about 10 m head) standard, variants to 1000 kPa"],
        ["Sewage", "0 to 80 °C; suspended solids up to 20 kg/m³; up to 5 m/s sustained"],
        ["Mounting", "Any plate or ring up to 4 mm thick, fixed from underneath through four lugs at 85 × 59.5 mm"],
        ["Screws", "Four M4 × 12 mm countersunk, 316 stainless steel; heads sit flush with the plate or ring"],
        ["Cable", "Integral, four shielded cores with vent tube"],
      ]],
      ["Options and Warranty", [
        ["Conductivity", "With or without EC, fitted at the factory"],
        ["Pressure rating", "100 kPa standard, or up to 1000 kPa"],
        ["Mounting", "Plate or pipe ring, sized to the channel"],
        ["Logger", "An EDS logger with FlowSense, or your own RTU, PLC or SCADA"],
        ["Supply", "To buy, or to rent from EDS"],
        ["Certification", "CE and CSA"],
        ["Warranty", "Two years"],
      ]],
    ],
    dims: { scene: "dims", still: img("evo/dims.webp"), size: [1600, 800], control: "Choose a view", views: [["iso", "3D"], ["side", "Side"], ["front", "Front"], ["plan", "Plan"]], alt: "EVO AV front view 79 mm wide, side elevation 218 mm long and 37 mm high, and plan view with the four fixing holes at 85 by 59.5 mm and the optional conductivity electrodes", caption: "Dimensions in millimetres, without a mounting plate. Length is from the toe to the rear of the body; the cable elbow is extra." },
    specNav: "Specs",
    specNote: "Typical values. For a specific unit, check the documents supplied with it. Specifications may change without notice.",
    worksWith: [
      ["products/hawk.html", "Hawk 4G logger", "Powers and reads EVO AV over RS485 Modbus, and reports over 4G."],
      ["flowsense.html", "EDS FlowSense", "Hydrographs, alarms, reverse flow and export to hydraulic models."],
      ["open-channel-flow-calculator.html", "Open channel flow calculator", "Flow rate from depth of flow and velocity, for six channel shapes."],
    ],
    cta: { title: "Put EVO AV in your sewer.", lede: "Tell us about the sewer, the site and the data you need. We'll recommend the mounting, logger and telemetry, then install and commission it." },
  },
  {
    slug: "e-flow-3",
    built: true,
    name: "E-Flow 3",
    icon: "radar",
    tag: "Dual-mode sewer flow meter",
    title: "E-Flow 3 Dual-Mode Sewer Flow Meter | EDS",
    lede: "Non-contact radar in normal flow. Doppler ultrasonic and pressure in surcharge. Seamless switching, so the record never stops.",
    description: "EDS E-Flow 3 sewer flow meter: non-contact radar in normal flow, Doppler ultrasonic and pressure in surcharge, with seamless changeover and minimal upkeep.",
    image: img("e-flow-3.png"),
    three: true,   // the drawings below the model band are 3D scenes (ef3d.js)
    hero: { caption: "Radar while there's a free surface, ultrasonic and pressure when the pipe runs full.", alt: "A round block of parkland lifted out and cut down the middle in 3D, with a tree and grass on top and a sewer and manhole beneath, through a storm. E-Flow 3 sits at the top of the pipe: green radar beams read the water surface in normal flow, then, as the pipe fills and the water rises up the manhole, blue ultrasonic beams and the pressure port take over.", normal: "Normal flow: radar", surcharge: "Surcharge: ultrasonic and pressure" },
    figure: { src: img("e-flow-3-installation.jpg"), alt: "Cutaway of a sewer with E-Flow 3 mounted at the top of the pipe and cabled to a data logger near the top of the manhole", caption: "E-Flow 3 at the top of the pipe, cabled to a logger in the shaft",
      three: { alt: "The view from inside a manhole in 3D, looking up the incoming sewer: E-Flow 3 on its bracket at the top of the pipe, its two radar beams reaching down to the water, and its cable running up the wall to a data logger. Drag to look around.", tags: { sensor: "E-Flow 3", where: "sensor at the pipe obvert", radar: "Dual radar", logger: "Data logger" } } },
    docs: [
      { label: "Datasheet", note: "Principle of operation, full specifications, installation and wiring.", href: localDoc("eds-e-flow-3-datasheet.pdf") },
      { label: "Brochure", note: "How E-Flow 3 measures, and where it fits.", href: localDoc("eds-e-flow-3-brochure.pdf") },
    ],
    highlights: [
      ["radar", "Non-contact radar", "24 GHz velocity and 120 GHz depth, read from above the flow"],
      ["waves", "Ultrasonic and pressure", "Dual 1 MHz Doppler and sealed 316 stainless, for surcharge"],
      ["arrow-left-right", "Seamless changeover", "No blind zone and no gap in the record"],
      ["wrench", "Least maintenance", "Nothing in the flow for rag and grease to foul"],
      ["crosshair", "Accurate to 1 %", "Of reading in surcharge; depth to 0.2 % of full scale"],
      ["shield-check", "Built for the sewer", "Fully potted, corrosion and impact resistant"],
    ],
    intro: [
      "E-Flow 3 is an area velocity flow meter built for sewers and the worst they can throw at it. Four sensors share one body at the top of the pipe (the obvert): non-contact radar for normal flow, and Doppler ultrasonic with a pressure depth sensor for surcharge.",
      "In normal flow the radars measure from above the water, so there's nothing in the flow for grease, rag and silt to foul. When the sewer surcharges, the ultrasonic and pressure pair takes over on its own, then hands back as the level drops. It's the only flow meter of its type to measure accurately in both conditions with a single sensor.",
      "That's why E-Flow 3 needs less maintenance than any other type of open channel flow meter, while keeping unmatched accuracy. And it keeps measuring through the storms that matter most, when the sewer carries the most debris.",
    ],
    anatomy: {
      model: true,
      cycle: [[1, 2], [3, 4]],   // the radar pair, then the surcharge pair, taking turns until someone takes over
      nav: "In 3D",
      heading: "Four Sensors in One",
      lede: "Turn it over and see where each sensor sits. Pick one to see what it measures.",
      alt: "E-Flow 3 seen from the side, with its four sensors numbered: the velocity radar behind the sloping face, the depth radar in the dome, the ultrasonic pair in two round windows on the front of the nose, and the pressure port beneath it",
      caption: "E-Flow 3 as it hangs: body against the top of the pipe, nose towards the water, upstream to the left.",
      pairs: [
        ["radar", "Normal flow: non-contact radar", [
          [1, "Velocity radar, 24 GHz", "Behind the sloping face, aimed upstream at the approaching surface", 41, 51],
          [2, "Depth radar, 120 GHz", "In the dome, looking straight down at the water", 19.5, 39.5],
        ]],
        ["us", "Surcharge: ultrasonic and pressure", [
          [3, "Dual Doppler ultrasonic, 1 MHz", "Two round windows on the angled front of the nose, in the water only when the pipe runs full", 53.5, 74],
          [4, "Pressure transducer, 316 stainless", "Sealed port beneath the nose, reading depth to 10 m", 63, 91],
        ]],
      ],
    },
    modes: {
      nav: "Measuring",
      heading: "Above the surface by radar. Below it by ultrasonic and pressure.",
      lede: "Each pair does what it's best at. Radar reads the flow from above whenever there's a free surface. When the pipe runs full, ultrasonic and pressure measure through the water instead. The record never stops.",
      diagram: "eflowModes",
    },
    demo: {
      nav: "Changeover",
      heading: "Fill the pipe. Watch it change over.",
      lede: "Drag the water level, or play a storm. E-Flow 3 checks all four sensors every cycle and hands over as the pipe fills and drains, with no blind zone.",
    },
    why: {
      nav: "Why E-Flow 3",
      heading: "Other flow meters do half the job.\nE-Flow 3 does both.",
      lede: "A radar alone loses its reading the moment the pipe surcharges. A sensor on the bottom of the pipe keeps measuring, but sits in the path of rag and grease, so it needs more looking after. E-Flow 3 uses each technology where it works best and switches seamlessly. That makes it better than any other sewer flow meter on the market.",
      diagram: "eflowCompare",
      columns: ["Radar alone", "Sensor on the invert", "E-Flow 3"],
      rows: [
        ["Measures without touching the flow", "yes", "no", "yes"],
        ["Keeps measuring when the pipe runs full", "no", "yes", "yes"],
        ["One continuous record through a storm", "no", "yes", "yes"],
      ],
    },
    accuracy: {
      nav: "Accuracy",
      heading: "Unmatched accuracy, from the surface down.",
      lede: "Flow is only as good as its velocity and area. E-Flow 3 reads surface velocity and corrects it to mean velocity through the depth. It measures depth to 1 mm resolution and works out the wetted area from the pipe profile. Then it calculates flow in the sensor itself.",
      diagram: "eflowProfile",
      heading2: "The Figures, from Dry Weather to Full Surcharge",
      stats: [
        ["1 %", "of reading, ultrasonic velocity", "± 0.005 m/s"],
        ["2 %", "of reading, radar velocity", "± 0.01 m/s"],
        ["0.2 %", "of full scale, depth", "± 0.001 m"],
        ["1 mm", "depth resolution", "and 0.001 m/s velocity"],
        ["0.05 to 20 m/s", "velocity range", "recommended above 0.2 m/s"],
        ["0 to 10 m", "depth range", "including surcharge"],
      ],
    },
    upkeep: {
      nav: "Maintenance",
      heading: "Less maintenance than any other open channel flow meter.",
      lede: "Many open channel flow meters sit on the bottom of the pipe (the invert), with everything the sewer carries passing over them. E-Flow 3 sits at the top, and only touches the water when the pipe runs full. So there's less to clean, with no loss of accuracy.",
      diagram: "eflowObvert",
      items: [
        ["No cleaning visits in normal service", "The radars have nothing in the water to foul, and the sealed body sheds material once a surcharge drains. Site visits become checks, not clean-outs."],
        ["No confined space entry", "Install, retrieve, commission and check it from the manhole opening, with EMS-Flow through the EDS logger."],
        ["Check it from the office", "Every sensor reports its own value and status over Modbus, so you can see which pair is active, and why, before anyone drives out."],
      ],
    },
    install: {
      nav: "Installation",
      heading: "Installed and commissioned from the surface.",
      lede: "No one enters the manhole. E-Flow 3 goes in from the opening and is set up from the surface. EDS crews install and commission it across Australia.",
      diagram: "eflowInstall",
    },
    tough: {
      nav: "Build",
      heading: "Built for sewers and the harshest conditions.",
      lede: "Hydrogen sulphide, grease, rag, silt, temperature swings and the odd full surcharge. E-Flow 3 is built to sit in all of it for years and keep reporting.",
      hazards: ["Hydrogen sulphide", "Grease", "Rag", "Silt", "Temperature swings", "Full surcharge"],
      photos: [
        { photo: "sewer-overflow-street", alt: "Wastewater surging up around a manhole cover and across a flooded street", caption: "A surcharge forcing wastewater up around a manhole cover." },
        { photo: "inflow-manhole-rain", alt: "Water cascading down the step irons of a manhole during heavy rain", caption: "Stormwater pouring into a manhole in heavy rain." },
      ],
      diagram: "eflowXray",
    },
    applications: {
      nav: "Uses",
      heading: "Where E-Flow 3 fits.",
      items: [
        ["cloud-rain", "Inflow and Infiltration", "Reliable wet weather velocity and depth through surcharge, the events that define an I&I program."],
        ["waypoints", "Network Monitoring", "Long-term flow at key points in reticulation and trunk sewers, with minimal site visits."],
        ["waves", "Overflow and Surcharge", "Capture the peak, the duration and any reverse flow."],
        ["fan", "Pump Station and Catchment", "Inflow to wet wells and catchment boundaries, feeding capacity and growth planning."],
      ],
    },
    system: {
      nav: "System",
      heading: "One system, from sensor to report.",
      lede: "E-Flow 3 is part of one EDS system: the sensor, the Hawk logger in the manhole, 4G telemetry and FlowSense. One team looks after all of it, from the sensor to the report.",
      nodes: [
        { kind: "product", name: "E-Flow 3", line: "Velocity, depth, flow, temperature and diagnostics, in the manhole", image: img("e-flow-3.png") },
        { kind: "product tall", name: "Hawk 4G logger", line: "Powers and polls the sensor, stores every reading and reports over 4G", image: img("hawk.png") },
        { kind: "screen", name: "EDS FlowSense", line: "Hydrographs, surcharge and reverse flow alarms, quality auditing and export", shot: "overview" },
        { kind: "team", name: "Your team", line: "Engineers, operators, hydraulic modellers and regulatory reporting" },
      ],
      links: ["RS485 Modbus", "4G LTE", "Web and API"],
      alt: "The FlowSense network overview screen, with alarms, a site list and a map of the network",
      ems: ["EMS-Flow", "commissions and verifies the sensor from the surface, through the logger."],
      caption: "The EDS monitoring system around E-Flow 3. Already have a logger, RTU or PLC? E-Flow 3 connects to any RS485 device over standard Modbus RTU, with the register map supplied.",
    },
    specs: [
      ["Velocity", [
        ["Method", "Non-contact 24 GHz radar in normal flow, dual 1 MHz contact ultrasonic in surcharge"],
        ["Range", "0.05 to 20 m/s, recommended above 0.2 m/s"],
        ["Accuracy", "Ultrasonic 1 % of reading ± 0.005 m/s; radar 2 % of reading ± 0.01 m/s"],
        ["Resolution", "0.001 m/s"],
        ["Dead zone", "Ultrasonic unidirectional 0 to 0.002 m/s, bidirectional ± 0.03 m/s; radar ± 0.05 m/s"],
        ["Velocity radar", "24 GHz continuous wave Doppler, 24° × 12° antenna"],
        ["Ultrasonic", "Dual 1 MHz Doppler, 5° beam"],
        ["Direction", "Signed velocity and flow; reverse flow and backing up identified"],
      ]],
      ["Depth", [
        ["Method", "120 GHz FMCW radar in normal flow, sealed pressure transducer in surcharge"],
        ["Range", "0 to 10 m"],
        ["Accuracy", "0.2 % of full scale ± 0.001 m"],
        ["Resolution", "0.001 m"],
        ["Depth radar", "120 GHz FMCW, 14° × 10° antenna"],
        ["Pressure transducer", "316 stainless steel, sealed, with dynamic pressure compensation"],
      ]],
      ["Electrical and Communications", [
        ["Supply", "8 to 15 VDC, 12 VDC nominal"],
        ["Current", "150 mA at 12 VDC"],
        ["Interface", "RS485, two-wire"],
        ["Protocol", "Modbus RTU slave, register map supplied"],
        ["Connects to", "Any RS485 device: EDS loggers, third-party loggers, RTUs and PLCs"],
        ["Wiring", "One integral cable: V+, 0 V, RS485 A, RS485 B and shield, drained at the device end only"],
        ["Response time", "10 s, with configurable damping"],
        ["Firmware", "Remote update over RS485 with an EDS logger"],
        ["Configuration", "EMS-Flow, from the surface through an EDS logger"],
      ]],
      ["Mechanical and Environmental", [
        ["Housing", "Alloy and engineering plastic composite"],
        ["Sealing", "Electronics fully potted, unaffected by temperature cycling"],
        ["Cable", "Integral, length to suit the manhole"],
        ["Mounting", "Pipe obvert on an EDS bracket, sensor face upstream"],
        ["Water temperature", "0 to 60 °C, accurate to 0.5 °C"],
        ["Service", "Sewage, trade waste and combined flows, permanent or temporary"],
      ]],
      ["Ordering", [
        ["E-Flow 3", "One model, supplied with integral cable. Reports signed velocity and flow."],
        ["Bracket", "Obvert mounting bracket, sized to the pipe diameter"],
        ["Cable", "Integral, length specified at order"],
      ]],
    ],
    specNav: "Specs",
    specNote: "Accuracy is stated under reference conditions. Radar velocity needs a free surface with enough texture to return a signal. Below 0.2 m/s the sensor prefers ultrasonic velocity where available. Specifications may change without notice.",
    worksWith: [
      ["products/hawk.html", "Hawk 4G logger", "Powers and polls E-Flow 3 over RS485 and reports over 4G."],
      ["flowsense.html", "EDS FlowSense", "Hydrographs, surcharge and reverse flow alarms, and export to hydraulic models."],
    ],
    cta: { title: "Ask us about E-Flow 3.", lede: "Tell us the pipe size, the depth and what you need from the data. We'll size the bracket and cable, recommend the logger and telemetry, and can install and commission it for you." },
  },
  {
    slug: "hawk",
    built: true,
    name: "Hawk",
    icon: "radio-tower",
    tag: "Battery-powered 4G logger",
    title: "Hawk Battery-Powered 4G Sewer Logger | EDS",
    lede: "A 4G logger that lives inside the manhole, with no cabinet to build and no power to bring to site.",
    description: "EDS Hawk: a battery-powered 4G LTE data logger for sewer manholes. IP68 submersible, with three RS485 sensor ports and logging from every second.",
    image: img("hawk.png"),
    figure: { src: img("hawk-bracket.png"), alt: "The Hawk logger hanging from its stainless steel wall bracket", caption: "Hawk on its stainless wall bracket" },
    docs: [
      { label: "Datasheet", note: "Design, installation, full specifications, wiring and ordering.", href: localDoc("eds-hawk-datasheet.pdf") },
      { label: "Brochure", note: "The Hawk at a glance.", href: localDoc("eds-hawk-brochure.pdf") },
    ],
    highlights: [
      ["signal", "4G LTE", "Reports every 1 minute to 24 hours"],
      ["timer", "Logs every second", "32 MB on board holds 10 years of data"],
      ["cable", "3 × RS485", "Modbus RTU sensors, 15 kV ESD protected"],
      ["battery-full", "Up to 152 Ah", "Internal battery and a 40 µA sleep current"],
      ["droplets", "IP68", "Submersible; keeps logging when surcharged"],
      ["magnet", "Set up from the surface", "Magnet wake and EMS-Flow over Bluetooth"],
    ],
    intro: [
      "The Hawk goes inside the manhole. It powers and reads your flow, level and quality sensors over RS485, and logs as often as every second. It stores every reading on board and reports over 4G LTE to FlowSense and your own systems.",
      "There's no cabinet to build, no power to bring to site, and no need to enter the chamber to set it up. Nothing sits at the surface, so there's nothing to damage, vandalise or maintain in the road reserve.",
      "Hawk connects directly to E-Flow 3 and any other Modbus RTU sensor. One team looks after the sensor, logger, telemetry and data.",
    ],
    features: [
      ["Sealed for surcharge", "Canister, lid and connectors are sealed to IP68, so the record continues while the chamber is underwater."],
      ["Built for the sewer atmosphere", "A V0 flame-retardant, corrosion-resistant ABS canister, sealed connectors and a stainless wall bracket."],
      ["No power at site", "72 to 152 Ah on board, and each sensor is powered only while it is read. No mains, no solar panel, no roadside cabinet."],
      ["Set up from the surface", "A magnet wakes the Hawk and EMS-Flow sets it up over Bluetooth from the road. Configuration and firmware follow over 4G."],
      ["Every reading kept", "32 MB on board holds 10 years of data, so a missed report in patchy coverage doesn't mean lost data."],
      ["More than one destination", "Up to four data centres. Send the same data to FlowSense and to your SCADA or historian, or run them as primary and standby."],
    ],
    scene: {
      nav: "In the manhole",
      heading: "Hangs in the shaft, reports over 4G.",
      diagram: "hawk",
      list: [
        "Hangs from its stainless wall bracket inside the shaft",
        "Powers each sensor only while it reads it",
        "Three RS485 ports, for E-Flow 3 and other Modbus RTU sensors",
        "Reports over 4G LTE, every 1 minute to 24 hours",
        "Keeps logging when the chamber is underwater",
      ],
    },
    specs: [
      ["Telemetry", [
        ["Mobile network", "4G LTE"],
        ["Logging interval", "1 second to 24 hours"],
        ["Reporting interval", "1 minute to 24 hours"],
        ["Data centres", "Up to 4, each with primary and standby addressing"],
        ["Configuration", "EMS-Flow: Bluetooth on site, remote over 4G"],
        ["Firmware", "Remote update over 4G"],
        ["Operating modes", "Low power and debug, switchable"],
      ]],
      ["Sensor Interface", [
        ["Ports", "3 × RS485, independent channels"],
        ["Sensors", "Modbus RTU sensors, including E-Flow 3"],
        ["Serial settings", "Baud rate, parity and stop bits set per channel"],
        ["Protection", "15 kV ESD on every RS485 port"],
        ["Sensor power", "2 × switched 12 V outputs, 500 mA (6 W) each"],
        ["Warm up", "Power on delay up to 255 s before each reading"],
        ["Scheduling", "Logging interval, warm up and retries set per channel"],
      ]],
      ["Data and Power", [
        ["On-board memory", "32 MB, 10 years of data retention"],
        ["Battery", "Internal: 72, 80 or 100 Ah rechargeable, or 152 Ah primary"],
        ["Operating current", "Under 65 mA average at 7.2 VDC"],
        ["Sleep current", "40 µA or less at 7.2 VDC"],
        ["External supply", "None required"],
      ]],
      ["Enclosure and Environment", [
        ["Protection", "IP68, submersible"],
        ["Material", "V0 flame-retardant, corrosion-resistant ABS"],
        ["Lid", "Bolted, O ring sealed; SIM and battery inside"],
        ["Controls", "Magnetic wake point and status indicators; no switches"],
        ["Dimensions", "Ø165 × 243 mm, excluding handle and antenna"],
        ["Mounting", "Stainless wall bracket, expansion bolts"],
        ["Operating temperature", "−40 to 60 °C, 95 % humidity non-condensing"],
        ["Storage temperature", "−40 to 85 °C"],
      ]],
      ["Sensor Connector Wiring", [
        ["Red", "12 V switched sensor supply"],
        ["Black", "0 V power ground"],
        ["Green or blue", "RS485 A"],
        ["Yellow", "RS485 B"],
      ]],
      ["Ordering", [
        ["Hawk 72", "72 Ah rechargeable. Short surveys and sites visited regularly."],
        ["Hawk 80", "80 Ah rechargeable. General network monitoring with scheduled visits."],
        ["Hawk 100", "100 Ah rechargeable. Long intervals and several sensors on one logger."],
        ["Hawk 152", "152 Ah primary. The longest unattended service, for permanent and remote sites."],
        ["Chamber sensing", "Option for any model: methane, temperature and humidity, and tilt to flag a disturbed unit."],
      ]],
    ],
    specNote: "Typical values. Battery life depends on logging and reporting intervals, sensors and temperature, so we size the battery for each site.",
    worksWith: [
      ["products/evo-av.html", "EVO AV flow sensor", "Area velocity sensor with the whole flow meter on board."],
      ["products/e-flow-3.html", "E-Flow 3 flow meter", "Dual-mode sewer flow meter, radar with surcharge backup."],
      ["flowsense.html", "EDS FlowSense", "Hosted data, hydrographs, alarms, quality auditing and export."],
    ],
    cta: { title: "Ask us about Hawk.", lede: "Tell us the sites and the data you need. We'll size the battery, install and commission from the surface, and deliver the data through FlowSense. Hawk is in our rental fleet for temporary surveys too." },
  },
  {
    slug: "metalog-4g",
    built: true,
    name: "Metalog 4G",
    icon: "antenna",
    tag: "Remote 4G data logger",
    title: "Metalog 4G Data Logger for 4 to 20 mA & Modbus | EDS",
    lede: "Telemetry for any 4 to 20 mA or Modbus instrument, in one compact 4G logger.",
    description: "EDS Metalog 4G: a compact remote data logger with four 4 to 20 mA inputs and an RS485 Modbus RTU port, returning the data over the 4G network.",
    image: img("metalog-4g.png"),
    figure: { src: img("metalog-4g-dimensions.png"), alt: "Dimensioned drawing of the Metalog 4G: a front view 88 mm wide and 60 mm high with 10 mm keyhole flanges on each side, and the terminal end view, 25 mm deep", caption: "Front and terminal end views, in mm" },
    docs: [
      { label: "Datasheet", note: "Specifications, terminals and power, wiring, dimensions and installation.", href: localDoc("eds-metalog-4g-datasheet.pdf") },
      { label: "Brochure", note: "The Metalog 4G at a glance: connections, applications and specifications.", href: localDoc("eds-metalog-4g-brochure.pdf") },
    ],
    highlights: [
      ["activity", "4 × 4 to 20 mA", "Analogue inputs for two-wire or three-wire transmitters"],
      ["cable", "RS485 Modbus RTU", "A shared two-wire bus, or transparent pass through"],
      ["signal", "4G mobile", "Built-in modem with an SMA female 50 Ω connector"],
      ["plug-zap", "9 to 28 V DC", "Suits 12 V and 24 V site supplies, and powers your sensors"],
      ["usb", "USB setup", "Configured on site from a laptop"],
      ["droplets", "IP58", "88 × 60 × 25 mm, rated −20 to 80 °C"],
    ],
    intro: [
      "Metalog 4G is a compact remote data logger for water and wastewater networks. It reads up to four 4 to 20 mA transmitters and multiple RS485 Modbus RTU instruments, and sends the data over 4G.",
      "Level, pressure and flow transmitters all land on one 8-way terminal block. The 9 to 28 V DC range suits common 12 V and 24 V site supplies. Fed from its DC jack, the V+ terminal powers loop-powered transmitters at the same voltage.",
      "You set it up on site from a laptop over USB, and two status lights show whether it's in setup, armed or sending.",
    ],
    features: [
      ["Four analogue inputs", "Channels Ai0 to Ai3 accept 4 to 20 mA signals from two-wire loop-powered or three-wire transmitters."],
      ["RS485 Modbus RTU", "Poll instruments on a shared two-wire bus, or use transparent mode to pass serial data straight through the logger."],
      ["Powers your sensors", "Runs from 9 to 28 V DC through the terminal block or a 5.5 × 2.5 mm DC jack. Fed from the jack, V+ supplies your transmitters at the same voltage."],
      ["4G mobile telemetry", "A built-in 4G modem takes an antenna on its SMA female connector, directly or through an extension cable. The SIM sits in a hinged slot on the rear panel."],
      ["Simple setup on site", "Configure from a laptop over USB. A red light shows setup, disarmed and armed; a green light shows start up and each message being sent."],
      ["Compact and panel mounted", "An 88 × 60 × 25 mm IP58 body that fixes to a flat wall or panel through keyhole slots in its side flanges."],
    ],
    terminals: {
      heading: "All the wiring on one terminal block.",
      lede: "Power, analogue and RS485 wiring all land on one 8-way terminal block, with the USB port and power switch on the same face.",
      groups: [
        { label: "RS485", kind: "rs485", pins: [[8, "A+", "RS485 data A+"], [7, "B−", "RS485 data B−"]],
          note: ["RS485", "A+ to A+ and B− to B− on every device, daisy-chained along one bus, with a unique address for each Modbus device."] },
        { label: "Analogue input", kind: "ai", pins: [[6, "Ai3", "Analogue input 4, 4 to 20 mA"], [5, "Ai2", "Analogue input 3, 4 to 20 mA"], [4, "Ai1", "Analogue input 2, 4 to 20 mA"], [3, "Ai0", "Analogue input 1, 4 to 20 mA"]],
          note: ["Analogue inputs", "A two-wire transmitter runs from V+ to its input, and all loops share V+. A three-wire transmitter on its own supply shares 0 V with the logger GND."] },
        { label: "9 to 28 V DC", kind: "power", pins: [[2, "GND", "Ground: supply negative, and the three-wire 0 V common"], [1, "V+", "Power in, or sensor power out"]],
          note: ["Power in or out", "Wire 9 to 28 V DC to V+ and GND, pins 1 and 2. Or plug the supply into the DC jack, and V+ then powers your sensors at the supply voltage."] },
      ],
      caution: "Switch the logger off before making or changing connections, and check each transmitter's polarity and supply voltage against its own datasheet.",
    },
    applications: {
      heading: "Where it works.",
      items: [
        ["fan", "Pump Stations", "Wet well level from a submersible level transducer."],
        ["container", "Reservoirs", "Storage level in tanks and reservoirs."],
        ["gauge", "Network Pressure", "Pressure transmitters at critical points in the reticulation."],
        ["waves", "Flow Metering", "Analogue or Modbus outputs from flow meters."],
      ],
    },
    specs: [
      ["Sensor Interface", [
        ["Analogue inputs", "4 channels, Ai0 to Ai3, 4 to 20 mA (default)"],
        ["Transmitters", "Two-wire, loop-powered from the logger V+, or three-wire on an external supply"],
        ["Ports", "1 × RS485, two-wire (A+, B−)"],
        ["Serial modes", "Modbus RTU, or transparent RS485 transmission"],
      ]],
      ["Telemetry", [
        ["Mobile network", "4G"],
        ["Antenna", "SMA female connector, 50 Ω"],
        ["SIM card", "Hinged slot on the rear panel"],
        ["Configuration", "On site, from a laptop over USB"],
      ]],
      ["Power", [
        ["Supply voltage", "9 to 28 V DC"],
        ["Terminal input", "V+ and GND, pins 1 and 2"],
        ["DC jack", "5.5 × 2.5 mm, 2.5 mm centre pin"],
        ["Sensor power", "V+ output at supply voltage when powered from the DC jack"],
        ["Power switch", "On / off"],
      ]],
      ["Enclosure and Environment", [
        ["Dimensions", "88 × 60 × 25 mm (W × H × D)"],
        ["Protection", "IP58"],
        ["Operating temperature", "−20 to 80 °C"],
        ["Mounting", "Side flanges, 10 mm wide, with keyhole slots"],
        ["Terminal block", "8-way, 3.81 mm pitch"],
        ["Indicators", "ACT (red) and SRV (green) LEDs"],
      ]],
      ["Status Lights", [
        ["Setup mode", "ACT flashes every 600 ms"],
        ["Disarmed", "ACT flashes every 6 s"],
        ["Armed", "ACT flashes twice every 3 s"],
        ["Starting or sending", "SRV on"],
        ["Start up or send complete", "SRV off"],
      ]],
      ["Ordering", [
        ["Model", "EDS-Metalog-4G-4CA"],
        ["Matched to your site", "Transmitters, antennas and enclosures, by the EDS team"],
      ]],
    ],
    specNote: "Specifications are subject to change without notice.",
    worksWith: [
      ["services/pump-station-monitoring.html", "Pump Station Monitoring", "Wet well levels, pump runs and alarms, watched around the clock."],
      ["services/real-time-monitoring.html", "Real-Time Monitoring", "Rugged wireless monitoring for the SCADA systems you already run."],
    ],
    cta: { title: "Ask us about Metalog 4G.", lede: "Tell us the site, the instruments and the supply you have. Our team can match transmitters, antennas and enclosures to your site." },
  },
  {
    slug: "uls-b",
    name: "ULS-B",
    icon: "ruler",
    tag: "Split type ultrasonic level transmitter",
    title: "ULS-B Split Type Ultrasonic Level Transmitter | EDS",
    keywords: "EDS-ULS-B ULS B ultrasonic level transmitter ultrasonic level sensor split type non-contact level tank level wet well level",
    lede: "Non-contact level to 15 m. The probe sits over the tank or wet well, and the display stays on the wall where you can read it.",
    description: "EDS ULS-B: a split type ultrasonic level transmitter with an IP68 probe and wall-mounted display. Ranges to 15 m, 4 to 20 mA, Modbus and relays.",
    image: img("uls-b.png"),
    heroCaption: "The wall-mounted transmitter and its IP68 probe.",
    figure: { src: img("uls-b-principle.png"), alt: "Diagram of the probe on top of a tank. Down from the probe face: BD, the blind zone, then D, the distance to the liquid surface. Up from the bottom: L, the level. F, the span, runs from the foot of the blind zone to the bottom, and H, the installation height, from the probe face to the bottom. The output is 20 mA at the top and 4 mA at the bottom.", caption: "BD blind zone, D distance to the surface, L level, F span, H installation height. The output is 4 mA at 0% of the span and 20 mA at 100%." },
    docs: [
      { label: "Datasheet", note: "Specifications, measuring principle, wiring, dimensions, installation and ordering codes.", href: localDoc("eds-uls-b-datasheet.pdf") },
    ],
    highlights: [
      ["ruler", "Up to 15 m", "Probes for 5 m, 10 m and 15 m ranges"],
      ["crosshair", "±0.5% FS", "Accuracy as standard, with a 0.3 class option"],
      ["activity", "4 to 20 mA", "Isolated output, for loads up to 500 Ω"],
      ["cable", "RS485 Modbus RTU", "Isolated, on models ordered with it"],
      ["bell-ring", "Up to four relays", "Rated 250 V AC 8 A or 30 V DC 5 A"],
      ["droplets", "IP68 probe", "With an IP65 wall-mounted transmitter"],
    ],
    intro: [
      "ULS-B measures the level of liquids and bulk solids without touching them. The probe sends an ultrasonic pulse down to the surface and times the echo, so there's nothing in the process to foul or corrode.",
      "It's a split design. The IP68 probe goes over the tank, sump or wet well, and its cable runs back to a wall-mounted transmitter with a display and keypad. So the electronics stay easy to get to.",
      "It's simple to install and look after, and suits most level jobs across water, wastewater and industrial sites.",
    ],
    features: [
      ["Three ranges", "5 m and 10 m probes with a G2 thread, and a 15 m probe with M78 × 2. Choose an ABS or PTFE probe."],
      ["Blind zone from 0.3 m", "No more than 0.3 m on the 5 m probe, 0.35 m on the 10 m and 0.5 m on the 15 m."],
      ["Reads on the wall", "A 128 × 64 LCD on the transmitter shows level or distance, with a keypad below it."],
      ["Outputs to suit", "Isolated 4 to 20 mA as standard. Add isolated RS485 Modbus RTU, and two or four alarm relays."],
      ["AC or DC", "100 to 240 V AC models, or 18 to 28 V DC models for 24 V supplies."],
      ["Cable to 30 m", "The probe cable is 10 m as standard, with 15, 20 and 30 m to order."],
    ],
    scene: {
      nav: "In place",
      heading: "Probe over the well, display on the wall.",
      diagram: "uls",
      list: [
        "The probe looks straight down at the surface, with nothing in the liquid",
        "Keep the highest level below the blind zone, 0.3 to 0.5 m under the probe face",
        "Its cable runs back to the transmitter, 10 m as standard and up to 30 m",
        "4 to 20 mA, RS485 Modbus and relays go on to your PLC, SCADA or logger",
        "Add a Metalog 4G to send the readings over 4G",
      ],
    },
    applications: {
      heading: "Where it works.",
      items: [
        ["fan", "Pump Stations", "Wet well level, with relays for high and low alarms."],
        ["container", "Tanks and Reservoirs", "Storage level in open and closed tanks."],
        ["factory", "Treatment Plants", "Process tanks and sumps at water and wastewater plants."],
        ["boxes", "Bulk Solids", "Material level in silos and hoppers."],
      ],
    },
    fitting: {
      nav: "Installation",
      heading: "Mounting the probe.",
      lede: "Fit the probe with its face square to the surface, and keep the highest level below the blind zone. These are the usual ways to do it.",
      items: [
        ["Flat top tank", "Flange it on a nozzle no taller than 60 mm and at least 100 mm across."],
        ["Arched tank top", "Keep the connection pipe to 60 mm or less, and set the probe a half to a third of the radius in from the wall."],
        ["Open tank", "Hang it from a bracket off a flat wall, with the highest level below the blind zone."],
        ["Wet wells and drainage wells", "Where there's turbulence or something in the way, fit a stilling pipe at least 150 mm inside diameter."],
        ["Bulk solids", "Flange mount it, with the beam square to the surface of the material."],
        ["Threaded entry", "Screw it into a threaded entry on a domed vessel, with the highest level below the blind zone."],
      ],
      note: ["Accessories.", "Stainless steel L brackets in 0.8 m and 1.5 m, and PPH flanges from DN65 to DN200, to order."],
    },
    wiring: {
      nav: "Wiring",
      heading: "Wiring the transmitter.",
      lede: "Everything lands on screw terminals in the transmitter, through M20 cable glands. Relay terminals are fitted only on models ordered with relays.",
      items: [
        ["Probe", "S, G and T take the probe cable's red, black and blue cores."],
        ["4 to 20 mA", "I+ and I−: the isolated current output, for loads up to 500 Ω."],
        ["RS485 Modbus RTU", "A+ and B−: the isolated serial output."],
        ["Relays", "ALM1 to ALM4: two or four relays, rated 250 V AC 8 A or 30 V DC 5 A."],
        ["AC supply", "L and N: 100 to 240 V AC, 50/60 Hz."],
        ["24 V DC supply", "24V+ and 24V−: 18 to 28 V DC."],
      ],
      note: ["Safety.", "Electrical installation must be done by a licensed electrician, to AS/NZS 3000. The E terminal earths the supply, for interference suppression."],
    },
    specs: [
      ["Measurement", [
        ["Measured variable", "Level or distance"],
        ["Method", "Non-contact ultrasonic, echo transit time"],
        ["Range", "0 to 5 m, 0 to 10 m or 0 to 15 m"],
        ["Accuracy", "±0.5% FS (0.5 class standard, 0.3 class optional)"],
        ["Resolution", "1 mm or 0.1% FS, whichever is greater"],
        ["Blind zone", "≤0.3 m (5 m), ≤0.35 m (10 m), ≤0.5 m (15 m)"],
      ]],
      ["Outputs and Display", [
        ["Current output", "Isolated 4 to 20 mA, maximum load 500 Ω, output accuracy 0.2% FS"],
        ["Communication", "Isolated RS485, Modbus RTU (optional)"],
        ["Relays", "Optional, 2 or 4 (SPST), rated 250 V AC 8 A or 30 V DC 5 A"],
        ["Display", "Monochrome LCD, 128 × 64 pixels, in English"],
      ]],
      ["Power and Environment", [
        ["AC models", "100 to 240 V AC, 50/60 Hz, 5 W maximum"],
        ["DC models", "18 to 28 V DC"],
        ["Relative humidity", "10 to 85% RH, non condensing"],
      ]],
      ["Transmitter", [
        ["Mounting", "Wall mounted, remote from the probe"],
        ["Housing", "ABS, IP65"],
        ["Cable entry", "M20 × 1.5 cable glands"],
        ["Operating temperature", "−20 to +60 °C"],
      ]],
      ["Probe", [
        ["Material", "ABS or PTFE"],
        ["Protection", "IP68"],
        ["Thread", "G2 (5 m and 10 m), M78 × 2 (15 m)"],
        ["Cable", "10 m standard; 15, 20 or 30 m, or other lengths, to order"],
        ["Operating temperature", "−20 to +80 °C"],
      ]],
      ["Ordering", [
        ["Model", "EDS-ULS-B"],
        ["Ordering code", "Range and thread, probe material, accuracy, outputs and supply, housing, cable length, accessories"],
        ["Example", "EDS-ULS-B-C-NS-K-SA-WE-10-EA: 5 m, ABS probe, 0.5 class, 4 to 20 mA, 24 V DC, 10 m cable, 0.8 m bracket"],
        ["Accessories", "Stainless steel L brackets, 0.8 or 1.5 m; PPH flanges, DN65 to DN200"],
      ]],
    ],
    dims: { src: img("uls-b-dimensions.webp"), size: [2400, 755], alt: "Dimension drawings. The transmitter from the front: 200 mm wide and 150 mm high, with four cable glands underneath, 30 mm apart. From the back: mounting holes 135 mm apart across and 181 mm apart up and down. The 5 m and 10 m probe: 76 mm across its flange and 129.5 mm tall, with an M32 × 1.5 thread on top and an M60 × 2 or G2 thread below. The 15 m probe: 88 mm across and 207 mm tall, with an M38 × 1.5 thread on top and an M78 × 2 thread.", caption: "Left to right: the transmitter from the front and the back, the 5 m and 10 m probe, and the 15 m probe. Dimensions in millimetres; the probes are drawn at a larger scale than the transmitter." },
    specNote: "Specifications are subject to change without notice.",
    worksWith: [
      ["products/metalog-4g.html", "Metalog 4G", "Sends its 4 to 20 mA or Modbus readings over 4G."],
      ["services/pump-station-monitoring.html", "Pump Station Monitoring", "Wet well levels, pump runs and alarms, watched around the clock."],
      ["services/real-time-monitoring.html", "Real-Time Monitoring", "Rugged wireless monitoring for the SCADA systems you already run."],
    ],
    cta: { title: "Ask us about ULS-B.", lede: "Tell us what you're measuring, how deep it is and the supply on site. We'll match the range, probe, outputs and mounting to your site." },
  },
  {
    slug: "rugged-ultrasonic",
    name: "Rugged Ultrasonic Level Sensor",
    icon: "ruler",
    tag: "Compact ultrasonic level sensor",
    title: "Rugged Ultrasonic Level Sensor, to 30 m | EDS",
    keywords: "EDS rugged ultrasonic level sensor ultrasonic level transmitter non-contact level Modbus RTU solar narrow beam small blind zone wet well level tank level",
    lede: "Non-contact level to 30 m, with a narrow beam for tight spaces. It draws so little power that a solar supply can run it.",
    description: "EDS Rugged Ultrasonic Level Sensor: non-contact level to 30 m, a beam under 12°, ±0.25% FS, Modbus RTU and analogue outputs, under 1.5 W for solar.",
    image: img("rugged-ultrasonic.png"),
    heroCaption: "The M60 body, left, and the G1½ body.",
    figure: { src: img("rugged-ultrasonic-mounts.png"), alt: "Three sensor bodies side by side: a blue body with a G1½ thread under a black cable gland, a grey body with an M60 thread and a blue lock ring, and a grey body on a round flange.", caption: "The G1½ body for 2 m, the M60 body for 5 to 15 m, and the flange body for 20 to 30 m." },
    docs: [
      { label: "Datasheet", note: "Features, specifications, dimensions and mounting options.", href: localDoc("eds-rugged-ultrasonic-datasheet.pdf") },
    ],
    highlights: [
      ["ruler", "Up to 30 m", "Ranges from 3 m to 30 m"],
      ["crosshair", "±0.25% FS", "Accuracy across the range"],
      ["scan-line", "Beam under 12°", "Less trouble from walls and clutter"],
      ["cable", "Modbus RTU", "With digital and analogue interfaces"],
      ["sun", "Under 1.5 W", "Little enough for a solar supply"],
      ["droplets", "IP65 as standard", "IP68 and other ratings to order"],
    ],
    intro: [
      "The Rugged Ultrasonic Level Sensor measures level without touching the liquid. It sends an ultrasonic pulse down to the surface and times the echo, so there's nothing in the water to foul and sediment doesn't affect it.",
      "It's made for long-term deployment in narrow spaces and harsh conditions. Inside is an industrial microcontroller with built-in digital temperature compensation, and it's designed to resist interference.",
      "Modbus RTU and analogue interfaces connect it to the logger, RTU or monitoring system you already run. It draws under 1.5 W, so a solar supply can run it at remote sites.",
    ],
    features: [
      ["Narrow beam", "A beam under 12° cuts out the clutter around it, for a more accurate reading in tight spaces."],
      ["Small blind zone", "0.25 m to 1.5 m depending on range, so it suits narrow spaces and small liquid tanks."],
      ["Three bodies", "G1½ and M60 threaded bodies, and a flange mount for 20 to 30 m."],
      ["Easy to connect", "Digital and analogue interfaces with standard Modbus RTU, for your logger, RTU or SCADA."],
      ["Protected", "Reverse connection and overvoltage protection, in a waterproof design for outdoor sites."],
      ["Simple to install", "It goes in with little civil construction."],
    ],
    scene: {
      nav: "In place",
      heading: "Clear of the walls in a narrow well.",
      diagram: "rugged",
      list: [
        "The sensor looks straight down at the surface, with nothing in the water",
        "A beam under 12° reaches the water clear of the walls",
        "Keep the highest level below the blind zone, 0.25 to 1.5 m under the face",
        "Its cable runs to your logger or RTU, on a 12 to 30 V DC supply",
        "It draws under 1.5 W, so a solar supply can run it",
      ],
    },
    applications: {
      heading: "Where it works.",
      items: [
        ["waves", "Water and Sewage Networks", "Level across urban water and sewage networks."],
        ["leaf", "Environmental Monitoring", "Readings for environmental monitoring and reporting systems."],
        ["container", "Small Tanks and Narrow Spaces", "A small blind zone and a narrow beam suit tight spots."],
        ["solar-panel", "Remote Solar Sites", "Low power, for sites with no mains supply."],
      ],
    },
    fitting: {
      nav: "Mounting",
      heading: "Mounting options.",
      lede: "Choose the body for your range. The threaded bodies screw in or drop through a round hole, and the long range body mounts on a flange.",
      items: [
        ["G1½ body", "G1½ thread or a 47 mm round hole. For the 2 m range."],
        ["M60 body", "M60 × 2 thread or a 61 mm round hole. For 5 m to 15 m."],
        ["Flange body", "M30 × 1.5 thread or a DN80 flange. For 20 m to 30 m."],
      ],
    },
    specs: [
      ["Measurement", [
        ["Method", "Non-contact ultrasonic"],
        ["Measuring range", "3, 5, 8, 10, 12, 15, 20, 25 or 30 m"],
        ["Blind zone", "0.25 m to 1.5 m, depending on range"],
        ["Beam angle", "<12°"],
        ["Accuracy", "±0.25% FS"],
        ["Operating frequency", "20 kHz to 43 kHz"],
        ["Temperature compensation", "Digital, built in"],
      ]],
      ["Power and Interfaces", [
        ["Power supply", "12 to 30 V DC"],
        ["Power consumption", "<1.5 W"],
        ["Interfaces", "Digital and analogue, standard Modbus RTU protocol"],
        ["Electrical protection", "Reverse connection and overvoltage protection"],
      ]],
      ["Housing and Environment", [
        ["Ingress protection", "IP65 as standard, IP68 and other ratings to order"],
        ["Explosion protection", "Ex ia IIB T4 Gb"],
        ["Operating temperature", "−10 °C to 60 °C"],
        ["Housing", "ABS / PVC"],
      ]],
      ["Mounting", [
        ["G1½ body", "G1½ thread or 47 mm round hole, 2 m range"],
        ["M60 body", "M60 × 2 thread or 61 mm round hole, 5 m to 15 m"],
        ["Flange body", "M30 × 1.5 thread or DN80 flange, 20 m to 30 m"],
        ["Size", "G1½ body 55 mm across and 119 mm tall; M60 body 135 mm tall"],
      ]],
    ],
    dims: { src: img("rugged-ultrasonic-dimensions.webp"), size: [919, 738], narrow: true, alt: "Outline drawings of two sensor bodies. Left: the G1½ body, 55 mm across its thread and 119 mm tall. Right: the M60 × 2 body, 135 mm tall.", caption: "Indicative outlines of the G1½ and M60 bodies. Dimensions in millimetres." },
    worksWith: [
      ["products/metalog-4g.html", "Metalog 4G", "Reads its Modbus RTU or analogue output and sends it over 4G."],
      ["products/uls-b.html", "ULS-B", "Split type ultrasonic level, with the display on the wall."],
      ["services/real-time-monitoring.html", "Real-Time Monitoring", "Rugged wireless monitoring for the SCADA systems you already run."],
    ],
    cta: { title: "Ask us about the Rugged Ultrasonic.", lede: "Tell us what you're measuring, how far it is to the surface and how much room there is. We'll match the range, body and interface to your site." },
  },
  {
    slug: "ilab-901",
    name: "iLab 901",
    icon: "flask-conical",
    tag: "Multi-parameter water quality sonde",
    title: "iLab 901 Multi-Parameter Water Quality Sonde | EDS",
    lede: "Up to seven water quality parameters at once, from one rugged sonde and its handheld.",
    description: "EDS iLab 901: a rugged multi-parameter sonde and handheld measuring up to seven water quality parameters at once, with self-cleaning and Modbus RS485.",
    image: img("ilab-901.png"),
    figure: { src: img("ilab-and-sensor.jpg"), alt: "The iLab handheld, with its screen and keypad, beside the iLab 901 sonde and its sensor guard", caption: "The handheld, the sonde and its sensor guard" },
    docs: [
      { label: "Datasheet", note: "Measurements, specifications and dimensions.", href: localDoc("eds-ilab-901-datasheet.pdf") },
    ],
    highlights: [
      ["layers", "Up to seven at once", "Parameters measured together, from a list of thirteen"],
      ["sparkles", "Cleans itself", "So the data stays accurate for longer"],
      ["database", "100,000+ readings", "Stored on the handheld"],
      ["droplets", "IP68 sonde", "Rated to 30 m, with an IP67 handheld"],
      ["cable", "Modbus RS485", "On a 9 to 36 V DC supply or its own lithium cells"],
      ["map-pin", "GPS and USB", "Built in, with Bluetooth as an option"],
    ],
    intro: [
      "The iLab 901 is a multi-parameter sonde for long-term water quality monitoring. Fit it with up to seven sensors, chosen from thirteen measurements, and it reads them all at once.",
      "It cleans its own sensors, so the data stays accurate for longer. Set the sampling interval to suit, and the sonde makes the most of its batteries.",
      "The handheld shows each reading on a 3.5 inch colour screen and stores more than 100,000 of them. GPS and USB are built in, and Bluetooth is an option.",
    ],
    features: [
      ["Seven at once", "One sonde carries physical, electrochemical, optical and ion-selective sensors, picked for the job."],
      ["Cleans itself", "A self-cleaning system keeps the sensors clear, so the iLab holds accurate data for longer."],
      ["Long deployments", "Set the sampling interval to suit, and stretch the time the sonde runs on its own lithium cells."],
      ["Readings in your hand", "A 3.5 inch colour screen with an adjustable backlight shows results live, with fast processing on board."],
      ["Built for the field", "An IP68 sonde and an IP67 handheld with high-impact rubber gaskets and a shape that's easy to hold."],
      ["Located and connected", "GPS and USB are built in and Bluetooth is optional. The sonde speaks Modbus over RS485."],
    ],
    measurements: {
      nav: "Measurements",
      heading: "Choose up to seven of thirteen sensors.",
      lede: "Each iLab 901 is fitted with the sensors your program needs. Conductivity also gives salinity and total dissolved solids.",
      columns: ["Measurement", "Method", "Range", "Resolution", "Accuracy"],
      groups: [
        ["Physical", [
          ["Temperature", "Thermistor", "0 to 60 °C", "0.01 °C", "±0.5 °C"],
          ["Depth", "Pressure", "0 to 61 m", "2 cm", "±0.3%"],
        ]],
        ["Electrochemical", [
          ["pH", "Glass electrode", "0 to 14 pH", "0.01 pH", "±0.1 pH"],
          ["ORP", "Glass electrode", "−1000 to +1000 mV", "1 mV", "±5 mV"],
          ["Conductivity", "Platinum gauze electrode pair", "1 to 2000 µS/cm (K = 1)\n100 µS/cm to 100 mS/cm (K = 10)", "0.1 µS/cm to 0.01 mS/cm, by range", "±3%"],
        ]],
        ["Optical", [
          ["Dissolved oxygen", "Fluorescence", "0 to 20 mg/L (0 to 20 ppm)\n0 to 200%", "0.01 mg/L\n0.1%", "±3% or ±0.3 mg/L, whichever is greater"],
          ["Turbidity", "Light scattering", "0 to 1000 NTU", "0.1 NTU", "±5% or 0.3 NTU, whichever is greater"],
          ["Chlorophyll", "Fluorescence", "0 to 500 µg/L", "0.01 to 0.1 µg/L, by range", "±5% of the signal level of 1 ppb rhodamine B dye"],
          ["Blue-green algae", "Fluorescence", "200 to 300,000 cells/mL", "20 cells/mL", "±10% of the signal level of 1 ppb rhodamine B dye"],
        ]],
        ["Ion-selective", [
          ["Ammonia nitrogen", "Ion-selective electrode", "0.1 to 1000 mg/L-N", "0.01 mg/L-N", "±5% or ±0.2 mg/L"],
          ["Nitrate nitrogen", "Ion-selective electrode", "0.5 to 1000 mg/L-N", "0.01 mg/L-N", "±10% or ±0.2 mg/L"],
          ["Chloride", "Ion-selective electrode", "3 to 1000 mg/L", "0.01 mg/L", "±10% or ±0.2 mg/L"],
          ["Fluoride", "Ion-selective electrode", "0.5 to 1000 mg/L", "0.01 mg/L", "±10% or ±0.2 mg/L"],
        ]],
      ],
      notes: [
        ["With an ion-selective sensor", "The pH working range is 5 to 10 pH, and the sonde is rated to a depth of 10 m."],
        ["Depth", "The depth sensor reads to 61 m. The sonde itself is rated to 30 m."],
        ["Temperature", "The sonde measures in water from 0 to 40 °C, non-freezing."],
      ],
    },
    applications: {
      nav: "Applications",
      heading: "Where it works.",
      items: [
        ["waves", "Rivers, Lakes and Reservoirs", "Online multi-parameter water quality monitoring."],
        ["droplet", "Source Water", "Drinking water sources, groundwater and sea water."],
        ["trees", "Environmental Monitoring", "Long-term water quality records."],
        ["sprout", "Agriculture", "Water quality monitoring for agriculture."],
      ],
    },
    specs: [
      ["Sonde", [
        ["Sensors", "Up to 7 at once"],
        ["Communication", "Modbus, RS485"],
        ["Power supply", "9 to 36 V DC"],
        ["Power draw", "3 W"],
        ["Battery", "8 × 3.6 V lithium cells"],
        ["Protection", "IP68"],
        ["Depth rating", "30 m (10 m with an ion-selective sensor)"],
        ["Measuring temperature", "0 to 40 °C, non-freezing"],
        ["Storage temperature", "0 to 50 °C, non-freezing"],
        ["Size", "90 mm diameter × 640.5 mm long"],
        ["Weight", "3 kg"],
      ]],
      ["Handheld", [
        ["Display", "3.5 inch colour screen, adjustable backlight"],
        ["Data storage", "More than 100,000 readings"],
        ["Positioning", "GPS receiver, built in"],
        ["Interfaces", "USB; Bluetooth optional"],
        ["Power supply", "4 × 3.7 V rechargeable lithium, built in"],
        ["Protection", "IP67"],
        ["Material", "ABS and polycarbonate"],
        ["Operating temperature", "0 to 50 °C, non-freezing"],
        ["Storage temperature", "−15 to 60 °C"],
        ["Size", "203 × 100 × 43 mm"],
        ["Weight", "0.5 kg"],
      ]],
      ["Measurements", [
        ["Fitted at once", "Up to 7"],
        ["Physical", "Temperature, depth"],
        ["Electrochemical", "pH, ORP, conductivity (with salinity and TDS)"],
        ["Optical", "Dissolved oxygen, turbidity, chlorophyll, blue-green algae"],
        ["Ion-selective", "Ammonia nitrogen, nitrate nitrogen, chloride, fluoride"],
      ]],
    ],
    specNote: "Specifications are subject to change without notice.",
    worksWith: [
      ["services/water-quality-monitoring.html", "Water Quality Monitoring", "pH, EC, turbidity and nutrient monitoring, from one sensor to a whole network."],
      ["solutions/environmental-monitoring.html", "Environmental Monitoring", "Water quality, rainfall, temperature and sampling, from the baseline to compliance."],
    ],
    cta: { title: "Tell us what you need to measure.", lede: "Give us the water, the parameters and how long the sonde will be out. We'll match the sensors to your site." },
  },
  {
    slug: "sensor-fort",
    name: "Sensor Fort",
    icon: "shield",
    tag: "Analytical sensor mount for gravity sewers",
    title: "Sensor Fort: Install pH & EC Sensors in a Sewer | EDS",
    lede: "The only mount built to put pH, EC and other analytical sensors in a gravity sewer, and keep them there. Rag has nothing to hold.",
    description: "How to install pH, EC and other water quality sensors in a gravity sewer. Sensor Fort goes in from the lid, parks in the chase and gives rag nothing to hold.",
    image: img("sensor-fort.jpg"),
    heroShape: "tall",
    patent: true,
    heroCaption: "The SF 150, for 150 mm sewers. There's a version for every sewer size up to 350 mm.",
    docs: [
      { label: "Datasheet", note: "SF 150 specifications, sensor fit, sleeves, dimensions and site requirements.", href: localDoc("eds-sensor-fort-datasheet.pdf") },
      { label: "Brochure", note: "The problem, how Sensor Fort works and how it goes in from the lid.", href: localDoc("eds-sensor-fort-brochure.pdf") },
    ],
    highlights: [
      ["shield", "Nothing for rag to hold", "No edge faces the flow, and nothing spans the chase"],
      ["arrow-down-to-line", "In and out from the lid", "One person, no pole and no confined space entry"],
      ["plug", "Your sensors, any maker", "Two bays for sensor bodies up to 28.5 mm across"],
      ["zap-off", "Runs on nothing but your sensors", "No power, no pump and no moving parts"],
      ["ruler", "A version for every sewer size", "From 150 mm to 350 mm in diameter"],
      ["calendar-check", "12 months between visits", "The service interval it's designed for"],
    ],
    intro: [
      "Utilities and industry want to know what's in the sewer: pH, conductivity (EC), dissolved oxygen. The sensors exist. Getting them into a gravity sewer, and keeping them there and reading, has always been the hard part. Rag wraps round anything that faces the flow or crosses it, and fixing hardware in a manhole means confined space entry.",
      "Sensor Fort lies in the open channel across the manhole floor (the chase), where you can see it from the lid. The flow runs through one smooth U, from a flexible feather edge to the stern, where two sensor tips sit in the wake. The cables run inside the walls and leave above the water.",
      "EDS designed Sensor Fort and builds it in Brisbane, drawing on more than 30 years of experience and knowledge of sewers. It needs nothing to run except your sensors: no power, no pump and no moving parts. One person lowers it from the lid, the flow parks it against the outlet wall, and it's designed for 12 months between visits.",
      "There's a version of Sensor Fort for every sewer size from 150 mm to 350 mm in diameter. The SF 150, shown here, is the one for 150 mm sewers.",
      "It can give you flow as well. Add a level sensor to measure the depth of water, and flow is calculated from the depth curve of the Sensor Fort.",
    ],
    glance: {
      heading: "SF 150 at a Glance",
      rows: [
        ["Sewer", "150 mm, with a straight-through manhole"],
        ["Length", "345 mm"],
        ["Width", "146.9 mm, or 154 mm over the flexible lips"],
        ["Height", "175 mm at the stern blocks"],
        ["Sensors", "Two, with bodies up to 28.5 mm across"],
        ["Installation", "From the lid, by one person"],
        ["Power", "None. Fully passive"],
        ["Range", "A version for every sewer size from 150 mm to 350 mm"],
        ["Flow", "With a level sensor, calculated from the Sensor Fort's depth curve"],
      ],
    },
    anatomy: {
      src: img("sensor-fort-parts.jpg"),
      size: [956, 971],
      heading: "Shaped so nothing faces the flow.",
      alt: "Sensor Fort seen from upstream: a teal U-shaped channel with a dark flexible boot at its nose, grey flexible lips along both top edges, and walls that rise at the far end into two stern blocks, where the cables leave. Five parts are numbered.",
      key: ["Flexible feather edge", "One smooth U, every corner a fillet", "Flexible lips seal the top edges", "Stern blocks: nothing spans the chase", "Cables leave above the water"],
      caption: "The SF 150 from upstream. Water runs through the U from the feather edge to the stern, and the sensors lie inside the walls.",
    },
    problem: {
      nav: "The Problem",
      heading: "Four ways to hold a sensor in a sewer.\nNone of them works, and none ever will.",
      lede: "Sewers are hard on sensors. Until now, a sensor in a gravity sewer has been hung, strapped, bolted or pumped. Each way leaves something in the flow for rag to hold, or something more to enter, power and maintain.",
      hazards: [
        ["Rag finds every edge", "Wipes, hair and fibres wrap round anything that faces the flow or crosses it: a probe, a bracket, a cable."],
        ["Fat, grit and surges", "Fat coats, grit scours and storm flows hit hard. A loose sensor gets moved, and an exposed one gets fouled."],
        ["Getting in costs", "Fixing hardware in a manhole means confined space entry: a permit, a trained crew, a standby person and gas testing."],
      ],
      fails: "What doesn't work",
      methods: [
        ["chain", "Swings, and collects rag", "Hung on a Chain or Its Cable", "The probe swings in the flow and collects rag. Sensor manuals warn against hanging a probe in a stream that carries debris."],
        ["ring", "Everything sits in the flow", "Strapped to a Ring in the Pipe", "Rings were made for flow sensors. The probe, its carrier and its cable all sit in the flow, out of sight in the pipe."],
        ["bracket", "Needs entry, then catches rag", "Bolted to a Bracket", "Someone has to enter the manhole to drill and fix it, and the bracket itself becomes a rag catcher."],
        ["cabinet", "More to power, block and maintain", "Pumped to a Cabinet", "A pump, a sample line and a cabinet at the surface: more to power, more to block and more to maintain."],
      ],
      answer: {
        wins: "What does",
        figure: {
          alt: "Sensor Fort in section in the chase of a manhole, with the water moving from left to right. The water runs up a thin flexible edge at the nose, through the smooth channel of the mount and out past the sensor tips at its stern, into the outlet pipe. Strands of rag ride through with the water and catch on nothing. The stern blocks rest on the manhole wall above the outlet, and the cable and tether run up that wall, clear of the water.",
          key: ["Flexible feather edge, pressed onto the chase", "One smooth U, with nothing facing the flow", "Flexible lips seal the top edges", "Stern blocks rest on the wall above the outlet", "Cable and tether leave above the water", "Sensor tips at the stern, in the wake"],
          caption: "The SF 150 in the chase, in section along the centre line with the near wall cut away, drawn from the datasheet. The brown strands are rag, riding through with the flow.",
        },
        eyebrow: "The answer",
        heading: "So EDS built Sensor Fort.",
        lede: "Nothing on the market was built for the job. Sensor Fort is a passive mount, designed from the ground up to hold analytical sensors in a gravity sewer, drawing on more than 30 years of working in them. It's the only solution that puts sensors in a gravity sewer and gives rag nothing to hold. The design is EDS's own, and patent pending.",
        patent: true,
        points: [
          ["Rag", "No edge faces the flow, nothing spans the chase and no cable crosses the water."],
          ["Access", "One person lowers it from the lid. No pole and no confined space entry."],
          ["Position", "The flow parks it against the outlet wall, in the same place every time."],
          ["Upkeep", "It needs nothing to run except your sensors. Designed for 12 months between visits."],
        ],
      },
    },
    works: {
      nav: "How it works",
      heading: "It sits in the manhole chase.",
      lede: "Sensor Fort lies in the chase with its stern blocks against the wall above the outgoing pipe. The flow holds it there, and stainless ballast in the walls keeps it seated. Its shape does the rest.",
      figure: {
        src: img("sensor-fort-lid.jpg"),
        size: [2000, 1474],
        alt: "Looking down into a manhole at Sensor Fort lying in the chase. Water enters at the bottom left and runs through the teal U channel of the mount to the outlet at the top. Two stern blocks rest on the manhole wall, and two black cables and a tether run up the wall from them. Five parts are numbered.",
        key: ["Flexible feather edge pressed onto the chase", "One smooth U channel, nothing facing the flow", "Flexible lips seal the top edges to the chase", "Stern blocks rest on the wall above the outlet", "Cables and tether run up the wall, above the water"],
        caption: "The view from the lid: the SF 150 in the chase of a manhole. Its position can be checked from the lid at every visit.",
      },
      features: [
        ["Lives in the chase", "It sits in the open channel of the manhole, where it can be seen from the lid, not hidden in the pipe."],
        ["Parks itself", "The flow pushes it back until its stern blocks rest on the wall above the outlet. Same place, every time."],
        ["Seals to the chase", "A flexible feather edge and flexible lips press onto the chase floor and walls, so rag can't get behind it."],
        ["Cables out of the water", "The cables run inside the walls and leave through the top of the stern blocks, 172 mm above the invert."],
        ["Sensors in the wake", "The sensor tips sit at the stern face, downstream of every surface, where nothing upstream can hold rag on them."],
        ["Any maker's sensors", "Sleeves fit any maker's sensor, with bodies up to 28.5 mm across in the SF 150, so you choose what suits your site."],
      ],
      note: ["Passive by design.", "There's no power, no moving parts and no electrical parts in the mount. Its shape does the work, and the flow holds it in place."],
    },
    rag: {
      nav: "Rag",
      heading: "Nothing for rag to hold.",
      lede: "Rag catches on four things. Sensor Fort has none of them.",
      labels: ["Rag catches on", "Sensor Fort"],
      rows: [
        ["edge", "An edge that faces the flow", "The leading edge is a 0.8 mm flexible feather edge, pressed onto the chase. The only two edges in the flow both face downstream."],
        ["gap", "A gap it can be pushed into", "The flexible boot and lips seal the mount to the chase, from the leading edge round both top edges. Every inside corner is a fillet."],
        ["span", "Anything that spans the flow", "Nothing crosses the chase. The walls themselves rise into the stern blocks that rest on the manhole wall."],
        ["flutter", "Anything that flutters", "No cable or tether crosses the water. The cables run inside the walls, and the two tether legs run up the manhole wall."],
      ],
      check: {
        heading: "Checked to 0.8 mm",
        stats: [["40,000", "Points scanned"], ["2", "Edges in the flow, both facing downstream"]],
        text: "Every flow-facing surface of the design was ray scanned at 40,000 points for slots, crevices and fins finer than 0.8 mm. Each one is a place where fibres can start a rag ball.",
      },
    },
    compare: {
      nav: "Compare",
      heading: "How it compares.",
      lede: "Sensor Fort beside the common ways of placing an analytical sensor in a gravity sewer.",
      columns: ["Sensor Fort", "Chain or cable", "Ring in the pipe", "Bracket"],
      rows: [
        ["Only the sensor tips meet the flow", true, false, false, false],
        ["Cables kept out of the water", true, false, false, false],
        ["Sealed to the channel, with no gap for rag", true, false, false, false],
        ["Installed from the lid, with no confined space entry", true, true, true, false],
        ["Sits in the same place every time", true, false, true, true],
        ["Takes any maker's sensors", true, true, "Adaptors", true],
      ],
      note: "Rings in the pipe can be fitted from the street with a pole, and may need adaptors for other makers' probes.",
    },
    lid: {
      nav: "Installation",
      heading: "Installed from the lid.",
      lede: "One person. No pole. No confined space entry. Nothing drilled or fixed in the chase.",
      alt: "An animation of Sensor Fort being installed. The mount is lowered on its tether down the manhole wall above the outlet, hanging nose low. Its nose lands in the chase, it lies down pointing upstream, and the flow pushes its stern blocks back against the wall. The tether is then left slack, hung on a step iron.",
      caption: "Going in, from the side. Drawn from the SF 150 datasheet.",
      steps: [
        ["Clip on and lower", "Clip the snap hook to the anchor under the lid, then lower the mount down the wall above the outgoing pipe."],
        ["Nose lands first", "It hangs nose low, so the nose lands in the chase first. Keep lowering and it lies down pointing upstream."],
        ["Parked by the flow", "The stern blocks rest on the wall and the flow holds them there. Hang the spare tether and cables on the step iron."],
      ],
      out: ["Coming out.", "Unclip the tether and lift. The stern rises first and the mount comes up the shaft nose low. Nothing grips the chase, so there's nothing to break free."],
      site: {
        heading: "Where the SF 150 fits",
        alt: "Two drawings of the site the SF 150 needs. From the side: the mount in the chase against the outlet wall, with a straight chase at least 350 mm long, chase walls at least 137 mm high and the top of the outlet no more than 165 mm above the invert. Across the chase: the mount in a U-shaped channel 147 to 153 mm wide.",
        caption: "The chase from the side and across, in millimetres. Measure the chase width, the wall height and the obvert height before you order.",
        note: ["A version for every sewer size.", "Sensor Fort is made for every sewer size from 150 mm to 350 mm in diameter. These figures are for the SF 150, the version for 150 mm sewers. Tell us the size of your sewer and we'll match the version to it."],
        items: [
          "A 150 mm sewer with a straight-through manhole",
          "A straight chase at least 350 mm long to the outlet wall",
          "A chase 147 to 153 mm wide, with walls at least 137 mm high",
          "The top of the outlet pipe (the obvert) no more than 165 mm above the invert",
          "No drop or step at the outlet, with the pipe flush or proud",
          "Precast bases with formed channels suit it best",
        ],
      },
      service: {
        heading: "Serviced at the Surface",
        items: [
          ["Lift out, lower back", "Lift the mount out, service the sensors at the surface and lower it back. Or swap it for a prepared mount."],
          ["12 months between visits", "That's the interval Sensor Fort is designed for. The tether stays on as a slack safety line."],
          ["What no mount can do", "No mount stops biofilm growing or a pH reference ageing, so sensor choice and data checks still apply."],
        ],
      },
    },
    sensors: {
      nav: "Sensors",
      heading: "Fits the sensors you choose.",
      lede: "Choose the sensors that suit your site and your zone. Sensor Fort holds them in the flow, and EDS can log them.",
      figure: {
        src: img("sensor-fort-stern.jpg"),
        size: [1800, 1015],
        alt: "The stern of Sensor Fort, seen from downstream: two sensor tips show low at the end of the channel, one in each wall, and the walls rise into two stern blocks where the cables and tether leave. Three parts are numbered.",
        key: ["Sensor tips at the stern face, in the wake", "Stern blocks, with flat backs on the manhole wall", "Cables and tether leave through the top of the blocks"],
        caption: "The stern of the SF 150. Only the two sensor tips meet the flow, downstream of every surface that could hold rag.",
      },
      stats: [
        ["2", "sensors", "In each mount"],
        ["28.5", "mm", "Largest body, SF 150"],
        ["17", "makers", "With sensors that fit"],
        ["30", "models", "Of 63 surveyed"],
      ],
      note: "From the EDS survey of pH, ORP, four-electrode conductivity and dissolved oxygen sensors, November 2026, for the SF 150. The versions for larger sewers, up to 350 mm, can take larger sensor bodies. Please confirm your sensor with us before you order.",
      makers: {
        heading: "Makers with Sensors That Fit",
        lede: "Sensor Fort takes any maker's sensor in a size that fits. Each of these 22 makers publishes at least one pH, ORP or dissolved oxygen sensor in a size the SF 150 takes, most of them as the standard 12 mm electrode.",
        names: ["ABB", "Aqualabo", "Broadley-James", "Bürkert", "Emerson (Rosemount)", "Endress+Hauser", "Hach", "Hamilton", "Hanna Instruments", "Honeywell", "Ionode", "JUMO", "Knick", "Krohne", "Kuntze", "Mettler Toledo", "ProMinent", "Schneider Electric (Foxboro)", "Sensorex", "SI Analytics", "WTW", "Yokogawa"],
        note: "Listed from the makers' published dimensions, November 2026, separately from the survey above. Not every model from each maker fits, so please confirm your sensor with us before you order. Names and trade marks belong to their owners.",
      },
      sleeves: {
        heading: "Sleeves and Parts for the SF 150",
        rows: [
          ["12 mm", "Threaded sleeve for 12 mm electrodes 120 mm long with a PG13.5 thread"],
          ["22 to 26.7 mm", "Split sleeves for 22.0, 22.9, 25.4, 26.0 and 26.7 mm bodies; the 26.7 mm sleeve also suits 3/4 inch NPT"],
          ["28 to 28.5 mm", "Shims, as these bodies pass the stern ring bare"],
          ["Tail ring, plug", "A tail ring centres the rear of a slim body; a blanking plug closes an unused bay"],
          ["Plug head", "Allow up to 24 mm across the plug head and cable coupling"],
          ["Cable", "Up to 8.5 mm in diameter, laid inside the walls"],
        ],
      },
      notes: [
        ["One format fits all", "pH, ORP, conductivity and dissolved oxygen sensors are all made as 12 mm electrodes, which fit the SF 150."],
        ["Conductivity", "Use a slim four-electrode sensor in the SF 150. Inductive heads need clear water all round, and suit larger sewers."],
        ["Certified for your zone", "The mount has no electrical parts. Sensors and loggers carry their own certification, so you choose the ones certified for your zone."],
      ],
      flow: ["Flow from the same site.", "Each Sensor Fort has its own depth curve, which relates the depth of water to the flow. Add a level sensor to measure the depth, and flow can be calculated from that curve. One site then gives you flow as well as water quality."],
      chain: {
        heading: "A Complete Monitoring Point from One Brisbane Team",
        items: [
          ["shield", "Sensor Fort", "Holds the sensors in the chase and keeps rag off them."],
          ["plug", "Your sensors", "pH, ORP, conductivity or dissolved oxygen, from any maker."],
          ["waves", "A level sensor", "Measures the depth, so flow can be calculated from the Sensor Fort's depth curve."],
          ["radio", "EDS Metalog 4G", "Logs analogue and Modbus instruments and reports over 4G."],
        ],
      },
    },
    applications: {
      nav: "Uses",
      heading: "Where it works.",
      items: [
        ["factory", "Trade Waste", "pH and conductivity at a discharge point or in the receiving sewer."],
        ["route", "Source Tracking", "Paired sites that narrow down where an abnormal discharge enters the network."],
        ["waves", "Saline Ingress", "Conductivity changes that reveal saline water entering the network."],
        ["wind", "Odour and Dosing", "pH and ORP trends that support septicity and chemical dosing studies."],
      ],
    },
    faq: {
      nav: "Questions",
      heading: "Installing pH, EC and water quality sensors in a sewer.",
      lede: "Short answers. The detail is above, and in the datasheet.",
      items: [
        ["How do you install a pH or EC sensor in a sewer?", "Mount it where rag can't catch it. Sensor Fort lies in the chase of a manhole, lowered from the lid by one person on its tether. The sensors lie inside its walls, 15° tip down, with only their tips in the flow at the stern. There's no pole, no confined space entry and nothing drilled or fixed in the chase."],
        ["Why do water quality sensors foul in a sewer?", "Mostly because of how they're held. Rag wraps round anything that faces the flow or crosses it: a probe, a bracket, a cable. Fat coats, grit scours, and storm flows move a loose sensor. Chains, rings, brackets and pumped cabinets all leave something for rag to hold or something more to maintain."],
        ["Which water quality sensors can be installed in a sewer with Sensor Fort?", "Any cylindrical sensor that measures at its tip, from any maker: pH, ORP, four-electrode conductivity (EC) and dissolved oxygen. The SF 150 holds two sensors with bodies up to 28.5 mm across. In our November 2026 survey, 30 of 63 models from 17 makers fit it, and all four types are made as 12 mm electrodes, which fit. The versions for larger sewers can take larger sensor bodies. Check your sensor with us before you order."],
        ["What size sewer does it suit?", "There's a version of Sensor Fort for every gravity sewer size from 150 mm to 350 mm in diameter. Each needs a straight-through manhole with a straight chase. The SF 150, for 150 mm sewers, suits a chase 147 to 153 mm wide, with at least 350 mm of straight chase to the outlet wall."],
        ["Can I measure flow at the same site?", "Yes. Add a level sensor to measure the depth of water, and flow can be calculated from the depth curve of the Sensor Fort. One site then gives you flow as well as water quality."],
        ["Does it need confined space entry?", "No. One person lowers it from the lid on its tether, and lifts it out the same way. Nothing is drilled or fixed in the chase."],
        ["How often do sensors in a sewer need servicing?", "Sensor Fort is designed for 12 months between visits. Lift it out, service the sensors at the surface and lower it back, or swap it for a prepared mount. No mount stops biofilm growing or a pH reference ageing, so sensor choice and data checks still apply."],
        ["Does it need power or a pump?", "No. Sensor Fort needs nothing to run except your sensors. It's passive, with no power, no moving parts and no electrical parts. The sensors connect to your own logger, or to an EDS Metalog 4G, which logs analogue and Modbus instruments and reports over 4G."],
        ["Who makes Sensor Fort?", "EDS (Environmental Data Services) designed Sensor Fort and builds it in Brisbane, Queensland, drawing on more than 30 years of experience in sewer monitoring. The design is EDS's own, and patent pending. Call about it and you talk to the people who designed it."],
      ],
    },
    drawing: {
      alt: "Dimension drawings of the SF 150. From the side it is 345 mm long, with a 47 mm flexible boot at the nose, walls 135 mm high and stern blocks 175 mm high. A sensor lies in its bay 15 degrees tip down, and the cable runs inside the wall and out of the top of the stern block. From upstream it is 146.9 mm wide, or 154 mm over the flexible lips.",
      legend: [["boot", "Flexible nose boot and top strips"], ["route", "Cable route, inside the wall"], ["bay", "Sensor in its bay, 15° tip down"]],
      caption: "The SF 150, for 150 mm sewers, in millimetres: side elevation and the view from upstream.",
    },
    specs: [
      ["General", [
        ["Product", "Sensor Fort SF 150, the version for 150 mm sewers"],
        ["Range", "A version for every sewer size from 150 mm to 350 mm in diameter"],
        ["Function", "Holds two analytical sensors in the chase of a sewer manhole, with only their tips in the flow"],
        ["Sewer", "DN150, straight-through sewer manhole"],
        ["Operation", "Passive: no power, moving or electrical parts"],
        ["Origin", "Designed and built by EDS in Brisbane, Queensland"],
        ["Patent", "Pending. The design is owned by EDS"],
      ]],
      ["Dimensions and Weight", [
        ["Length", "345 mm, boot tip to stern block backs"],
        ["Width", "146.9 mm rigid; 154 mm over the flexible lips"],
        ["Height", "135 mm walls (136.5 mm over the strips); 175 mm stern blocks"],
        ["Mass", "About 2.24 kg before sensors, including 0.95 kg of 316 ballast"],
        ["In water", "About 12.7 N with two sensors (10.7 N empty)"],
      ]],
      ["Materials", [
        ["Body", "High-strength engineering polymer, solid throughout"],
        ["Boot, strips", "Tough, flexible engineering elastomer that holds its seal for years; bonded with an immersion-rated sealant"],
        ["Ballast", "316 stainless flat bar, flush in the wall sides"],
        ["Tether, screws", "316 stainless steel"],
      ]],
      ["Sensor Bays", [
        ["Number", "Two; a blanking plug closes an unused bay"],
        ["Sensor size", "Bodies to 28.5 mm across and 190 mm rigid length, head and gland included"],
        ["Attitude", "15° tip down, tips at the stern face, in the wake of the mount"],
        ["Types", "Any cylindrical sensor that measures at its tip: pH, ORP, four-electrode conductivity, dissolved oxygen"],
        ["Fastening", "A sleeve for each sensor; one clamp bar and one M5 × 16 316 screw hold both"],
      ]],
      ["Flow Surface", [
        ["Shape", "One smooth U from a 0.8 mm feather edge to the stern face; every concave corner is a fillet"],
        ["Edges in flow", "Two, and both face downstream"],
        ["Seal", "Flexible boot flared to 154 mm, 0.5 mm below the invert; flexible lips on both top edges"],
        ["Surface check", "Ray scanned at 40,000 points for slots, crevices and fins finer than 0.8 mm"],
        ["Hydraulics", "Floor lifted about 2 to 3 mm; the cheeks narrow the channel at the stern"],
        ["Flow", "With a level sensor, flow can be calculated from the depth curve of the Sensor Fort"],
      ]],
      ["Cables and Tether", [
        ["Cable route", "Inside the walls, out of the top of the stern blocks 172 mm above the invert, then up the manhole wall"],
        ["Cable size", "Up to 8.5 mm; no ports, clamps or screws"],
        ["Tether", "Two 3 mm 316 legs from the stern blocks, a 5 mm quick link, 3 mm 316 main tether and snap hook"],
        ["Anchor", "316 eye bolt below the frame, or the top step iron, as the asset owner allows"],
      ]],
      ["Installation", [
        ["Access", "From the lid by one person; no pole, no confined space entry, nothing fixed in the chase"],
        ["Position", "In the chase pointing upstream, stern blocks on the outlet wall above the obvert"],
        ["Retention", "The flow holds it to the wall and the ballast seats it; the tether is a slack safety line"],
        ["Site", "Straight chase 147 to 153 mm wide and at least 350 mm long; walls at least 137 mm high; obvert no more than 165 mm above the invert"],
      ]],
      ["Service", [
        ["Method", "Lift out, service at the surface and lower back, or swap for a prepared mount"],
        ["Interval", "Designed for 12 months between visits"],
        ["Sensor care", "No mount stops biofilm or reference ageing; sensor choice and data checks still apply"],
        ["Hazardous areas", "No electrical parts; sensors and loggers carry their own certification"],
      ]],
    ],
    specNav: "Specs",
    specNote: "Dimensions are in millimetres. Masses and weights in water are calculated from the SF 150 design, and don't include sensors, loggers or cables unless stated. Specifications may change as the product develops.",
    worksWith: [
      ["products/metalog-4g.html", "Metalog 4G logger", "Logs analogue and Modbus instruments, and reports over 4G."],
      ["services/water-quality-monitoring.html", "Water Quality Monitoring", "pH, EC and more, from one sensor to a whole network."],
      ["services/trade-waste.html", "Trade Waste Monitoring", "pH and conductivity at the discharge point."],
    ],
    cta: { title: "Tell us about your sewer and your sensors.", lede: "Give us the sewer diameter, the chase width, wall height and obvert height, and the sensors you want to use. We'll confirm which size suits, the fit and the sleeves, and we're happy to talk about a trial." },
  },
  {
    slug: "msfm-s2-5t",
    brand: "detectronic",
    name: "MSFM S2.5T",
    icon: "gauge",
    tag: "Area velocity flow meter",
    keywords: "MSFM 2.5 S2.5 MSFM S2.5 area velocity sewer flow meter Detectronic",
    title: "MSFM S2.5T Area Velocity Flow Meter by Detectronic | EDS",
    lede: "The area velocity flow meter our fleet runs on: battery powered, certified for Zone 0 and built for raw sewage.",
    description: "Detectronic MSFM S2.5T area velocity flow meter: velocity, depth, temperature and on-board flow, ATEX and IECEx Zone 0. Supplied, hired and installed by EDS.",
    image: img("s2.5-04-small-766x1024.png"),
    docs: [
      { label: "Datasheet", note: "Sensors, logging, power and approvals.", href: localDoc("detectronic-msfm-s2-5t-datasheet.pdf") },
      { label: "Manual", note: "Set-up, installation in pipes and channels, and maintenance.", href: localDoc("detectronic-msfm-s2-5t-manual.pdf") },
    ],
    highlights: [
      ["gauge", "Area velocity", "Velocity 0.03 to 4 m/s, depth to 3.5 m"],
      ["thermometer", "Water temperature", "0 to 50 °C, a clue to infiltration"],
      ["calculator", "Flow on board", "And a pulse to run a sampler"],
      ["signal", "4G LTE", "Logs every 1 to 60 minutes"],
      ["battery-full", "15+ weeks a charge", "At 2-minute logging"],
      ["shield-check", "Zone 0", "ATEX and IECEx certified"],
    ],
    intro: [
      "The MSFM S2.5T is a self-contained, battery-powered flow meter for raw sewage, industrial effluent and stormwater. It works in combined sewers, storm sewers and open channels, with no weir or flume.",
      "One sensor at the bottom of the pipe measures velocity, depth and water temperature. The meter works out the flow, logs every 1 to 60 minutes and sends its readings over 4G LTE.",
      "It's the meter our sewer flow fleet runs on, so the advice comes from the people who install it. Buy it, hire it, or have us run it for you.",
    ],
    features: [
      ["Three readings, one sensor", "Velocity from dual piezoelectric elements, depth from hydrostatic pressure, and water temperature, which also corrects the other two."],
      ["Flow worked out on board", "A second processor calculates flow from depth, velocity and the shape of the pipe or channel."],
      ["Samples in proportion to flow", "Each time a set volume has passed, it sends a pulse to an automatic sampler."],
      ["Temperature finds infiltration", "Groundwater or tidal water getting into a sewer changes its temperature as well as its flow."],
      ["A second depth, if you want one", "Add a LIDoTT ultrasonic level sensor and depth is measured two ways, each logged on its own channel."],
      ["Built for the manhole", "Sealed to IP68 with Mil-spec connectors, in a protection frame that fixes to the step irons."],
    ],
    scene: {
      nav: "In the manhole",
      heading: "Logger in the shaft, sensor in the pipe.",
      diagram: "msfm",
      list: [
        "The meter hangs high in the shaft, on the step irons or a fixing spike",
        "Its sensor sits on a stainless ring at the bottom of the pipe, facing into the flow",
        "One sensor measures velocity, depth and water temperature",
        "Flow is worked out in the meter and logged every 1 to 60 minutes",
        "Readings go out over 4G LTE, as often as every 15 minutes",
      ],
    },
    field: {
      nav: "Installation",
      heading: "How it goes in",
      lede: "Good data starts with the right spot in the pipe and a careful install.",
      figure: { photo: "msfm-sensor-flow", alt: "An MSFM area velocity sensor on its band at the bottom of an incoming sewer line, its yellow cable running out through the flow", caption: "An MSFM sensor installed by EDS at the bottom of an incoming line, measuring depth and velocity.", pos: "50% 45%" },
      list: [
        "Sited away from bends and side inlets, where the flow runs straight",
        "In a round pipe, the sensor rides a stainless ring locked inside the pipe, with a scissor expander in larger pipes",
        "In a rectangular channel, it sits on a bracket about a third of the way across",
        "The cables are tied along the ring and taped smooth, so rag has nothing to catch on",
        "Once it's in, the readings are checked against a reference velocity meter and a dip with a ruler",
      ],
    },
    applications: {
      nav: "Uses",
      heading: "Where it works.",
      items: [
        ["waves", "Sewer Flow Surveys", "Short I&I studies and long-term programs in gravity sewers."],
        ["thermometer", "Inflow and Infiltration", "Flow and water temperature together show where water gets in."],
        ["triangle-alert", "Combined Sewer Overflows", "Flow in the sewer, with an ultrasonic level sensor at the overflow."],
        ["test-tubes", "Trade Waste and Sampling", "A pulse to a sampler each time a set volume has passed."],
      ],
    },
    faq: {
      nav: "Questions",
      heading: "Common Questions",
      items: [
        ["Do I need a weir or flume?", "No. The MSFM S2.5T measures velocity and depth in the pipe or channel as it is, and keeps up as storms or production change the flow."],
        ["What pipes and channels does it suit?", "Round pipes, and rectangular and trapezoidal channels. The meter works out the flow from its depth, velocity and the size you enter. For other shapes, ask us."],
        ["How long does the battery last?", "The sensors run off a 12 V rechargeable lithium-ion pack: more than 15 weeks at 2-minute logging, or 30 weeks or more at 5-minute logging. The pack's voltage is logged, so a swap can be planned before it runs low, and it changes on site with an Allen key. The logger has its own internal battery, with a typical life of five years."],
        ["Can it run a sampler?", "Yes. It works out the flow on board and sends a pulse to an automatic sampler each time a set volume has passed, for flow-proportional sampling. In a hazardous area, the sampler must be certified too."],
        ["Where does the data go?", "On an EDS program, the readings arrive in EDS FlowSense. The meter can also report to Detectronic's own DetecData portal. It sends every 15 minutes, hourly, daily, weekly or monthly."],
        ["Can I hire one?", "Yes. The MSFM S2.5T is in our hire fleet for temporary flow surveys. Or take Data as a Service: we choose the sites, install and maintain the meters, and deliver validated data."],
      ],
    },
    specs: [
      ["Velocity", [
        ["Type", "Dual piezoelectric elements"],
        ["Range", "0.03 to 4.00 m/s"],
        ["Resolution", "1 mm/s"],
        ["Linearity", "± 1 %"],
        ["Accuracy", "± 2.5 % FS; ± 1 % in the calibrated range, 0.05 to 2.00 m/s"],
      ]],
      ["Depth", [
        ["Type", "Hydrostatic pressure"],
        ["Range", "0 to 3.5 m"],
        ["Resolution", "1 mm"],
        ["Linearity", "0.1 % BSL"],
        ["Accuracy", "± 0.2 % FS; ± 0.1 % in the calibrated range, 0.03 to 2.00 m"],
      ]],
      ["Temperature", [
        ["Type", "Current derived resistance bridge"],
        ["Range", "0 to 50 °C"],
        ["Accuracy", "± 1 °C"],
      ]],
      ["Optional LIDoTT Level", [
        ["Type", "Piezo-ceramic ultrasonic, temperature compensated"],
        ["Range", "0 to 1.5 m"],
        ["Accuracy", "± 2 mm"],
      ]],
      ["Logging and Communications", [
        ["Logging interval", "1 to 60 minutes"],
        ["Memory", "512k solid state, up to 60k per channel"],
        ["Storage", "Rotating, or until full"],
        ["Network", "4G LTE (LTE-M and NB-IoT)"],
        ["Reporting", "Every 15 minutes, hourly, daily, weekly or monthly"],
        ["Flow calculation", "On board: circular, rectangular or trapezoidal channels"],
        ["Pulse output", "Flow proportional, for an automatic sampler"],
      ]],
      ["Power", [
        ["Sensor battery", "12 V ATEX lithium-ion pack, rechargeable"],
        ["Battery life", "30+ weeks at 5-minute logging; 15+ weeks at 2-minute"],
        ["Battery pack life", "5 years typical"],
        ["Logger battery", "Internal lithium pack, user replaceable, 5 years typical"],
      ]],
      ["Enclosure and Environment", [
        ["Operating temperature", "−20 to 60 °C"],
        ["Protection", "IP68 / NEMA 6P"],
        ["Connectors", "IP68 Mil-spec"],
        ["Dimensions", "530 × 213 × 150 mm maximum, with battery pack and frame"],
        ["Weight", "8.5 kg with battery pack, frame and sensors on 10 m cables"],
      ]],
      ["Approvals", [
        ["ATEX", "Sira 19ATEX2255X"],
        ["Marking", "II 1G Ex ia IIB T4 Ga, Ta −40 to 60 °C"],
        ["IECEx", "IECEx SIR 19.0078X"],
      ]],
    ],
    specNote: "Figures from Detectronic's datasheet. Battery life depends on the logging and reporting intervals.",
    worksWith: [
      ["services/sewer-flow-monitoring.html", "Sewer flow monitoring", "Temporary and permanent programs, run by our crews."],
      ["services/equipment-rental.html", "Equipment rental", "The MSFM S2.5T is in our hire fleet."],
      ["flowsense.html", "EDS FlowSense", "Hosted data, hydrographs, alarms and export."],
      ["open-channel-flow-calculator.html", "Open channel flow calculator", "Flow from depth and velocity, for six shapes."],
    ],
    cta: { title: "Ask us about the MSFM.", lede: "Buy it, hire it, or have our crews run it for you. Tell us about your sites and we'll come back with pricing and a plan." },
  },
];

/* ------------------------------------------------------------------ */
/* FlowSense                                                           */
/* ------------------------------------------------------------------ */
export const flowsense = {
  title: "Your whole sewer network, on one platform.",
  lede: "Live operations, infiltration and inflow, pump stations and calibrated hydraulic models, all on one validated record.",
  // The Network Overview under the hero, and the key figures beneath it.
  stage: {
    shot: "overview",
    alt: "The FlowSense Network Overview: a headline of where the network stands, over an aerial map with the sites that need attention named on it, then four status figures and one timeline of the last 24 hours and the next 72.",
    caption: "The Network Overview opens on an aerial of your network, with a headline of where it stands and the sites that need attention named on the map. It refreshes every sixty seconds.",
  },
  // The showreel under the hero: seven of the platform's screens side by
  // side, the one in the middle lit. Each is [screen, its name on the tab,
  // the section of this page that explains it]; the line under the reel is
  // that section's own heading unless a fifth entry gives another. The Pump Station Manager's is its film of the
  // 3D wet well ("film"), which plays while it is the one on show and holds
  // the reel for longer. `live` are the sites on the Overview's map
  // that are waiting on someone (x and y as % of the screen), ringed here.
  reel: [
    ["overview", "Network Overview", "monitor"],
    ["psm", "Pump stations in 3D", "psm", "film", "Your pump station in 3D, through its highest flows. Only on FlowSense."],
    ["blockage-watch", "Blockage Watch", "blockage-watch"],
    ["flow-analytics", "Flow Analytics", "usual"],
    ["heat-map", "I/I Heat Map", "engineer"],
    ["rtk-calibration", "Model calibration", "modelling"],
    ["report-builder", "Reports", "reports"],
  ],
  live: [[60.4, 13.29], [63.71, 19.71], [67.68, 33.5], [61.47, 18.14], [63.35, 24.07], [70.09, 17.07], [71.03, 36.57]],
  facts: [
    ["60", "s", "refresh rate across the whole network"],
    ["5", "", "ways to connect your SCADA, with nothing installed on it"],
    ["8", "", "blockage signatures, six of them from a level reading alone"],
    ["16", "", "engineering tools on one GIS canvas, by project and scenario"],
  ],
  // The narrated video tour is sent on request, not shown on the site (EDS,
  // 11 November 2026: it tells competitors too much). `request` is what the
  // enquiry arrives naming, so EDS knows the visitor is asking for the video.
  video: {
    heading: "Take the video tour.",
    lede: "A 13-minute narrated tour of every screen. Tell us who you are and we'll send it to you.",
    action: "Request the video",
    request: "FlowSense video tour",
  },
  // Three products in one, and the purchase each one takes the place of.
  layers: {
    heading: "Three products, one database.",
    lede: "Each layer is normally bought separately, with a spreadsheet in between. In FlowSense they share one database, one set of units and one timeline. The figure in the board paper is the reading in the chamber, and you can trace one to the other in your browser.",
    items: [
      ["activity", "Monitor", "Live fleet status, site detail, alarms, telemetry and battery health, rainfall context, and early warning of blockages weeks before a pipe surcharges.", "Replaces the logger vendor's portal"],
      ["chart-line", "Analyse", "Rainfall-derived infiltration and inflow in kilolitres, dry weather flow profiled, depth and velocity hydraulics, catchment flow balance and data quality scores.", "Replaces spreadsheets and manual I&I studies"],
      ["drafting-compass", "Engineer", "Project workspaces for calibrated rainfall response (RTK) models, a dynamic wave network model, the I/I heat map, and the cost per kilolitre of infiltration removed.", "Replaces a modelling consultancy engagement"],
    ],
    // under the three layers: the cost comparison is the value case's worked
    // example. The user kept this line on 6 December 2026 when the rest of
    // the FlowSense pricing came off; no rates, fees or terms beside it.
    value: { stat: "6×", text: "Bought separately, the same tools cost about six times as much at 50 sites, on published prices. Built and delivered in Australia, for Australians." },
  },
  // The tour: one stop per screen, in the order the platform's own menu
  // runs (Monitor, Analyse, Engineer, Deliver). `group` labels the first stop
  // of each part. `shots` are [name, alt], laid out by `layout`: one screen,
  // a `stack` (the second overlapping the first), two `beside` each other,
  // a `column` (one above the other), `wide` (across the page under the
  // copy) or `tall` (a phone beside the copy).
  tour: [
    {
      id: "monitor", group: "Monitor", heading: "Sites that need attention, listed first.",
      lede: "The Overview opens on an aerial of your network, with a headline of where it stands and the sites that need attention named on the map. Filter the map by what is wrong, then click through to the site.",
      points: [
        ["Four figures and one timeline", "Alarms, offline sites, telemetry health and battery alerts, over the last 24 hours and the next 72. Alarms to acknowledge are kept apart from any still breaching."],
        ["Since you last looked", "One line on what changed since your last visit: alarms raised, blockage warnings, sites gone quiet."],
        ["Needs attention, worst first", "One row per site with its reason: alarms newest first, then recent failures, then the backlog."],
        ["Where it is", "Every site on aerial imagery, ringed amber while an alarm waits and red while one is breaching. Rain radar is one click away."],
      ],
      layout: "single", shots: [["network-map", "The map on the FlowSense Network Overview: every site on aerial imagery, the sites that need attention named beside it, and the Layers panel narrowing it to alarms, telemetry and hydraulic risk."]],
    },
    {
      id: "forecast", heading: "Overflows forecast before the storm.",
      lede: "FlowSense reads the rain forecast for each site against what that site did in past storms. It names the pipe the rain will take past its capacity, how many hours away that is, and how much water will have nowhere to go.",
      points: [
        ["An overflow, with its lead time", "The site forecast past capacity comes first: its peak, the hours of warning and the volume to absorb."],
        ["Capacity that is measured", "Read from the site's own depth and flow record where it can be, and from the pipe where it can't."],
        ["Little headroom, said plainly", "A site that holds, but only just, is named with what would push it over."],
        ["72 hours of rain, then scored", "Hourly rain for each site's own grid cell from the ECMWF ensemble. Each outlook is kept and marked against the rain that fell."],
      ],
      layout: "single", shots: [["forecast", "The FlowSense 72-hour forecast: the site expected to overflow first, with its peak, lead time and volume, then sites with little headroom and each site's own rain trigger."]],
    },
    {
      id: "usual", heading: "Each site compared with its usual pattern.",
      lede: "FlowSense compares each site's latest hour with its usual pattern for that day and time, learnt from its own record. It says plainly when a site is running above or below.",
      points: [
        ["Small departures stay quiet", "A move under 10% isn't called out, so the list isn't a wall of amber."],
        ["No reading, no verdict", "A site whose newest reading is more than a day old gets no verdict, not a guess."],
        ["Weather is not a fault", "Rain in the last day is shown beside the verdict, so a rise after rain is never read as a problem."],
        ["Every channel, not only flow", "The list shows whatever a site measures: pH, conductivity, rain, gas, pump runs, power."],
      ],
      layout: "single", shots: [["flow-analytics", "The FlowSense Flow Analytics page: a card for every site with its 24-hour trend, latest readings and status."]],
    },
    {
      id: "sites", heading: "One page per site, laid out for what it measures.",
      lede: "A gravity sewer, a pump station, a trade waste discharge and an overflow chamber each get one page, laid out for what that site measures. Every chart zooms, pans and exports, and the link you send a colleague opens the same view.",
      points: [
        ["A tile for each measurement", "Set against this time yesterday, with the daily volume, the hours it is based on, and the logger."],
        ["Pumps read as states", "A pump shows how long and how often it ran, never an average."],
        ["Any window on one time axis", "Each measurement has its own pane, with pump runs and alarms drawn as lanes on the same axis."],
        ["Honest about gaps", "Every trace breaks where the logger went quiet, rather than drawing across the gap."],
      ],
      layout: "stack", shots: [["site-page", "A FlowSense site page: the verdict against usual beside the site's name, then tiles for flow, depth, velocity and temperature."], ["site-month", "A month of flow, depth, velocity and temperature on one time axis in FlowSense, with the late November storms standing out on every trace."]],
    },
    {
      id: "fleet", heading: "Failing loggers flagged before they stop.",
      lede: "A monitoring program fails quietly. A battery flattens, a modem stops answering, and the quarter's report is already wrong. FlowSense watches the fleet itself, and puts what needs attention first.",
      points: [
        ["A replace-by date for every battery", "Projected from the site's own discharge trend and battery chemistry. A dying logger becomes a planned visit."],
        ["Late, judged site by site", "Offline means a site missed its own delivery deadline, so a twice-daily logger is never reported late at hour three."],
        ["Alarms that say whether it's weather", "Threshold, no data and pump condition rules alert the people you name once, by email, SMS or phone. Each says what tripped, with a triage note that sets it against the rain and the site's usual range."],
        ["Monday, in the inbox", "Each reader gets a summary of their own network, waiting at the start of the week."],
      ],
      layout: "stack", shots: [["fleet-health", "FlowSense Fleet Health: every logger on the account with its battery, delivery record and a replace-by date."], ["alarms", "The FlowSense alarm queue: every rule that has tripped, unanswered first, with a triage note under an alarm that reads it as weather, not a fault."]],
    },
    {
      id: "blockage-watch", heading: "Blockages found in dry weather, weeks before they overflow.",
      lede: "A sewer drains almost empty overnight, and an obstruction shows in that trough long before anyone rings the council. Blockage Watch reads it twice a day, sets rain aside, and runs on every gravity sewer you monitor without being asked.",
      points: [
        ["A decision, ranked", "What needs a decision first, with its case number, then the sites behaving normally."],
        ["The call that saves a crew", "The level is up because more water is arriving: increased load, not an obstruction. No jetting."],
        ["The numbers behind it", "Overnight level and its trend, the headroom left in the pipe, evidence strength and dry days judged."],
        ["Tested on your own history", "A one-click backtest replays the detector against the overflows already in your register. The hit rate you see is yours."],
      ],
      layout: "beside", shots: [["blockage-watch", "FlowSense Blockage Watch: a site coming off the list, with its score, the numbers behind it and its case, and the clear sites folded below."], ["blockage-case", "A Blockage Watch case file in FlowSense: the verdict on its score ladder, the key numbers, and every night of evidence behind it."]],
    },
    {
      id: "pump-condition", heading: "Pumps that are slipping, and why.",
      lede: "PSM measures what each pump delivers on every cycle. A pump that is slipping, or running long past its usual time, is named with its likeliest cause and a drawing of the station.",
      points: [
        ["What is wrong, in words", "Here Pump 1's output has fallen 16% since August, to 17.2 L/s on dry days against 20.3."],
        ["Five tabs, one station", "Overview, Flow, Pumps, Wet weather and Data. Wet weather sets each peak arrival against the pumps."],
        ["The likeliest cause", "A finding says what PSM saw and what most likely explains it, and stops where the record stops."],
        ["Where to look", "The station is drawn with the parts to check numbered in order, first to last."],
      ],
      layout: "single", shots: [["pump-condition", "Pump condition in the FlowSense Pump Station Manager: a finding that Pump 1's output has fallen since August, its likeliest cause, and the other causes weighed against the record."]],
    },
    {
      id: "analyse", group: "Analyse", heading: "Infiltration and inflow, in kilolitres.",
      lede: "“This catchment is wet” is not a business case. A volume, a peak, a lag and a percentage over dry weather flow is. FlowSense separates the storm from the sewage beneath it and reports what the difference is worth, per catchment and per storm.",
      points: [
        ["A baseline that moves", "Dry weather flow from dry days only, split by day type, so a weekend or wet winter is never blamed on the storm."],
        ["The three-way split", "Sanitary flow, groundwater infiltration and rainfall-derived inflow add up exactly to the metered total."],
        ["Catchment closure", "Upstream against downstream, aligned on travel time, so you know how much of the flow is accounted for."],
        ["A price on the water", "Volumes priced at your own treatment and pumping rates, carried into the capital plan unchanged."],
      ],
      layout: "column", shots: [["ii-figures", "The infiltration and inflow figures for one site in FlowSense: peak inflow, volume in kilolitres, percentage over dry weather flow, lag, dry weather flow and night baseline."], ["rdii-hydrograph", "An RDII hydrograph in FlowSense: measured flow in blue, the modelled dry weather baseline dashed beneath it, and the rainfall-derived inflow in red."]],
    },
    {
      id: "data-quality", heading: "Data checked before it's used.",
      lede: "Every figure in FlowSense rests on the record being sound. So it scores the record first, names the weak channel, and shows its working when it repairs anything.",
      points: [
        ["Depth against velocity", "Every depth and velocity pair over the window, coloured by flow. Silt, surcharge, backwater and a failing meter each leave a different shape."],
        ["Three scores, named for what they score", "Operator health, telemetry and anomalies, with each channel's completeness and gaps listed, not averaged away."],
        ["The full QARTOD test battery", "Gross range, climatology, spikes, rate of change, flatlines and cross-channel residuals, each with a recommended repair."],
        ["Repairs never overwrite a reading", "Filled gaps live only in the analysis and the export. The reading the instrument produced is always there to go back to."],
      ],
      layout: "beside", shots: [["scattergraph", "A FlowSense scattergraph of depth against velocity, coloured by flow, with the correlation, ranges and sample count beneath it."], ["site-diagnostics", "FlowSense site diagnostics: operator health, telemetry and anomaly scores, with each channel's completeness, gaps and last reading."]],
    },
    {
      id: "engineer", group: "Engineer", heading: "Infiltration and inflow mapped pipe by pipe.",
      lede: "FlowSense traces infiltration and inflow along the gravity network, by catchment and flow direction, and fades what rests on thin evidence. The result: a ranked list of pipes worth sending a camera down.",
      points: [
        ["Seven methods", "You choose, and the platform says where your data can't support one. One reads level alone."],
        ["Along the pipes", "Severity follows the way the sewer drains, not a circle drawn round a meter."],
        ["Tested on itself", "Each meter is hidden in turn, and the map reports how often it still names that meter's band."],
        ["Your GIS, as supplied", "The council's sewer layer loads from the file it came in, and the map exports as an A4 report."],
      ],
      layout: "wide", shots: [["heat-map", "The FlowSense I/I heat map: severity painted along the sewer network over aerial imagery, with the inspection priority list of the pipes most likely to be sources."]],
    },
    {
      id: "modelling", heading: "Calibrated sewer models you can run again.",
      lede: "FlowSense runs calibration, validation and a dynamic wave network model as a project your engineers keep. When the question comes back next year, you run it again instead of commissioning it again.",
      points: [
        ["Every storm scored on its own", "Simulated peak within 15% below to 25% above observed, and event volume within 10% below to 20% above, to the CIWEM Code of Practice."],
        ["Honest about its own ceiling", "Measured inflow carries noise from the baseline, so the workspace shows the best possible score beside the one achieved."],
        ["Dynamic wave hydraulics", "Pipes, pumps, gates and control rules, run from the network's own dry weather state and exported to EPA SWMM 5."],
        ["The capital plan", "Options ranked by net present value, benefit-cost ratio and cost per kilolitre removed."],
      ],
      tools: ["I/I Heat Map", "RTK Calibration", "RTK Validation", "Hydraulics", "Scattergraph", "Pump Station", "Overflow Forecast", "Capital Plan", "Compliance", "Catchment Model", "Dry Weather Flow", "Events", "Data Scrubbing", "QA and QC", "Compare", "Export"],
      toolsNote: "Sixteen tools on a GIS canvas, organised by project and scenario.",
      layout: "single", shots: [["rtk-calibration", "A rainfall response (RTK) calibration scored in FlowSense: the fit score beside the best score available on this record, and each storm scored separately."]],
    },
    {
      id: "reports", group: "Deliver", heading: "Seven report templates, from the same record.",
      lede: "Seven templates, each written for a different reader and generated from the same validated record, under your logo. The quarterly pack stops being a fortnight of copying charts.",
      points: [
        ["A template for every reader", "Executive summary, flow totals, flow analysis, engineering diagnostic, site investigation, network performance, and pump stations."],
        ["Context, not just totals", "Each period is set against five other windows, including the same weeks last year."],
        ["In the inbox, by the calendar", "Daily, weekly or monthly by email, each over whole days, so one issue compares with the last."],
        ["Feeds on a schedule", "CSV by SFTP or FTPS, CSV or JSON by MQTT, with run history. A failed send never skips a window."],
      ],
      layout: "beside", shots: [["report-builder", "The FlowSense report builder: template, sections, sites and period, previewed before anything is exported."], ["report", "A generated FlowSense executive summary: headline figures, the network's daily volume stacked by site, and telemetry health for every site."]],
    },
    {
      id: "ask", heading: "Ask questions in plain words, with the working shown.",
      lede: "The assistant answers from your own record, in sentences. FlowSense does the arithmetic and the assistant only writes, so every figure in an answer is matched to the data before you read it.",
      points: [
        ["Only your record", "It reads what your login can see: sites, alarms, pump stations, blockage cases, rain and logger health."],
        ["Every figure checked", "The line under an answer counts its figures and says each one matches the look-ups beneath."],
        ["The data, one click down", "Open the look-ups an answer came from and read the rows for yourself."],
        ["It drafts, you decide", "Describe an alarm rule in a sentence and the form opens filled in. Nothing is saved until you press the button."],
      ],
      layout: "single", shots: [["ask", "The FlowSense assistant answering which pump stations need attention and why, with a line saying every figure in the answer matches the data below it."]],
    },
    {
      id: "field", heading: "Works on a phone, with field notes beside the data.",
      lede: "Your account works on a phone, with nothing to install and no second licence. What the crew finds sits beside the data it explains, where next year's engineer will find it.",
      points: [
        ["Notes with photographs", "Observation, maintenance and calibration notes, with photos and video from the phone in the crew's pocket."],
        ["Surveys that write the paperwork", "The pre-installation survey fills in the inspection report, manhole diagram included."],
        ["A link for the contractor", "A single-use link with no login opens one job and nothing else. What they find comes back as a field note, photographs attached."],
        ["The instrument's history", "Zero checks, reference readings and meter comparisons kept against the site, for the year somebody asks."],
      ],
      layout: "tall", shots: [["phone", "The FlowSense Network Overview on a phone: the headline of where the network stands, the map, and a tab bar for the pages used most."]],
    },
  ],
  // The showpiece. PSM is the oldest idea in EDS and one of the most used
  // tools in FlowSense. The pins sit on the screen at fractions of its width
  // and height, each in its panel's own white space so it hides no text;
  // check them after the brochure is replaced.
  psm: {
    eyebrow: "Pump Station Manager",
    heading: "Pump station flow without a flow meter.",
    lede: "PSM works out station flow from two records most pump stations already keep: the pump runs and the wet well level. Nothing is added to the station. Then it shows you the station at work, as a live 3D model. It's only on FlowSense, and no other platform gives this level of oversight and information on a pump station. EDS has built PSM on that idea since 1991.",
    // The film: the FlowSense 3D wet well playing a storm day back, filmed
    // from the 4 December 2026 build (src/assets/video/flowsense-psm-storm).
    film: {
      name: "flowsense-psm-storm", width: 1246, height: 1060,
      heading: "Watch your pump station in 3D, at its highest flows.",
      text: "No other platform lets you watch a pump station like this. PSM shows the wet well as a 3D model, live or played back through its wettest day or highest inflow, so you see where the station is under most load and which pump is slowing. Here, at a demonstration station, 85 mm of rain falls, the flow arriving climbs from about 6 L/s to 55, and the second pump cuts in to hold the level.",
      label: "Film of the FlowSense Pump Station Manager playing a storm day back on a 3D model of a wet well. Rain falls on the station, the sewage arriving rises from about 6 to 55 litres a second, both pumps run, and a timeline under the model shows inflow, pump runs, well level and rain through the day.",
      watch: [
        ["A slowing pump, in plain sight", "Each pump's flow is drawn at the rate it's delivering, so one falling behind shows as you watch."],
        ["Rain as hard as it fell", "Rain from the record falls on the model at the rate it fell, and the ground stays wet after."],
        ["Every flow at its own rate", "The sewer's fall and the rising main move in step with what's arriving and what's pumped."],
        ["Any day, at a click", "Play the last 24 hours, the wettest 24 hours, the highest inflow, or any of the period's top days."],
      ],
    },
    shot: ["psm", "The FlowSense Pump Station Manager: one station with four answers under its name, a line on what needs a person, its five tabs and period, and the wet well as a 3D model."],
    pins: [
      ["Four answers first", "Right now, keeping up, pump health and storm cover, in plain words under the station's name.", 31, 27.6],
      ["The wet well, as a 3D model", "Turn it, or switch to a section. The level, the set-points, what the sewer brings in and what the rising main carries.", 31, 71],
      ["What needs a person", "Anything else worth a look is one line, linked to its evidence.", 54, 39.7],
      ["One period for every figure", "Each tab answers for the period you choose, from a day to twelve months.", 66, 48.2],
    ],
    trace: {
      title: "Two slopes and a well volume are enough.",
      text: "One slope gives the inflow, the other gives what each pump is actually delivering today. Here is how the wet well level at one station can run over five hours.",
      rise: "Filling as sewage arrives", fall: "Emptying as the pumps run",
    },
    points: [
      ["Station flow without a flow meter", "Inflow from the wet well level, plus volume pumped, starts and run hours, with the well itself in kilolitres. No chamber work, no meter to buy, no confined space entry."],
      ["Pump delivery measured, not rated", "Each pump's delivery is the median of its measured days, set against its nameplate or its own first month. Pumps sharing a rising main are never judged against their ratings added up, since together they deliver less."],
      ["Pump condition, with the time each pump has left", "On dry days each pump is compared with its own reference. A slow decline, a sudden drop or a stopped pump raises a finding and an alarm. Remaining useful life is given as a range, to ISO 13381-1."],
    ],
    more: {
      heading: "What else the record tells you.",
      items: [
        ["Wet weather, storm by storm", "Each wet spell with its rain, what arrived above a typical dry day, and its peak arrival against what the pumps were measured pumping."],
        ["A balance that adds up", "Pumped out is set against what arrived, run by run and over whole pump cycles, with the well's own change stated."],
        ["Surcharge and overflow events", "Each time the well rides above its band or reaches its overflow is recorded as an event, with its start and end."],
        ["Every cause weighed", "A fall in output opens each likely cause, ranked against the record, and a drawing of the station that numbers where to look."],
        ["Checks sent to the crew", "A crew with no login can be sent the checks by link. What they read and find is judged at once."],
        ["A report for every station", "The pump station performance report, built from the same record, plus findings in the weekly email."],
      ],
    },
    quote: ["There is nothing on our SCADA that gives us this level of information and oversight of our pump station.", "A council running the Pump Station Manager on its pump stations"],
    link: ["services/pump-station-monitoring.html", "Pump station monitoring by EDS"],
  },
  connect: {
    heading: "Works with your loggers and SCADA.",
    lede: "Nothing here asks you to replace an instrument or start your record again. Several logger brands, two SCADA systems and a decade of spreadsheets land in one account and read as one network.",
    in: ["Your loggers, collected by EDS, from several manufacturers", "Your SCADA sends, by HTTPS push or MQTT, with nothing installed on it", "We read your system by API, on a schedule", "We collect your files from your SFTP or FTPS server", "You drop files into an SFTP folder we host for you", "Reviewed CSV import, staged and checked before it lands"],
    record: ["Field time kept, never the time it was collected", "Duplicates dropped, so anything can be safely re-sent", "All or nothing: no half loaded day, ever", "Unknown tags wait for a person to map them, not a guess"],
    out: ["Back to your SCADA, on a schedule", "CSV by SFTP or FTPS, CSV or JSON by MQTT", "A read API and signed webhooks, for your historian or BI stack", "Model exports: EPA SWMM 5, GeoJSON, Excel", "Branded reports, PDF and CSV, under your name", "Everything, on exit: your record leaves with you"],
    note: "Commissioned with you. We set up every connection with your IT or SCADA people, using documents written for them. A connection isn't done until a reading has arrived and been checked.",
  },
  // What sets FlowSense apart, straight under the showreel. Each item is
  // [title, text, the section of the page that shows it]; `compare` is the
  // label on the link to the competitive brochure in `docs`.
  apart: {
    compare: "How FlowSense compares",
    heading: "Eight things you won't find together elsewhere in Australia.",
    lede: "No other platform sold in Australia carries a reading the whole way, from the chamber to the capital plan, on one record and in one subscription. Each of these answers a question an authority is asked every year.",
    items: [
      ["One record, end to end", "The reading in the chamber and the figure in the board paper are the same number, never retyped.", "connect"],
      ["Blockages read from the pipe", "Eight dry weather signatures that name the mechanism and the action, backtested on your own overflows.", "blockage-watch"],
      ["Your pump station in live 3D", "The wet well as a 3D model, from the level and run signals you already have. See where the station is under load and which pump is slowing.", "psm"],
      ["Infiltration that adds up", "Sanitary, groundwater and rainfall-derived flow, summing exactly to the metered total.", "analyse"],
      ["Models you keep", "Storm-by-storm calibration, a dynamic wave network and a costed plan, in one workspace.", "modelling"],
      ["Data both ways", "Five ways in from your SCADA, and the validated record back out.", "connect"],
      ["Every number shows its working", "“How this is calculated” on the figures that matter, naming the method and the standard.", "standards"],
      ["Room for the whole team", "Unlimited users, role-based access, and admin you can hand to your own people.", "questions"],
    ],
  },
  standards: {
    heading: "Every calculation cites its standard.",
    lede: "Each calculation in FlowSense cites the standard it follows, where your reviewer can read it. The list comes from the running software, so a standard nothing uses can't appear on it. Tests against the code check it on every release.",
    items: [
      ["drafting-compass", "CIWEM UDG Code of Practice (2017)", "Storm-by-storm calibration acceptance bands, and dry weather flow as a daily pattern for each type of day."],
      ["droplets", "WEF MOP FD-6 and WPCF MOP No. 36", "Dry weather flow as sanitary flow plus groundwater infiltration, from qualifying dry days only."],
      ["ruler", "WSA 02 Sewerage Code of Australia", "Self-cleansing velocity, level of service checks, and Colebrook-White friction for each pipe."],
      ["cloud-rain", "AR&R 2019 and AS/NZS 3500.3", "Areal reduction factors, design rainfall temporal patterns, and the Rational Method for ungauged subcatchments."],
      ["list-checks", "QARTOD", "The quality control tests and flag vocabulary used to score each record before it is trusted."],
      ["git-branch", "EPA SWMM", "Dynamic wave routing, and the three-component RTK method for rainfall-derived infiltration and inflow."],
      ["fan", "ISO 13381-1", "A pump's remaining useful life, counted down to a stated limit and given with its uncertainty."],
      ["scale", "NSW Liquid Trade Waste Guidelines (2021)", "Trade waste charges: the annual fee, usage, excess mass and pH charges, on a trade waste account."],
    ],
    methods: ["Saint-Venant", "Preissmann slot", "Manning", "Colebrook-White", "Muskingum-Cunge", "Rational Method", "Nash-Sutcliffe", "Kling-Gupta", "Theil-Sen", "Hampel", "Matérn 3/2 Gaussian process", "ISO 8601 on every boundary", "WCAG 2.1 AA contrast"],
    methodsNote: "Published methods implemented rather than approximated.",
    instruments: "The instruments EDS supplies are certified. The Detectronic LIDoTT range is MCERTS certified for flow metering and rated ATEX and IECEx Zone 0 for hazardous atmospheres. A certified meter keeps its certification when its readings reach FlowSense, which stores the field time and the raw value.",
    note: "FlowSense is built to these standards and tested against them on every release.",
    assurance: [
      ["server", "Hosted in Sydney", "DigitalOcean's Sydney region, backed up nightly."],
      ["lock", "Encrypted in transit", "Current TLS, with strict transport security."],
      ["shield-check", "Two-factor sign-in", "Time-based codes, to RFC 6238, which EDS can require by role."],
      ["users", "Access down to the channel", "Roles, pages, sites and channels, set by you."],
      ["scroll-text", "A full audit trail", "Who signed in, viewed, changed and exported, kept for at least a year."],
      ["key-round", "Tokens that only write", "A leaked token cannot read a stored value."],
    ],
    clientsHeading: "Since 1991, EDS has measured water and wastewater for",
    clientsNote: "Logos are of organisations EDS has supplied, monitored or worked for since 1991.",
  },
  faq: [
    ["Who owns the data?", "You do. Export it in open formats, and if you cancel at renewal, all of it goes with you."],
    ["Do we need to install anything?", "No. FlowSense runs in the browser on desktop, tablet and phone. Connecting your SCADA needs no agent, connector or gateway on your systems, and FlowSense has no control path into them."],
    ["Does it only work with EDS instruments?", "No. FlowSense is vendor independent. It can collect from your own loggers, or take data from your SCADA by HTTPS, MQTT, API, SFTP or FTPS."],
    ["Where is the data hosted, and how is it secured?", "In Australia, in DigitalOcean's Sydney region. Sign-in supports two-factor codes, and you set each person's access down to individual sites and channels. An audit trail records every sign-in, view, change and export."],
    ["Can the data go back into our SCADA or historian?", "Yes. By scheduled CSV files over SFTP or FTPS, MQTT messages to your broker, or a read API. Signed webhooks fire when an alarm is raised or cleared, a forecast puts a site at risk, or Blockage Watch flags a blockage."],
    ["How many people can use it?", "Unlimited users, with role-based access, and admin you can hand to your own team."],
    ["What does Blockage Watch not do?", "It's a statistical early warning from each sensor's own history. It says the pipe reaching that sensor is behaving differently, for a reason rain doesn't explain. It doesn't locate the obstruction, and can't see one downstream of the meter."],
    ["How do we get started?", "Ask us for a walkthrough using your own sites. We'll demonstrate FlowSense live and show you the working behind every number on the screen."],
  ],
  docs: [
    { label: "Platform overview", note: "The short introduction: what FlowSense does, from the instrument in the pipe to the board paper.", href: localDoc("eds-flowsense-platform-overview.pdf") },
    { label: "Platform brochure", note: "The whole platform at a glance, in 21 pages: the screens, the 72-hour forecast, alarms, pump condition and the assistant.", href: localDoc("eds-flowsense-brochure.pdf") },
    { label: "Detailed brochure", note: "The longer read: each screen explained, and how Blockage Watch and the Pump Station Manager reach a verdict.", href: localDoc("eds-flowsense-platform-brochure.pdf") },
    { label: "Platform datasheet", note: "The technical reference: every way data gets in and out, the engineering tools, the standards and where the boundaries sit.", href: localDoc("eds-flowsense-datasheet.pdf") },
    { label: "Features and benefits", note: "What FlowSense does to monitor, analyse and engineer a sewer network.", href: localDoc("eds-flowsense-features-and-benefits.pdf") },
    { label: "The value case", note: "Monitoring, modelling, alerting and the infiltration study in one platform, where most authorities buy the four separately.", href: localDoc("eds-flowsense-value-case.pdf") },
    { label: "The business case", note: "For a budget bid or funding application: the problem, options, cost, return and risk, with a worksheet and wording to lift into a council report.", href: localDoc("eds-flowsense-business-case.pdf") },
    { label: "Competitive brochure", note: "Why depth and velocity together matter, and how FlowSense compares with ADS, StormHarvester and Kallipr.", href: localDoc("eds-flowsense-competitive-brochure.pdf") },
    { label: "Connecting your SCADA", note: "The five ways readings get in, with ports and setup. For engineering, control systems and IT teams.", href: localDoc("eds-flowsense-connecting-your-scada.pdf") },
    { label: "Sending data to your SCADA", note: "The four standing feeds back out to your SCADA, historian or reporting tools.", href: localDoc("eds-flowsense-data-to-scada.pdf") },
    { label: "Industry paper: One Platform, Many Sources", note: "The case for bringing every logger brand and your SCADA data onto one platform, with the savings costed.", href: localDoc("eds-industry-paper-one-platform-many-sources.pdf") },
  ],
};

/* ------------------------------------------------------------------ */
/* About                                                               */
/* ------------------------------------------------------------------ */
export const about = {
  // the home page's paragraph: the founding, then what the one team does
  // (from `approach.lede`), since the hero already says largest supplier and
  // the heading says Australian owned
  homeIntro: "Graham and Cynthia Harper founded EDS in Queensland in 1991. Today we make instruments, install and maintain them with our own crews, and deliver the data. One team answers for all of it.",
  // under the client marks on the about page (the FlowSense page has its own, which adds that the marks do not mean use of FlowSense)
  clientsNote: "Logos are of organisations EDS has supplied, monitored or worked for since 1991.",
  intro: [
    "Graham and Cynthia Harper founded Environmental Data Services (EDS) in Queensland in 1991. Today we're Australia's largest supplier of monitoring equipment to the water and wastewater industry, and still Australian owned.",
    "We also supply instruments and services to mining, manufacturing, power and processing. Our team covers every part of environmental monitoring, from the manhole to the final report.",
    "Our purpose is simple: to give you data you can trust, and the confidence to act on it. We build the instruments, the platform and the field services that make that possible.",
  ],
  mission: [
    "We judge our equipment and our service by one thing: did you get the outcome you needed? Behind that is real curiosity about how networks behave, and the engineering to measure them properly.",
    "Good environmental decisions need good data. We give organisations the tools and the insight to make them, and a more sustainable future follows.",
  ],
  timeline: [
    ["Early 1970s", "Elite Electronics", "Graham Harper began building businesses in electronics."],
    ["Early 1980s", "ELPRO", "Graham started ELPRO, now one of the world's largest SCADA suppliers."],
    ["1991", "EDS is founded", "Graham and Cynthia Harper established EDS in Queensland, with the release of its flagship product, the Pump Station Manager (PSM)."],
    ["1990s", "Bureau of Meteorology loggers", "Graham developed the EDS data logger for the Bureau of Meteorology, still in use today, then moved into flow with the Marsh-McBirney range, now Hach."],
    ["2001–02", "Amberley Fire Training Facility", "EDS built the facility under Graham's leadership."],
    ["2003", "Defence facility contract", "EDS began servicing and monitoring the Australian Defence facility, under a contract still in place."],
    ["2005", "A founder's legacy", "Graham sadly passed away. EDS has continued to grow under Cynthia's leadership."],
    ["2015", "Transurban", "EDS began looking after Transurban, a client ever since."],
    ["2022–23", "Goulburn Valley Water, Kilmore", "EDS monitored sewer flow at 10 sites in Kilmore, supporting Goulburn Valley Water's infrastructure planning and management."],
    ["2023", "Sydney Water panel provider", "EDS was awarded a five-year panel contract to supply sewer flow and level instruments to Sydney Water."],
    ["2023", "North East Water", "EDS monitored sewers and rainfall at 15 sites over eight weeks, giving North East Water high-resolution data for infrastructure planning."],
    ["2023", "Townsville City Council, Wulguru & Pallarenda", "EDS installed and ran sewer monitoring at 34 sites over 12 weeks, to inform the council's infrastructure planning."],
    ["2023–24", "Yarra Valley Water gauge calibrations", "EDS calibrated long-term sewer flow gauges across multiple Yarra Valley Water sites, keeping the data reliable for modelling and planning."],
    ["2023–24", "Cairns Regional Council monitoring stations", "EDS installed and maintains long-term sewer monitoring stations, giving the council continuous flow and water quality data."],
    ["2025", "Wingecarribee Shire Council", "EDS installed 15 short-term sewer flow gauges across the Mittagong and Robertson catchments."],
    ["2026", "Transurban service provider", "EDS was awarded a service provider contract with Transurban, a client since 2015, to service and maintain key tunnel infrastructure."],
    ["Today", "Australia's largest supplier", "EDS is now Australia's largest supplier of equipment for the water and wastewater industry. It was also awarded the largest sewer monitoring project in Australia in recent years."],
  ],
  approach: {
    heading: "Instruments, crews and data, from one team.",
    lede: "We make instruments, represent leading manufacturers, install and maintain them with our own crews, and deliver the data. One team answers for all of it, so there's never anyone else to call.",
    items: [
      ["cpu", "Maker and representative", "We design and build our own loggers and sensors, and represent Detectronic, ORI, Hach, Beadedstream and others."],
      ["hard-hat", "Our own field crews", "Engineers and technicians trained in installation, maintenance and calibration, working from four offices and travelling Australia-wide."],
      ["shield-check", "Certified for hazardous areas", "Intrinsically safe equipment certified under ATEX and IECEx, including Zone 0 instruments for sewers."],
      ["badge-check", "Data you can defend", "ISO-compliant data validation, with continuous QA/QC and calibration checks throughout every program."],
      ["waves", "One platform", "Readings arrive in EDS FlowSense, built and supported in Australia, or go straight to your own SCADA and systems."],
      ["key-round", "Your data, always", "Full access to the data we collect, in open formats, through FlowSense or by API."],
    ],
  },
  founder: { name: "Cynthia Harper", role: "Co-founder, Environmental Data Services", text: "EDS continues to strive to deliver the level of service and professionalism that was part of Graham's founding ethos." },
  // Photographs from EDS sites on the about page: `sitePhoto` sits above the
  // client's words beside the opening text (it was on the home page until
  // November 2026), and `field` is the mosaic (the first photo is the large
  // one).
  sitePhoto: { photo: "crew-confined-space", alt: "Two crew in hi-vis beside an entry tripod set over an open manhole on a gravel track in bushland, with a confined space warning sign in the foreground", caption: "A crew set up for a confined space entry, with the tripod over the manhole and the warning sign out.", pos: "42% 50%" },
  field: {
    heading: "Our crews on site.",
    lede: "Sewers, chambers, cabinets and poles: the sites our crews instrument, visit and keep reporting.",
    photos: [
      { photo: "sewer-av-meter", alt: "An area velocity flow meter on a mounting band at the invert of a sewer, seen from the manhole above, with wastewater flowing over it", caption: "An area velocity flow meter in the channel of a sewer." },
      { photo: "site-crew-manhole", alt: "A manhole in a park, with an access hatch behind a safety rail and a white van parked beyond it", caption: "A site visit." },
      { photo: "telemetry-pole-solar", alt: "A solar panel and a telemetry enclosure mounted on a pole beside a monitoring site", caption: "A solar-powered telemetry site.", pos: "50% 18%" },
      { photo: "sewer-sensors-chamber", alt: "A sewer chamber with a level float and an area velocity sensor installed in the flow", caption: "Level and velocity sensors in a chamber." },
      { photo: "telemetry-cabinet", alt: "An open site cabinet with a data logger, a modem and a power supply mounted inside", caption: "Inside a site cabinet.", pos: "50% 62%" },
    ],
  },
  quote: { text: "EDS helped us design and implement a user friendly and rugged sewer monitoring program that was completely remote. The level of service and professionalism received by EDS is always leading the industry.", who: "Tony Cockrel", org: "DERM" },
};

/* ------------------------------------------------------------------ */
/* Selling points shared across pages                                  */
/* ------------------------------------------------------------------ */
// The three ways to work with EDS, shown on the services and products pages. `topic` and `mode` pre-fill the enquiry form (see contactHref()).
export const ways = {
  heading: "Buy it, hire it, or let EDS run it.",
  lede: "However you fund your program, you get the same instruments, our own crews from four offices and FlowSense. Pick the way that suits your budget and timeline.",
  items: [
    {
      mode: "buy", icon: "package", title: "Buy", line: "Own the instruments",
      text: "Choose from one of Australia's largest ranges of monitoring instruments, built by EDS or the manufacturers we represent.",
      points: ["Supply, installation and commissioning", "On-site audits and calibration", "Training for your staff"],
      link: ["products/index.html", "Browse products"], topic: "Product pricing", cta: "Request pricing",
    },
    {
      mode: "hire", icon: "calendar-clock", title: "Hire", line: "For a study or a season",
      text: "Short- and long-term hire from the EDS fleet, installed by you or by trained EDS crews.",
      points: ["Flow meters, samplers and loggers", "Custom packages for difficult sites", "Expert advice on the right setup"],
      link: ["services/equipment-rental.html", "Equipment rental"], topic: "Equipment Rental", cta: "Start an enquiry",
    },
    {
      mode: "managed", icon: "database-zap", title: "Data as a Service", line: "No capital outlay",
      text: "EDS selects the sites, installs and maintains the equipment and validates the data continuously. You pay for data you can rely on, with nothing to own.",
      points: ["99.95% data availability", "Continuous QA/QC and calibration", "Real-time alerts in FlowSense"],
      link: ["services/data-as-a-service.html", "How DaaS works"], topic: "Sewer Flow Data as a Service", cta: "Start an enquiry",
    },
  ],
};

// Outcomes from EDS projects, each told elsewhere on the site (the data
// analysis and works verification pages, the about timeline and the white
// papers). Each is shown on the service and solution pages listed in
// `services`, two at most.
export const results = [
  {
    stat: "$6M", label: "treatment plant expansion avoided", who: "Regional council",
    text: "Twenty short-term flow meters and on-site rain gauges showed three subcatchments carried 65% of the I&I. Capital went into relining and inflow reduction instead, and peak wet weather flows fell 35% within two years.",
    services: ["inflow-infiltration-studies", "sewer-flow-monitoring", "rainfall-monitoring"],
  },
  {
    stat: "34", label: "sites installed and operated in 12 weeks", who: "Townsville City Council",
    text: "Sewer monitoring across the Wulguru and Pallarenda catchments, to inform the council's infrastructure planning and management.",
    services: ["sewer-flow-monitoring", "wastewater-monitoring"],
  },
  {
    stat: "24 h", label: "until flows were back at baseline after relining", who: "Coastal network",
    text: "After cleaning and relining, our flow profiles showed the network back to baseline within a day, confirming full capacity was restored.",
    services: ["data-analysis-reporting", "rehabilitation-verification", "asset-network-assessment"],
  },
  {
    stat: "15", label: "sites of sewer flow and rainfall monitoring in eight weeks", who: "North East Water",
    text: "High-resolution sewer flow and rainfall monitoring, giving the utility the data it needed for infrastructure planning.",
    services: ["rainfall-monitoring", "sewer-flow-monitoring", "wastewater-monitoring"],
  },
  {
    stat: "40%", label: "less variation in depth and flow during rain", who: "Metropolitan utility",
    text: "Monitoring after relining showed far less variation in wet weather. The works had cut infiltration, and the model's predicted improvement was real.",
    services: ["rehabilitation-verification"],
  },
  {
    stat: "30%", label: "less spent on unnecessary relining", who: "Regional NSW council",
    text: "Reliable flow data mapped inflow severity across catchments. CCTV inspections and rehabilitation budgets went where they were needed, and compliance targets came sooner.",
    services: ["network-assessment", "data-analysis-reporting", "asset-network-assessment"],
  },
];

// What monitoring saves (value.html), and its strip on the home page. Every
// figure comes from EDS's own results above, the white papers or the
// industry paper "One Platform, Many Sources", which cites the public
// sources named with each stake. No court penalties or fines: the user
// took the NSW EPA figures off on 2 December 2026. FlowSense pricing stays
// off the site altogether (6 December 2026). The estimator starts from the industry paper's worked
// example for a 40-site regional utility, and every figure can be changed.
export const savings = {
  title: "What Monitoring Saves",
  // the line on its card on Resources and in the site search
  card: "Put in your own figures and see what monitoring saves a year, and how soon it pays for itself.",
  pageTitle: "What Sewer Monitoring Saves | EDS",
  description: "How good flow data pays its way: overflows caught, capital deferred and repairs aimed where they count. EDS results, public figures and a savings estimator.",
  heading: "Monitoring that saves more than it costs.",
  lede: "One overflow caught, one upgrade deferred or one relining program aimed in the right place usually outweighs the monitoring that found it. Here's the evidence, and a way to check it on your own network.",
  // the results shown, by their stat, in this order
  results: ["$6M", "30%", "40%"],
  stakes: {
    heading: "What good data saves.",
    lede: "Public figures from Australian utilities, each with its source.",
    items: [
      ["17×", "How much cheaper Sydney Water found it to find and fix I&I than to build the storage and pipes to carry it.", "Sydney Water, Wet Weather Overflow Monitoring Program synthesis report, 2024"],
      ["$400,000", "A month in avoided costs from Sydney Water's sewer level sensors, which catch about 20 blockages a month before they overflow.", "Infrastructure Magazine, November 2023"],
      ["$0", "Added cost for Unitywater to bring 17 treatment plants on four SCADA brands into one control room. It deferred spending on bandwidth and SCADA licences.", "Utility Magazine"],
      ["Up to 50%", "Of the flow in an older sewer during a storm can be stormwater and groundwater, pumped and treated at your cost.", "Industry data, in our July 2025 white paper"],
    ],
    note: "The sources and the working are in our industry paper, One Platform, Many Sources.",
  },
  sources: {
    heading: "Where the savings come from.",
    lede: "The money is rarely in the monitoring itself. It's in what the data lets you stop doing.",
    items: [
      ["siren", "Overflows caught early", "A level alarm or a Blockage Watch flag costs far less than a spill, its clean-up and the regulator's response.", "services/blockage-overflow-alarms.html", "Blockage and overflow alarms"],
      ["landmark", "Capital deferred", "Measured I&I shows whether you need a bigger plant or a few targeted repairs. One council avoided a $6M expansion.", "services/inflow-infiltration-studies.html", "Inflow and infiltration studies"],
      ["crosshair", "Repairs aimed where they count", "About 20% of a network usually carries 80% of the I&I. Find that 20% and the rest of the budget stays put.", "services/network-assessment.html", "Network assessment"],
      ["badge-check", "Works proved", "Before and after flows show whether the relining worked, so contractors are paid for results.", "services/rehabilitation-verification.html", "Rehabilitation verification"],
      ["truck", "Fewer trips to site", "Loggers that live in the manhole with no cabinet or power, and sensors fitted from the lid with no confined space entry.", "products/index.html", "Our instruments"],
      ["clock", "Hours given back", "Every logger brand and your SCADA in one place, so engineers stop moving data between portals. Pump stations become flow sites with no meter to buy.", "flowsense.html", "EDS FlowSense"],
    ],
  },
  // the estimator: groups of fields, each [key, label, unit, default, hint]
  estimator: {
    heading: "Check it on your own network.",
    lede: "Start from the conservative figures in our industry paper for a 40-site regional utility, then put in your own. Nothing you type leaves this page.",
    groups: [
      { legend: "Overflows", fields: [
        ["spills", "Overflows caught before they spill", "a year", 1, "A blockage or surcharge found by an alarm in time"],
        ["spillCost", "Cost of one overflow", "$", 200000, "Clean-up, reporting and response. Put in your own figure."],
      ] },
      { legend: "Time on data", fields: [
        ["staff", "Engineers and analysts", "people", 4, "Who export, clean and line up monitoring data"],
        ["hours", "Hours each spends on it", "a week", 2, "Before any analysis starts"],
        ["consult", "Consultant hours on the same", "a year", 160, "Data handling on a temporary program"],
        ["rate", "Hourly rate, fully loaded", "$", 150, "Use your own rate"],
      ] },
      { legend: "Lost data and licences", fields: [
        ["storms", "Storms lost to unnoticed faults", "a year", 2, "A sensor that stopped reading and nobody saw"],
        ["stormCost", "Cost of each lost storm", "$", 20000, "Redeployment, longer monitoring and model rework"],
        ["portals", "Logger portals retired", "portals", 2, "Once FlowSense reads those loggers directly"],
        ["portalCost", "Cost of each portal", "$ a year", 6000, ""],
      ] },
      { legend: "One-off savings", fields: [
        ["pumps", "Pump stations on SCADA", "stations", 6, "Flow from the wet well level and pump runs, with no meter"],
        ["meterCost", "Cost of a flow meter at each", "$", 5000, ""],
        ["capital", "Capital works deferred or avoided", "$", 0, "A plant upgrade or a duplicate main the data shows you don't need yet"],
      ] },
    ],
    cost: ["cost", "What the monitoring costs you", "$ a year", "Instruments, crews and FlowSense, or a Data as a Service fee. Leave it blank if you don't have a price yet."],
    out: {
      year: "Estimated saving a year",
      once: "Plus one-off savings of {n}",
      lines: [["spills", "Overflows caught"], ["time", "Time on data"], ["storms", "Storms not lost"], ["portals", "Portals retired"]],
      returnH: "For every $1 a year on monitoring",
      returnV: "{n} back",
      payback: "Pays for itself in {n}",
      noCost: "Add what the monitoring costs you to see the return. No price yet? We'll quote your network.",
      note: "An estimate on your figures, not a quote or a promise. The starting figures are the industry paper's worked example; a year is 50 working weeks.",
    },
    copy: "Copy a link to these figures",
    copied: "Link copied",
    copyFailed: "Couldn't copy the link",
    reset: "Start again",
  },
  docs: [
    ["The FlowSense value case", "An analytics portal, modelling software, an alerting layer and an I&I study in one platform, with the working shown.", localDoc("eds-flowsense-value-case.pdf")],
    ["One Platform, Many Sources", "The savings from one platform for every logger brand and your SCADA, with the public sources.", localDoc("eds-industry-paper-one-platform-many-sources.pdf")],
    ["Measuring the Invisible Problem", "How I&I monitoring avoided a $6M treatment plant expansion.", localDoc("eds-white-paper-measuring-the-invisible-problem.pdf")],
  ],
  cta: {
    title: "Check the arithmetic on your own network.",
    lede: "Tell us your site count and what a spill costs you. We'll put your numbers beside every comparison, on one page.",
    product: "Savings estimate",
  },
  // the strip on the home page: three figures and the way to the page
  home: {
    heading: "Monitoring that saves more than it costs.",
    items: [
      ["$6M", "treatment plant expansion avoided", "Regional council, EDS I&I study"],
      ["30%", "less spent on unnecessary relining", "Regional NSW council"],
      ["17×", "cheaper to find and fix I&I than to build capacity", "Sydney Water, 2024"],
    ],
    link: "What monitoring saves",
  },
};

// How a monitoring program runs, on the service pages marked `process: true`.
export const programSteps = [
  ["map", "Scope and Site Selection", "Agree what the data has to answer, then choose sites by their hydraulics, not their convenience."],
  ["hard-hat", "Install and Commission", "Trained EDS crews install intrinsically safe instruments, Australia-wide, and check every site before it goes live."],
  ["activity", "Monitor and Validate", "Readings arrive over 4G into FlowSense, with continuous QA/QC and alarms when something changes."],
  ["file-chart-column", "Report and Recommend", "Validated data and a report that shows where the problems are and what to fix first, or a feed into your model by API."],
];

// The four industries EDS works for, shown under the opening text on the
// about page (on the home page until November 2026).
export const industries = [
  ["droplets", "Water & Wastewater", "Councils, utilities and water authorities."],
  ["trees", "Environment", "Catchments, rivers and compliance monitoring."],
  ["factory", "Industrial", "Mining, manufacturing, power and processing."],
  ["landmark", "Government", "Federal, state and local, including Defence."],
];

// Client logos, on transparent backgrounds made by tools/logos.py. The whole
// list is the grid on the FlowSense page; `homeClients` names the eight shown
// in one line under the home hero, in order.
export const clients = [
  ["Downer", "client-downer.png"],
  ["Ventia", "client-ventia.png"],
  ["Bureau of Meteorology", "client-bureau-of-meteorology.png"],
  ["Yarra Valley Water", "client-yarra-valley-water.png"],
  ["Sydney Water", "client-sydney-water.png"],
  ["Hunter Water", "client-hunter-water.png"],
  ["Urban Utilities", "client-urban-utilities.png"],
  ["Aurecon", "client-aurecon.png"],
  ["Stantec", "client-stantec.png"],
  ["Water Corporation", "client-water-corporation.png"],
  ["Hach", "client-hach.png"],
  ["Transurban", "client-transurban.png"],
  ["GHD", "client-ghd.png"],
  ["SMEC", "client-smec.png"],
  ["Veolia", "client-veolia.png"],
].map(([name, file]) => ({ name, src: img(file) }));
export const homeClients = ["Sydney Water", "Urban Utilities", "Yarra Valley Water", "Water Corporation", "Transurban", "Veolia", "Downer", "Aurecon"];

/* ------------------------------------------------------------------ */
/* Open channel flow calculator (open-channel-flow-calculator.html)    */
/* ------------------------------------------------------------------ */
// The words of the calculator and its page. The sums are in
// src/js/flow-calc.js. `example` is the first calculation on the page,
// drawn into it at build time; each shape keeps its own sizes (`value`, in
// millimetres) when the visitor switches between them.
export const flowCalc = {
  title: "Open Channel Flow Calculator",
  pageTitle: "Open Channel and Part-Full Pipe Flow Calculator | EDS",
  description: "Work out the flow in an open channel or part-full pipe from depth and velocity. Circular, egg-shaped, rectangular, trapezoidal, U and V shapes.",
  lede: "Pick a shape, enter its size, the depth and the velocity, and the flow is worked out as you type.",
  card: "The flow in a pipe or channel from depth and velocity, for six shapes, drawn to scale as you type.",
  example: { shape: "circle", depth: 120, velocity: 0.8 },
  shapes: [
    { id: "circle", name: "Circular pipe", alt: "circular pipe", fields: [
      { k: "d", label: "Diameter", hint: "Inside diameter", value: 300 },
    ] },
    { id: "egg", name: "Egg-shaped pipe", alt: "egg-shaped pipe", fields: [
      { k: "w", label: "Width", hint: "A standard egg, 1.5 times as high as it is wide", value: 600 },
    ] },
    { id: "rect", name: "Rectangular", alt: "rectangular channel", closed: "Closed top, like a box culvert", fields: [
      { k: "b", label: "Width", value: 600 },
      { k: "h", label: "Height", optional: true, hint: "Leave blank for an open channel" },
    ] },
    { id: "trap", name: "Trapezoidal", alt: "trapezoidal channel", fields: [
      { k: "b", label: "Bottom width", value: 500 },
      { k: "z", label: "Side slope", unit: "H : 1 V", rule: "slope", zero: true, step: 0.1, hint: "1.5 means 1.5 across for every 1 up", value: 1.5 },
      { k: "h", label: "Channel depth", optional: true },
    ] },
    { id: "u", name: "U-shaped", alt: "U-shaped channel", fields: [
      { k: "w", label: "Width", hint: "Across the sides, and across the round bottom", value: 450 },
      { k: "h", label: "Channel depth", optional: true },
    ] },
    { id: "v", name: "V-shaped", alt: "V-shaped channel", fields: [
      { k: "z", label: "Side slope", unit: "H : 1 V", rule: "slope", step: 0.1, hint: "2 means 2 across for every 1 up", value: 2 },
      { k: "h", label: "Channel depth", optional: true },
    ] },
  ],
  legends: { shape: "Shape", size: "Size", flow: "Depth and velocity", kind: "Velocity reading" },
  depth: { label: "Depth of water", hint: "From the bottom of the pipe or channel (the invert)" },
  kinds: [["mean", "Mean"], ["surface", "Surface"]],
  meanVelocity: "Mean velocity",
  surfaceVelocity: "Surface velocity",
  meanHint: "The average across the flow, as an area velocity meter reports it.",
  surfaceHint: "The speed at the surface, from radar or a float. It's multiplied by the factor below to give the mean.",
  factor: { label: "Surface to mean factor", hint: "About 0.85 is a common starting point. A factor from your own site is better." },
  results: {
    flow: "Flow",
    rows: [
      ["A", "Wetted area", "m²"],
      ["P", "Wetted perimeter", "m"],
      ["R", "Hydraulic radius", "m"],
      ["T", "Surface width", "m"],
      ["depthShare", "Depth", ""],
      ["areaShare", "Flow area", ""],
      ["vMean", "Mean velocity", "m/s"],
      ["Fr", "Froude number", ""],
    ],
    note: "A guide for planning and checking. It's only as good as the depth and velocity you enter.",
  },
  caption: "Drawn to scale from the figures you enter.",
  copy: "Copy link",
  copied: "Link copied",
  copyFailed: "Copy the address bar instead",
  reset: "Start again",
  // the words the script writes (flow-calc.js)
  script: {
    depth: "depth",
    high: "high",
    slope: "side slope",
    full: "Full",
    surcharged: "surcharged",
    ofHeight: "{n} of the height",
    ofFull: "{n} of full",
    sub: "subcritical",
    near: "near critical",
    super: "supercritical",
    fullNote: "Running full. The water is above the top of the pipe, so the flow area is the whole pipe.",
    reverseNote: "The velocity is below zero, so the flow is running backwards.",
    alt: "A cross-section of the {shape}, drawn to scale, with water {depth} deep.",
    altFull: "A cross-section of the {shape}, drawn to scale, running full.",
    live: "Flow is {q} litres a second.",
    errors: {
      empty: "Enter a number.",
      empty_d: "Enter the diameter.",
      empty_w: "Enter the width.",
      empty_b: "Enter the width.",
      empty_z: "Enter the side slope.",
      empty_depth: "Enter the depth of water.",
      empty_v: "Enter the velocity.",
      empty_k: "Enter the factor.",
      number: "Enter a number, like 300 or 0.85.",
      size: "Enter a size above zero.",
      slope: "Enter a slope above zero.",
      slopeZero: "Enter a slope of zero or more.",
      depth: "The depth can't be below zero.",
      factor: "Enter a factor above zero and up to 1.5.",
      culvert: "Enter the height of the culvert.",
      uHeight: "Make it at least half the width deep, so the round bottom fits.",
      over: "That's deeper than the channel. Check the depth or the channel depth.",
    },
  },
  method: {
    nav: "How it works",
    heading: "How it's worked out",
    lede: "Flow is the wetted area times the mean velocity.",
    equation: [["Q", "Flow"], ["A", "Wetted area"], ["v", "Mean velocity"]],
    items: [
      ["Wetted area", "The area of water in the section at the depth you enter, worked out from the shape and its size."],
      ["Mean velocity", "Water runs faster at the surface than near the bed. A radar or a float reads the surface, so its reading is multiplied by a factor, often about 0.85."],
      ["Running full", "Once the water reaches the top of a pipe or culvert, the area stops growing. The flow is then the full area times the velocity."],
      ["Hydraulic radius", "The wetted area divided by the wetted perimeter, the figure Manning's equation uses."],
      ["Froude number", "Velocity against the speed of a wave on the surface. Under 1 the flow is subcritical, deeper and calmer. Over 1 it's supercritical, fast and shallow."],
      ["Egg-shaped pipes", "The standard egg is 1.5 times as high as it is wide. Its top radius is half the width, its bottom radius a quarter and its sides 1.5 times the width."],
    ],
    measure: "Measuring Flow",
  },
  cta: {
    title: "Need the flow measured?",
    lede: "Our crews install and look after area velocity flow meters in sewers, drains and channels Australia-wide.",
    topic: "Sewer Flow Monitoring",
  },
};

/* ------------------------------------------------------------------ */
/* Resources                                                           */
/* ------------------------------------------------------------------ */
export const papers = [
  {
    id: "one-platform-many-sources",
    kind: "Industry paper",
    title: "One Platform, Many Sources",
    date: "October 2026",
    text: "The savings from bringing flow data from several logger brands and your SCADA historian onto one platform. It puts a cost on what fragmentation hides, from manual data handling to faults found too late, with FlowSense as the worked example.",
    href: localDoc("eds-industry-paper-one-platform-many-sources.pdf"),
  },
  {
    id: "unforeseen-benefits",
    title: "The Unforeseen Benefits of Sewer Inflow & Infiltration Monitoring",
    date: "October 2025",
    text: "How sewer flow monitoring delivers far more than I&I insights. Real projects across Australia show flow data helping utilities find blockages, check maintenance, identify cross connections, tune pumps and target investment.",
    href: localDoc("eds-white-paper-unforeseen-benefits-of-ii-monitoring.pdf"),
  },
  {
    id: "measuring-the-invisible",
    title: "Inflow & Infiltration: Measuring the Invisible Problem",
    date: "July 2025",
    text: "Stormwater and groundwater in sewers remain one of the costliest, most complex challenges for councils and utilities. With assets under pressure and budgets tight, targeting I&I matters more than ever.",
    href: localDoc("eds-white-paper-measuring-the-invisible-problem.pdf"),
  },
  {
    id: "thermistor-strings",
    title: "Thermistor Strings with Open Channel Sewer Flow Meters to Locate Infiltration",
    date: "July 2024",
    text: "How thermistor strings and open channel sewer flow meters together pinpoint infiltration, with real-time monitoring, non-intrusive installation and significant cost savings.",
    href: localDoc("eds-white-paper-thermistor-strings.pdf"),
  },
];

export const downloads = [
  {
    group: "Software and drivers",
    icon: "hard-drive-download",
    items: [
      ["FSDATA Desktop for FL1500 (32-bit)", localDoc("hach-flow-fsdata-desktop-32bit.zip")],
      ["FSDATA Desktop for FL1500 (64-bit)", localDoc("hach-flow-fsdata-desktop-64bit.zip")],
      ["USB-Serial Adapter GXU driver", localDoc("gxmu-1200-usb-serial-drivers.zip")],
      ["EMS-Flow software user manual", localDoc("eds-ems-flow-user-manual.pdf")],
    ],
    note: "EDS (EMS2001, EMS4000), Hach Flo-Ware and Dynaflox RS-232 software are available on request. Contact us for a password.",
  },
  {
    group: "EDS FlowSense",
    icon: "waves",
    items: [
      ["FlowSense platform overview", localDoc("eds-flowsense-platform-overview.pdf")],
      ["FlowSense platform brochure", localDoc("eds-flowsense-brochure.pdf")],
      ["FlowSense detailed brochure", localDoc("eds-flowsense-platform-brochure.pdf")],
      ["FlowSense platform datasheet", localDoc("eds-flowsense-datasheet.pdf")],
      ["FlowSense features and benefits", localDoc("eds-flowsense-features-and-benefits.pdf")],
      ["FlowSense value case", localDoc("eds-flowsense-value-case.pdf")],
      ["FlowSense business case", localDoc("eds-flowsense-business-case.pdf")],
      ["FlowSense competitive brochure", localDoc("eds-flowsense-competitive-brochure.pdf")],
      ["Connecting your SCADA to FlowSense", localDoc("eds-flowsense-connecting-your-scada.pdf")],
      ["Sending FlowSense data to your SCADA", localDoc("eds-flowsense-data-to-scada.pdf")],
      ["One Platform, Many Sources: FlowSense industry paper", localDoc("eds-industry-paper-one-platform-many-sources.pdf")],
    ],
  },
  // Full width, in two columns.
  {
    group: "Datasheets and guides",
    icon: "file-text",
    wide: true,
    items: [
      ["EDS EVO AV area velocity sewer flow sensor datasheet", localDoc("eds-evo-av-datasheet.pdf")],
      ["EDS EVO AV area velocity sewer flow sensor brochure", localDoc("eds-evo-av-brochure.pdf")],
      ["EDS E-Flow 3 sewer flow meter datasheet", localDoc("eds-e-flow-3-datasheet.pdf")],
      ["EDS E-Flow 3 sewer flow meter brochure", localDoc("eds-e-flow-3-brochure.pdf")],
      ["EDS Hawk 4G logger datasheet", localDoc("eds-hawk-datasheet.pdf")],
      ["EDS Hawk 4G logger brochure", localDoc("eds-hawk-brochure.pdf")],
      ["EDS Metalog 4G data logger datasheet", localDoc("eds-metalog-4g-datasheet.pdf")],
      ["EDS Metalog 4G data logger brochure", localDoc("eds-metalog-4g-brochure.pdf")],
      ["iLab 901 multi-parameter sensor datasheet", localDoc("eds-ilab-901-datasheet.pdf")],
      ["EDS Sensor Fort sensor mount datasheet", localDoc("eds-sensor-fort-datasheet.pdf")],
      ["EDS Sensor Fort sensor mount brochure", localDoc("eds-sensor-fort-brochure.pdf")],
      ["Detectronic MSFM S2.5T flow meter datasheet", localDoc("detectronic-msfm-s2-5t-datasheet.pdf")],
      ["Detectronic MSFM S2.5T installation and maintenance manual", localDoc("detectronic-msfm-s2-5t-manual.pdf")],
      ["Detectronic LIDoTT Sensor datasheet", localDoc("detectronic-lidott-sensor-datasheet.pdf")],
      ["Detectronic LIDoTT Alarm datasheet", localDoc("detectronic-lidott-alarm-datasheet.pdf")],
      ["Detectronic Alarm2 radar level monitor datasheet", localDoc("detectronic-alarm2-datasheet.pdf")],
      ["Detectronic Alarm2 4G LTE Cat 1 manual", localDoc("detectronic-alarm2-4g-manual.pdf")],
      ["Detectronic MSFM GPRS 2 channel data logger datasheet", localDoc("detectronic-msfm-gprs-2-channel-data-logger-datasheet.pdf")],
      ["Detectronic LIDoTT R datasheet", localDoc("detectronic-lidott-r-datasheet.pdf")],
      ["ORI AquaSamp Mini brochure", localDoc("ori-aquasamp-mini-brochure.pdf")],
      ["ORI PumpModul portable sampler datasheet", localDoc("ori-pumpmodul-datasheet.pdf")],
      ["ORI NEMO 1 M sampler datasheet", localDoc("ori-nemo-1-m-datasheet.pdf")],
      ["ORI water analytics catalogue", localDoc("ori-water-analytics-catalogue.pdf")],
      ["Hach Flow selection guide", localDoc("hach-flow-selection-guide.pdf")],
      ["Beadedstream D605 temperature logger datasheet", localDoc("beadedstream-d605-datasheet.pdf")],
      ["Beadedstream Spot Logger battery guide", localDoc("beadedstream-spot-logger-battery-guide.pdf")],
      ["Beadedstream Digital Temperature Cable spec sheet", localDoc("beadedstream-digital-temperature-cable-spec-sheet.pdf")],
      ["Beadedstream Mlink spec sheet", localDoc("beadedstream-mlink-spec-sheet.pdf")],
      ["Aquamonitrix performance datasheet", localDoc("aquamonitrix-performance-datasheet.pdf")],
    ],
  },
];

/* ------------------------------------------------------------------ */
/* The interactive city                                                */
/* ------------------------------------------------------------------ */
// Each district lists what EDS does there. `s:` links a service, `o:` a
// solution, `p:` a product brand; plain strings are shown as chips.
// `sensors` are the instruments drawn on the map: `at` is the tile position
// (x, y, height), `major` ones carry a name pill in the scene, `alarm` marks
// the one that raises the storm alarm, and each `reads` entry drifts about
// `base` by `swing` and moves to `storm` during the storm. Every figure is
// illustrative, none is live data. A sensor's `layer` (above, street or
// below) is the layer it travels with when the district is taken apart.
// `strata` says what each of those three layers holds, and `asset` is the
// one asset in the district that can be opened and taken apart (`pin` is the
// sensor its way in is drawn from when the district is apart): its `parts`
// run top to bottom, `eds` marks the ones EDS supplies (each fact in their
// `note` is from the datasheets in src/assets/docs or the pages above), and
// `sensor` ties a part to the reading it shows. city-scene.js draws each part
// by its id.
export const city = [
  {
    id: "sewer",
    name: "Sewer Network",
    icon: "waves",
    blurb: "Under every street, flow and depth are measured at the manhole and sent in over 4G.",
    services: ["s:sewer-flow-monitoring", "s:inflow-infiltration-studies", "s:blockage-overflow-alarms", "s:sewer-model-calibration"],
    products: [["Detectronic MSFM flow meter", "msfm"], ["LIDoTT Alarm", "lidott"], ["Hach Flo-Dar", "p:hach-flow"]],
    sensors: [
      { id: "msfm", layer: "below", name: "Detectronic MSFM", instrument: "Area velocity flow meter", ref: "msfm", icon: "gauge", at: [6.78, 3.05, 0], major: true,
        reads: [{ label: "Depth", unit: "mm", base: 212, swing: 6, storm: 1480, decimals: 0 }, { label: "Velocity", unit: "m/s", base: 0.76, swing: 0.03, storm: 1.9, decimals: 2 }, { label: "Flow", unit: "L/s", base: 41.8, swing: 1.2, storm: 310, decimals: 1 }] },
      { id: "lidott", layer: "below", name: "LIDoTT Alarm", instrument: "Level alarm, MH 14", ref: "lidott", icon: "siren", at: [8.13, 3.05, 0], major: true, alarm: true,
        reads: [{ label: "Level", unit: "m", base: 0.91, swing: 0.02, storm: 3.04, decimals: 2 }, { label: "State", unit: "", text: "normal" }] },
      { id: "flodar", layer: "below", name: "Hach Flo-Dar", instrument: "Radar velocity", ref: "p:hach-flow", icon: "radio", at: [6.78, 0.5, 0],
        reads: [{ label: "Flow", unit: "L/s", base: 12.4, swing: 0.6, storm: 96, decimals: 1 }] },
      { id: "lidott-smart", layer: "below", name: "LIDoTT Smart", instrument: "Depth logger", ref: "lidott", icon: "activity", at: [8.13, 1.0, 0],
        reads: [{ label: "Depth", unit: "mm", base: 160, swing: 4, storm: 1120, decimals: 0 }] },
    ],
    strata: {
      above: "Eleven homes, each draining through its own lateral.",
      street: "Two lanes, six manholes and the EDS crew at MH 9.",
      below: "Two-lane mains, the house laterals and a cracked joint letting groundwater in.",
    },
    asset: {
      id: "mh9", pin: "msfm", name: "Manhole 9", button: "See inside manhole 9",
      caption: "How the Detectronic MSFM is installed: the sensor rides a ring locked inside the pipe, and the logger is fixed to the step irons.",
      parts: [
        { id: "cover", name: "Cover and frame", note: "At road level. The only part a passer-by sees." },
        { id: "unit", name: "MSFM S2.5T logger", eds: true, ref: "msfm", note: "Fixed to the step irons. Logs every 1 to 60 minutes and sends over 4G LTE." },
        { id: "battery", name: "ATEX battery pack", eds: true, ref: "msfm", note: "12 V rechargeable lithium-ion: 30 weeks or more at a 5-minute logging rate." },
        { id: "shaft", name: "Shaft rings and step irons", note: "The way down for the crew, and the fixing for the logger." },
        { id: "base", name: "Base and benching", note: "Shapes the flow through the chamber." },
        { id: "pipe", name: "Sewer pipe", note: "The flow being measured." },
        { id: "ring", name: "Stainless fixing ring", eds: true, ref: "msfm", note: "A scissor expander locks it inside the pipe; the cable is tied along its trailing edge." },
        { id: "sensor", name: "Area velocity sensor", eds: true, ref: "msfm", sensor: "msfm", note: "Velocity from dual piezoelectric elements, depth from hydrostatic pressure, and temperature." },
      ],
    },
  },
  {
    id: "pump",
    name: "Pump Station",
    icon: "fan",
    blurb: "Wet well levels, pump runs and alarms, watched around the clock.",
    services: ["s:pump-station-monitoring", "s:real-time-monitoring", "s:scada-telemetry-integration", "s:network-assessment"],
    products: [["EDS Pump Station Manager", "p:eds"], ["EMS data loggers", "p:eds"], ["LIDoTT R level sensor", "p:detectronic"]],
    sensors: [
      { id: "psm", layer: "above", name: "Pump Station Manager", instrument: "Wet well level and pump runs", ref: "p:eds", icon: "cpu", at: [5.95, 9.3, 14], major: true,
        reads: [{ label: "Wet well", unit: "m", base: 1.12, swing: 0.18, storm: 2.61, decimals: 2 }, { label: "Pumps running", unit: "of 2", base: 1, swing: 0, storm: 2, decimals: 0 }] },
      { id: "lidott-r", layer: "below", name: "LIDoTT R", instrument: "Radar and pressure level", ref: "p:detectronic", icon: "waves", at: [6.3, 8.05, 7], major: true,
        reads: [{ label: "Level", unit: "m", base: 1.12, swing: 0.18, storm: 2.61, decimals: 2 }] },
      { id: "ems", layer: "above", name: "EMS data logger", instrument: "Data logger", ref: "p:eds", icon: "radio-tower", at: [6.1, 9.15, 32],
        reads: [{ label: "Reported", unit: "", text: "reported" }] },
    ],
    strata: {
      above: "The pump house and the control cabinet with the Pump Station Manager.",
      street: "The fenced compound, the wet well lid and the service van.",
      below: "The wet well, its two pumps and the rising main to the trunk sewer.",
    },
    asset: {
      id: "wetwell", pin: "lidott-r", name: "Wet well", button: "See inside the wet well",
      caption: "Wet well level from a LIDoTT R at the top of the chamber, and pump runs read by the Pump Station Manager.",
      parts: [
        { id: "cabinet", name: "Pump Station Manager", eds: true, ref: "p:eds", sensor: "psm", note: "The EDS flagship since 1991, designed and built by EDS." },
        { id: "hatch", name: "Access hatch", note: "Opened to lift the pumps or service the sensor." },
        { id: "radar", name: "LIDoTT R", eds: true, ref: "p:detectronic", sensor: "lidott-r", note: "Radar to 7 m below the sensor; its pressure sensor takes over up to 10 m above, with no gap." },
        { id: "well", name: "Wet well", note: "Where the flow collects between pump runs." },
        { id: "pumps", name: "Two submersible pumps", note: "On guide rails, so either can be lifted out." },
        { id: "rising", name: "Rising main", note: "Carries the pumped flow to the trunk sewer." },
      ],
    },
  },
  {
    id: "plant",
    name: "Treatment Plant",
    icon: "flask-conical",
    blurb: "Flow, quality and sampling through every stage of treatment.",
    services: ["s:water-quality-monitoring", "o:wastewater-monitoring", "s:closed-channel-flow", "s:auditing-calibration"],
    products: [["Aquamonitrix nitrate analyser", "p:aquamonitrix"], ["ORI samplers", "p:ori"], ["Dynaflox ultrasonic meters", "p:dynaflox"]],
    sensors: [
      { id: "dynaflox", layer: "above", name: "Dynaflox ultrasonic meter", instrument: "Closed channel flow", ref: "p:dynaflox", icon: "gauge", at: [0.9, 5.75, 6], major: true,
        reads: [{ label: "Inlet flow", unit: "L/s", base: 180, swing: 8, storm: 420, decimals: 0 }] },
      { id: "aquamonitrix", layer: "street", name: "Aquamonitrix analyser", instrument: "Nitrate and nitrite", ref: "p:aquamonitrix", icon: "flask-conical", at: [1.95, 7.6, 0], major: true,
        reads: [{ label: "Nitrate", unit: "ppm", base: 2.1, swing: 0.1, storm: 3.4, decimals: 1 }] },
      { id: "ori-plant", layer: "above", name: "ORI sampler", instrument: "Composite sampling", ref: "p:ori", icon: "test-tube", at: [3.3, 9.65, 7],
        reads: [{ label: "Sample", unit: "of 24", base: 14, swing: 0, storm: 19, decimals: 0 }] },
      { id: "sludge", layer: "above", name: "EDS ultrasonic level sensor", instrument: "Tank level", ref: "p:eds", icon: "activity", at: [3.0, 6.3, 30],
        reads: [{ label: "Level", unit: "%", base: 71, swing: 1, storm: 74, decimals: 0 }] },
    ],
    strata: {
      above: "Screens, clarifiers, the aeration basin and two digesters.",
      street: "Site roads, walkways and the fenced boundary.",
      below: "The inlet sewer arriving, and the outfall leaving for the river.",
    },
    asset: {
      id: "inlet", pin: "dynaflox", name: "Plant inlet main", button: "See inside the plant inlet",
      caption: "Flow into the plant, metered from outside the pipe: no cut into the line and nothing in the flow.",
      parts: [
        { id: "transmitter", name: "Dynaflox flow transmitter", eds: true, ref: "p:dynaflox", sensor: "dynaflox", note: "Wall mounted, with a keypad and display. Works out the flow from the transducers." },
        { id: "cable", name: "Transducer cables", note: "One to each transducer." },
        { id: "transducers", name: "Ultrasonic transducers", eds: true, ref: "p:dynaflox", note: "A pair strapped to the pipe, timing sound pulses with and against the flow." },
        { id: "straps", name: "Mounting straps", note: "Hold the transducers at their set spacing." },
        { id: "pipe", name: "Inlet main", note: "Full of flow, and never cut for the meter." },
      ],
    },
  },
  {
    id: "industry",
    name: "Industrial Estate",
    icon: "factory",
    blurb: "Discharge measured and sampled, so trade waste stays compliant.",
    services: ["s:trade-waste", "s:sampling-programs", "s:equipment-rental", "s:auditing-calibration"],
    products: [["ORI ATEX samplers", "p:ori"], ["MicroLevel MICROSAMPLER", "p:microlevel"], ["Dynaflox flow meters", "p:dynaflox"]],
    sensors: [
      { id: "ori-atex", layer: "above", name: "ORI ATEX sampler", instrument: "Hazardous-area sampling", ref: "p:ori", icon: "shield-check", at: [10.6, 7.6, 12], major: true,
        reads: [{ label: "Bottle", unit: "of 24", base: 9, swing: 0, storm: 11, decimals: 0 }] },
      { id: "dynaflox-tw", layer: "above", name: "Dynaflox flow meter", instrument: "Discharge flow", ref: "p:dynaflox", icon: "gauge", at: [11.6, 7.95, 7], major: true,
        reads: [{ label: "Flow", unit: "L/s", base: 3.2, swing: 0.2, storm: 3.6, decimals: 1 }] },
      { id: "ph-tw", layer: "below", name: "EDS pH sensor", instrument: "Discharge quality", ref: "p:eds", icon: "flask-conical", at: [10.85, 7.8, 0],
        reads: [{ label: "pH", unit: "", base: 7.4, swing: 0.05, storm: 7.1, decimals: 1 }] },
      { id: "microsampler", layer: "street", name: "MicroLevel MICROSAMPLER", instrument: "Refrigerated composite", ref: "p:microlevel", icon: "test-tube", at: [11.9, 9.6, 0],
        reads: [{ label: "Sample", unit: "of 24", base: 6, swing: 0, storm: 8, decimals: 0 }] },
    ],
    strata: {
      above: "The shed, the sawtooth works, two stacks and the tank farm.",
      street: "Loading docks, the weighbridge and the trade waste point.",
      below: "The trade waste connection into the sewer main.",
    },
    asset: {
      id: "tradewaste", pin: "ph-tw", name: "Trade waste point", button: "See inside the trade waste point",
      caption: "Where the estate's discharge is measured and sampled before it reaches the sewer.",
      parts: [
        { id: "sampler", name: "ORI ATEX sampler", eds: true, ref: "p:ori", sensor: "ori-atex", note: "Certified for hazardous areas. Fills one bottle at a time from a rack of 24." },
        { id: "meter", name: "Dynaflox flow meter", eds: true, ref: "p:dynaflox", sensor: "dynaflox-tw", note: "Measures the discharge leaving the site." },
        { id: "cover", name: "Inspection chamber cover", note: "Lifted to service the sensor and the suction line." },
        { id: "hose", name: "Suction line", note: "Draws each sample from the flow." },
        { id: "ph", name: "EDS pH sensor", eds: true, ref: "p:eds", sensor: "ph-tw", note: "Hung in the flow. EDS makes its own pH, EC and turbidity sensors." },
        { id: "chamber", name: "Inspection chamber", note: "The last access point before the public sewer." },
        { id: "pipe", name: "Discharge pipe", note: "To the sewer main under the road." },
      ],
    },
  },
  {
    id: "river",
    name: "River & Catchment",
    icon: "trees",
    blurb: "Water quality, rainfall and temperature, from baseline to compliance.",
    services: ["o:environmental-monitoring", "s:water-quality-monitoring", "s:rainfall-monitoring", "o:network-thermal-monitoring"],
    products: [["iLab multi-parameter sonde", "p:eds"], ["Beadedstream thermistor strings", "p:beadedstream"], ["EDS pH, EC and turbidity sensors", "p:eds"]],
    sensors: [
      { id: "rimco", layer: "above", name: "RIMCO 7499 rain gauge", instrument: "Tipping bucket", ref: "s:rainfall-monitoring", icon: "cloud-rain", at: [0.75, 0.75, 9], major: true,
        reads: [{ label: "Rain", unit: "mm/h", base: 0, swing: 0, storm: 18, decimals: 0 }, { label: "Last 24 h", unit: "mm", base: 2, swing: 0, storm: 24, decimals: 0 }] },
      { id: "ilab", layer: "street", name: "iLab 901", instrument: "Multi-parameter analytical sensor", ref: "p:eds", icon: "flask-conical", at: [2.3, 2.3, 0], major: true,
        reads: [{ label: "Turbidity", unit: "NTU", base: 8, swing: 1.5, storm: 140, decimals: 0 }, { label: "EC", unit: "µS/cm", base: 410, swing: 6, storm: 230, decimals: 0 }, { label: "Temperature", unit: "°C", base: 17.2, swing: 0.2, storm: 15.9, decimals: 1 }] },
      { id: "therm", layer: "below", name: "Beadedstream thermistor string", instrument: "Temperature profile", ref: "p:beadedstream", icon: "thermometer", at: [3.7, 3.35, 0],
        reads: [{ label: "Bed temperature", unit: "°C", base: 16.8, swing: 0.1, storm: 15.4, decimals: 1 }] },
      { id: "turb", layer: "street", name: "EDS turbidity sensor", instrument: "At the outfall", ref: "p:eds", icon: "droplets", at: [1.6, 2.5, 4],
        reads: [{ label: "Turbidity", unit: "NTU", base: 6, swing: 1, storm: 95, decimals: 0 }] },
    ],
    strata: {
      above: "The weather station on its mast and the gauging weir.",
      street: "The river, its banks, a footbridge and the reed bed.",
      below: "The river bed, the thermistor string and the plant outfall.",
    },
    asset: {
      id: "raingauge", pin: "rimco", name: "Rain gauge", button: "See inside the rain gauge",
      caption: "A RIMCO 7499 tipping bucket gauge: each tip is counted, so the logger knows how hard it is raining.",
      parts: [
        { id: "funnel", name: "Bronze funnel", note: "Collects the rain and feeds it to the bucket." },
        { id: "bucket", name: "Tipping bucket", eds: true, ref: "s:rainfall-monitoring", sensor: "rimco", note: "Tips each time one side fills, and every tip is counted." },
        { id: "body", name: "Stainless steel cylinder", note: "Keeps wind and debris away from the bucket." },
        { id: "base", name: "Levelling base", note: "Sets the bucket level so every tip holds the same rain." },
      ],
    },
  },
  {
    id: "cbd",
    name: "CBD & Facilities",
    icon: "building-2",
    blurb: "Buildings and structures scored 24/7 and managed as one service.",
    services: ["s:facility-management", "o:structure-performance", "o:asset-network-assessment"],
    products: [["EDS Asset Score (EAS)", "o:structure-performance"], ["EPM-2 pressure logger", "p:eds"], ["Metalog 4G logger", "p:eds"]],
    sensors: [
      { id: "eas", layer: "above", name: "EDS Asset Score", instrument: "Light, moisture, seismic and temperature sensors", ref: "o:structure-performance", icon: "building-2", at: [11.35, 1.05, 88], major: true,
        reads: [{ label: "Score", unit: "/ 1000", base: 930, swing: 2, storm: 928, decimals: 0 }] },
      { id: "epm2", layer: "below", name: "EPM-2 pressure logger", instrument: "Water main pressure", ref: "p:eds", icon: "gauge", at: [14.6, 4.2, 0], major: true,
        reads: [{ label: "Pressure", unit: "m head", base: 52, swing: 0.8, storm: 50, decimals: 0 }] },
      { id: "eas2", layer: "above", name: "EDS Asset Score", instrument: "Light, moisture, seismic and temperature sensors", ref: "o:structure-performance", icon: "building-2", at: [13.1, 2.8, 74],
        reads: [{ label: "Score", unit: "/ 1000", base: 962, swing: 2, storm: 961, decimals: 0 }] },
      { id: "metalog-cbd", layer: "above", name: "Metalog 4G logger", instrument: "Telemetry", ref: "p:eds", icon: "radio-tower", at: [12.1, 4.3, 6],
        reads: [{ label: "Reported", unit: "", text: "reported" }] },
    ],
    strata: {
      above: "Towers scored around the clock by the EDS Asset Score.",
      street: "The plaza, its fountain and the transit canopy.",
      below: "Tower foundations and the water main the EPM-2 logger watches.",
    },
    asset: {
      id: "tower", pin: "eas", name: "Scored tower", button: "See inside the tower",
      caption: "Light, moisture, seismic and temperature sensors at critical structure points, combined into one score from 0 to 1000.",
      parts: [
        { id: "roof", name: "Roof and plant", note: "Plant room, air handling units and the mast." },
        { id: "upper", name: "Upper floors", note: "Offices." },
        { id: "eas", name: "EDS Asset Score sensors", eds: true, ref: "o:structure-performance", sensor: "eas", note: "Placed at critical structure points and scored 0 to 1000, 24/7." },
        { id: "lower", name: "Lower floors", note: "Offices and the lobby." },
        { id: "base", name: "Basement and foundations", note: "Where the structure meets the ground." },
      ],
    },
  },
  {
    id: "ops",
    name: "Operations Centre",
    icon: "monitor-dot",
    blurb: "Every reading arrives in one place: EDS FlowSense.",
    services: ["flowsense", "s:data-analysis-reporting", "s:real-time-monitoring", "s:data-as-a-service"],
    products: [["EDS FlowSense platform", "flowsense"], ["SCADA connection", "flowsense"], ["Alarms by SMS and email", "flowsense"]],
    sensors: [
      { id: "flowsense", layer: "above", name: "EDS FlowSense", instrument: "Platform", ref: "flowsense", icon: "monitor-dot", at: [8.8, 6.5, 78], major: true,
        reads: [{ label: "Sites online", unit: "", base: 24, swing: 0, storm: 24, decimals: 0 }, { label: "Open alarms", unit: "", base: 0, swing: 0, storm: 1, decimals: 0 }, { label: "Availability", unit: "%", base: 99.95, swing: 0, storm: 99.95, decimals: 2 }] },
      { id: "scada", layer: "above", name: "SCADA connection", instrument: "Telemetry integration", ref: "s:scada-telemetry-integration", icon: "plug-zap", at: [8.3, 8.3, 18],
        reads: [{ label: "Link", unit: "", text: "connected" }] },
    ],
    strata: {
      above: "The operations centre, its wall of screens and the telemetry mast.",
      street: "The yard and the EDS service fleet.",
      below: "No pipes here. Readings arrive over 4G, not under the ground.",
    },
    asset: {
      id: "datapath", pin: "flowsense", name: "How a reading travels", button: "See how a reading travels",
      caption: "From the instrument in the network to the people who act on it. Every reading arrives in one place: EDS FlowSense.",
      parts: [
        { id: "people", name: "Alarms by SMS and email", eds: true, ref: "flowsense", note: "The crew and the operators hear about it first." },
        { id: "scada", name: "SCADA connection", eds: true, ref: "s:scada-telemetry-integration", sensor: "scada", note: "Readings into the SCADA system the utility already runs." },
        { id: "flowsense", name: "EDS FlowSense", eds: true, ref: "flowsense", sensor: "flowsense", note: "Every reading arrives in one place." },
        { id: "network", name: "4G network", note: "Loggers send their readings in real time." },
        { id: "loggers", name: "Loggers", eds: true, ref: "p:eds", note: "EDS EMS data loggers, the 4G Metalog, and the modem built into each LIDoTT Alarm." },
        { id: "instruments", name: "Instruments in the network", note: "Flow meters, level sensors, samplers and analysers." },
      ],
    },
  },
];

// Every word the city's controls, readings bar, captions, key and screen
// reader announcements use. `{name}`, `{services}` and `{products}` are
// filled in by city.js; `states` are the LIDoTT alarm words shown in the
// scene, and `text` the words a sensor shows instead of a number.
export const cityUi = {
  stageLabel: "Interactive map of an illustrative Australian capital city. Each district shows the EDS services and products used there.",
  zoneLabel: "{name}: show EDS services and products",
  tabsLabel: "City districts",
  toolbarLabel: "City controls",
  toolbar: { tour: "Take the tour", storm: "Send a storm", stormBusy: "Stop the storm", stormCancelled: "Storm stopped.", mute: "Mute the storm", unmute: "Unmute the storm", under: "Show the sewer", underOn: "Show the surface", expand: "Expand the city", collapse: "Back to the page", close: "Close", zoomLabel: "Zoom", zoomIn: "Zoom in", zoomOut: "Zoom out" },
  captionRest: "Send a storm, take a district apart, or show the sewer beneath the streets.",
  captionRestTouch: "Pinch to zoom in, send a storm, take a district apart, or show the sewer.",
  sensorsHeading: "Sensors on the map",
  tipLabel: "Sensor readings",
  readingsNote: "Illustrative readings, not live data.",
  note: "An illustrative Australian capital city. The readings, alarms, crews and storm are a simulation, not a real network or live data.",
  hud: {
    label: "Illustrative network readings",
    sparkLabel: "Last 24 h",
    alarmWord: "alarm",
    tiles: [
      { key: "rain", label: "Rain", unit: "mm/h", rest: "0" },
      { key: "primary", label: "Trunk depth", unit: "mm", rest: "212" },
      { key: "well", label: "Wet well", unit: "m", rest: "1.12" },
      { key: "alarms", label: "Alarms", unit: "", rest: "0" },
    ],
  },
  states: { normal: "Normal", high: "High", highHigh: "High-high" },
  text: { reported: "2 min ago", connected: "Connected", normal: "Normal" },
  legend: { label: "Key", items: [["circle-dot", "Sensor"], ["siren", "Alarm"], ["route", "Data link to the operations centre"], ["droplets", "Overflow"]],
    // shown while the sewer is on view
    underItems: [["gauge", "Area velocity flow meter"], ["waves", "Level sensor"], ["radio-tower", "Data logger"]] },
  expandedLabel: "The city, expanded",
  // the tour: the visitor's own scrolling flies the camera through the city,
  // district by district in `route` order (the way the water goes), each one
  // taken apart as the camera arrives
  tour: {
    title: "City tour",
    route: ["river", "sewer", "pump", "plant", "industry", "cbd", "ops"],
    begin: "Scroll to fly in", beginTouch: "Swipe to fly in", count: "{n} districts",
    flying: "Flying to {name}", at: "District {i} of {n}",
    endTitle: "End of the tour", endSub: "Scroll on to continue the page",
    leave: "Leave the tour", railLabel: "Tour districts", dot: "{name}, district {i} of {n}",
    open: "Open this district",
    end: { heading: "That's the city.", text: "Seven districts and one platform: every reading you saw arrives in EDS FlowSense.", enquire: "Start an enquiry", back: "Back to the page", more: "or keep scrolling" },
    live: {
      start: "City tour started. Scroll to fly through the city. Escape leaves the tour.",
      arrive: "{name}, district {i} of {n}, taken apart.",
      end: "End of the tour. Scroll on to continue the page.",
      left: "Tour closed.",
    },
  },
  // taking a district apart into its three layers, and opening its asset
  explode: {
    take: "Take it apart", put: "Put it back together", back: "Back to the district", backCity: "Back to the city",
    strata: { above: "Above ground", street: "Street level", below: "Below ground" },
    layersLabel: "Layers of {name}", partsLabel: "Parts of {name}", partsHeading: "Parts, top to bottom",
    caption: "{name}, taken apart. Pick a layer to see what it holds.",
    assetCaption: "Pick a part to read about it.",
    productLink: "About this product",
    live: {
      district: "{name} taken apart into three layers.",
      districtBack: "{name} put back together.",
      asset: "{name} opened and taken apart into {n} parts.",
      assetTogether: "{name} put back together.",
      assetClosed: "{name} closed.",
    },
  },
  logLabel: "Operations messages", logStamp: "06:40 · heartbeat", heartbeat: "Daily heartbeat: 24 sensors operational",
  live: {
    select: "{name} selected. {services} services and {products} products.",
    stormStart: "Storm started. Illustrative rain of 18 millimetres an hour over the catchment.",
    stormEnd: "Storm over. Flows returning to normal and the storm scored in FlowSense.",
    stormCancelled: "Storm stopped.",
    underOn: "Showing the sewer beneath the city.",
    underOff: "Showing the city surface.",
    expanded: "City expanded. Press Escape to close it.",
    collapsed: "City closed.",
  },
};

// The storm the city can be sent: an illustrative 29 second event, one step
// at a time. Each step lifts a district at `at` seconds, shows its `caption`,
// adds a "why this matters" line (`why`, linking the EDS service that answers
// it) to that district's card, moves the readings bar to `hud`, and may add a
// message to the operations log (`log`) or be read out (`announceText`).
// `sub` steps change the LIDoTT alarm `state` part way through a step. The
// alarm levels (High 2.0 m, High-high 3.0 m) match the LIDoTT Alarm demo.
export const cityStorm = {
  duration: 29,
  steps: [
    { n: 1, at: 0, zone: "river", caption: "Rain starts. The RIMCO 7499 gauge tips at 18 mm/h.", why: "Rain data shows why the network changed.", link: "s:rainfall-monitoring", hud: { rain: 18, primary: 212, well: 1.12, alarms: 0 }, announce: true, announceText: "Rain gauge tipping, 18 millimetres an hour." },
    { n: 2, at: 4, zone: "sewer", caption: "Gully pits and three connected downpipes push inflow into the sewer.", why: "Inflow and infiltration studies find where the rain gets in.", link: "s:inflow-infiltration-studies", hud: { rain: 18, primary: 640, well: 1.38, alarms: 0 } },
    { n: 3, at: 8, zone: "sewer", caption: "Level passes 2.0 m at MH 14. LIDoTT Alarm: High.", sub: [{ at: 10, state: "highHigh", caption: "3.0 m. High-high. An SMS and email go out.", log: "ALARM High-high level 3.04 m · MH 14 · LIDoTT Alarm", logStamp: "06:52 · SMS and email", sms: true }], why: "Level alarms warn before a surcharge becomes a spill.", link: "s:blockage-overflow-alarms", hud: { rain: 22, primary: 1480, well: 1.62, alarms: 1 }, announce: true, announceText: "Manhole 14 surcharging. LIDoTT Alarm high-high. SMS sent to the operations centre." },
    { n: 4, at: 12, zone: "ops", caption: "FlowSense receives the alarm and sends an EDS crew to MH 14.", why: "Every alarm lands in one place.", link: "flowsense", hud: { rain: 22, primary: 2030, well: 2.05, alarms: 1 }, log: "Crew dispatched to MH 14", logStamp: "06:54 · FlowSense" },
    { n: 5, at: 15, zone: "pump", caption: "Both pumps run as the wet well reaches 2.61 m.", why: "Pump station monitoring shows whether start and stop levels suit the flows arriving.", link: "s:pump-station-monitoring", hud: { rain: 20, primary: 1900, well: 2.61, alarms: 1 }, log: "Pump station: both pumps running, wet well 2.61 m", logStamp: "06:58 · FlowSense", announce: true, announceText: "Pump station running both pumps." },
    { n: 6, at: 18, zone: "plant", caption: "The plant inlet spikes to 420 L/s on the Dynaflox meter.", why: "Closed channel flow metered without cutting the pipe.", link: "s:closed-channel-flow", hud: { rain: 14, primary: 1600, well: 2.40, alarms: 1 } },
    { n: 7, at: 20.5, zone: "river", caption: "At the river outfall the turbidity sensor reads 95 NTU.", why: "Water quality monitoring, from baseline to compliance.", link: "s:water-quality-monitoring", hud: { rain: 8, primary: 1320, well: 2.10, alarms: 1 } },
    { n: 8, at: 23, zone: "sewer", caption: "The rain stops. Inflow drains in minutes; the infiltration tail lingers.", sub: [{ at: 24.5, state: "normal", caption: "Return to normal: 0.98 m.", log: "Return to normal: 0.98 m · MH 14", logStamp: "07:21 · SMS and email", sms: "ok" }], why: "Thermal surveys locate the infiltration that keeps flowing after the rain.", link: "s:thermal-infiltration-surveys", hud: { rain: 0, primary: 760, well: 1.44, alarms: 0 }, announce: true, announceText: "Storm passing. Flow returning to normal." },
    { n: 9, at: 26.5, zone: "ops", caption: "Storm scored in FlowSense: peak 310 L/s on 24 mm of rain.", why: "Scored storms calibrate the sewer model.", link: "s:sewer-model-calibration", hud: { rain: 0, primary: 420, well: 1.12, alarms: 0 }, log: "Storm 1 scored: peak 310 L/s, 24 mm rain", logStamp: "07:30 · FlowSense" },
  ],
};

/* ------------------------------------------------------------------ */
/* Old page addresses                                                  */
/* ------------------------------------------------------------------ */

// Public pages on the old Squarespace site, and where each one lives now.
// The build writes a small forwarding page for each, so bookmarks and search
// results keep working. Old addresses that match a new page (/about,
// /contact, /flowsense, /products) need no entry. Anything else falls through
// to the 404 page.
export const oldPages = {
  home: "index.html",
  "what-we-do": "about.html",
  // A 2017 page of EDS's safety and quality documents for one client.
  "logan-water-infrastructure-alliance": "about.html",
  "contact-2": "contact.html",
  "contact-eds": "contact.html",
  // The old /enquire is served by the enquiry page itself, enquire.html.
  // The old site's other enquiry forms open the form on the matching topic.
  "contact-sales": "enquire.html?topic=Product+pricing",
  "contact-eds-for-price-and-availability": "enquire.html?topic=Product+pricing",
  "get-a-quote": "enquire.html?topic=Product+pricing",
  "e-flow-enquiry": "enquire.html?topic=Product+pricing&product=E-Flow+3+%28EDS%29",
  "request-lidott-price": "enquire.html?topic=Product+pricing&product=LIDoTT+Alarm+%28Detectronic%29",
  "lidott-request-for-proposal": "enquire.html?topic=Product+pricing&product=LIDoTT+Alarm+%28Detectronic%29",
  "trade-waste-enquiry": "enquire.html?topic=Trade+Waste+Monitoring",
  // The old site's Aquamonitrix enquiry form, and its general one.
  "new-page-6": "enquire.html?topic=Product+pricing&product=Aquamonitrix",
  "new-page": "enquire.html",
  "free-30-minute-discovery-call": "enquire.html",
  feedback: "enquire.html",
  "sign-up-newsletter": "contact.html",
  "eds-privacy-statement": "privacy.html",
  downloads: "resources.html",
  "download-and-support": "resources.html",
  publications: "resources.html",
  "wind-and": "resources.html",
  "white-papers": "resources.html",
  "reference-articles": "resources.html",
  // The old software and manual download pages.
  ems2001: "resources.html",
  "ems2001-1": "resources.html",
  ems4001: "resources.html",
  "psm-1": "resources.html",
  "g-series": "resources.html",
  "eflow-software": "resources.html",
  "wingps-140": "resources.html",
  "hach-software": "resources.html",
  floware: "resources.html",
  "floware-1": "resources.html",
  "manuals-hach": "resources.html",
  "detectronic-manuals-software": "resources.html",
  "ori-pump-module-software": "resources.html",
  // The old Projects, Company Overview and News pages.
  projects: "about.html",
  capabilities: "about.html",
  news: "about.html",
  "services-eds": "services/index.html",
  "applications-eds": "solutions/index.html",
  // The old Industries: Water page.
  "water-1": "solutions/index.html",
  // Services
  "sewer-network-monitoring": "services/sewer-flow-monitoring.html",
  "flow-monitoring": "services/sewer-flow-monitoring.html",
  "servicing-and-field-works": "services/sewer-flow-monitoring.html",
  "short-and-long-term-monitoring": "services/sewer-flow-monitoring.html",
  "the-future-of-sewer-flow-monitoring-5-key-trends-for-2025": "services/sewer-flow-monitoring.html",
  "atex-flow-monitoring": "services/sewer-flow-monitoring.html",
  "auditing-and-calibration": "services/auditing-calibration.html",
  "insitu-calibration-and-servicing": "services/auditing-calibration.html",
  "closed-channel-flow-monitoring": "services/closed-channel-flow.html",
  "closed-channel-flow-eters": "services/closed-channel-flow.html",
  // The old site's range of meters for full pipes.
  "electromagnetic-flowmeter": "services/closed-channel-flow.html",
  "transit-time-flow-meters": "services/closed-channel-flow.html",
  "ultrasonic-flow-meter": "services/closed-channel-flow.html",
  "doppler-ultrasonic": "services/closed-channel-flow.html",
  "water-meters": "services/closed-channel-flow.html",
  "eds-daas-data-as-a-service": "services/data-as-a-service.html",
  "equipment-rental": "services/equipment-rental.html",
  // The old shop and hire list.
  store: "services/equipment-rental.html",
  "facility-management": "services/facility-management.html",
  "facility-management-1": "services/facility-management.html",
  "facility-and-porperty-maintenance": "services/facility-management.html",
  defence: "services/facility-management.html",
  "inflow-infiltration-studies": "services/inflow-infiltration-studies.html",
  "proactive-sewer-management": "services/inflow-infiltration-studies.html",
  "network-assessment-and-evaluations": "services/network-assessment.html",
  "network-assesment-and-evaluations": "services/network-assessment.html",
  "real-time-monitoring": "services/real-time-monitoring.html",
  "remote-monitoring": "services/real-time-monitoring.html",
  "sewer-network-model-calibrations": "services/sewer-model-calibration.html",
  "trade-waste": "services/trade-waste.html",
  "trade-waste-2": "services/trade-waste.html",
  "trade-waste-monitoring": "services/trade-waste.html",
  "pictures-trade-waste": "services/trade-waste.html",
  "rainfall-monitoring": "services/rainfall-monitoring.html",
  // The old Rain Gauges page.
  "aquaculture-1": "services/rainfall-monitoring.html",
  weather: "services/rainfall-monitoring.html",
  "weather-station": "services/rainfall-monitoring.html",
  "overflow-alarms": "services/blockage-overflow-alarms.html",
  "alarming-stations": "services/blockage-overflow-alarms.html",
  // The old Real Time Alarming page.
  "new-page-3": "services/blockage-overflow-alarms.html",
  "water-quality": "services/water-quality-monitoring.html",
  "analytical-monitoring": "services/water-quality-monitoring.html",
  "ph-monitors": "services/water-quality-monitoring.html",
  "do-disolved-oxygen": "services/water-quality-monitoring.html",
  "orp-1": "services/water-quality-monitoring.html",
  // An analyser and controller range the new site no longer lists.
  "analytical-sensor-logger-configuration": "services/water-quality-monitoring.html",
  "aquas-ph": "services/water-quality-monitoring.html",
  bod: "services/water-quality-monitoring.html",
  cod: "services/water-quality-monitoring.html",
  toc: "services/water-quality-monitoring.html",
  pahs: "services/water-quality-monitoring.html",
  "new-page-14": "services/water-quality-monitoring.html",
  "new-page-18": "services/water-quality-monitoring.html",
  "new-page-25": "services/water-quality-monitoring.html",
  "new-page-64": "services/water-quality-monitoring.html",
  "new-page-66": "services/water-quality-monitoring.html",
  "new-page-70": "services/water-quality-monitoring.html",
  "new-page-74": "services/water-quality-monitoring.html",
  "new-page-78": "services/water-quality-monitoring.html",
  "ec03-logger": "services/water-quality-monitoring.html",
  "pro-controller": "services/water-quality-monitoring.html",
  "multiparameter-controller": "services/water-quality-monitoring.html",
  "sm63-radar-flow": "services/water-quality-monitoring.html",
  "sm63-radar-flow-1": "services/water-quality-monitoring.html",
  "smr60-ultrasonic-level": "services/water-quality-monitoring.html",
  telemetry: "services/scada-telemetry-integration.html",
  "wireless-telemetry": "services/scada-telemetry-integration.html",
  // The old SCADA page.
  "new-page-1": "services/scada-telemetry-integration.html",
  // Solutions
  "waste-water-montioring": "solutions/wastewater-monitoring.html",
  "waste-water": "solutions/wastewater-monitoring.html",
  "environmental-monitoring": "solutions/environmental-monitoring.html",
  "river-and-waterway-monitoring": "solutions/environmental-monitoring.html",
  "soil-agricultural": "solutions/environmental-monitoring.html",
  "automatic-sampling": "solutions/automatic-sampling.html",
  "automatic-samplers": "solutions/automatic-sampling.html",
  "automatic-samplers-1": "solutions/automatic-sampling.html",
  "network-thermal-monitoring": "solutions/network-thermal-monitoring.html",
  "structure-performance-and-monitoring-1": "solutions/structure-performance.html",
  "asset-monitoring-and-servicing": "solutions/structure-performance.html",
  "structure-performance-and-monitoring": "solutions/structure-performance.html",
  structural: "solutions/structure-performance.html",
  "structural-monitoring": "solutions/structure-performance.html",
  "new-page-4-1": "solutions/asset-network-assessment.html",
  "new-page-4": "solutions/asset-network-assessment.html",
  // The old Real Time Network Assessments page.
  water: "solutions/asset-network-assessment.html",
  // Products
  "product-1": "products/index.html",
  "products-1": "products/index.html",
  eds: "products/eds.html",
  psm: "products/eds.html",
  epm2: "products/eds.html",
  ems003: "products/eds.html",
  ems050: "products/eds.html",
  "ec-eds": "products/eds.html",
  // The old pressure pages, now the EPM-2 pressure logger.
  "pressure-monitoring": "products/eds.html",
  "pressure-sensors": "products/eds.html",
  ilab: "products/ilab-901.html",
  "e-flow": "products/e-flow-3.html",
  metalog: "products/metalog-4g.html",
  "flowsense-1": "flowsense.html",
  detectronics: "products/detectronic.html",
  msfm: "products/msfm-s2-5t.html",
  lidott: "products/detectronic.html",
  "lidott-r": "products/detectronic.html",
  "multi-channel-data-loggers": "products/detectronic.html",
  "lidott-alarm": "products/lidott-alarm.html",
  "ori-index": "products/ori.html",
  "aqua-mini": "products/ori.html",
  "nemo-1-m-pp": "products/ori.html",
  ori: "products/ori.html",
  ilink: "products/ori.html",
  mlog: "products/ori.html",
  "xzone-com": "products/ori.html",
  "optical-camera-system": "products/ori.html",
  "basic-mobile-refrigerator-1": "products/ori.html",
  "portable-sampler-iecex-and-atex-rated": "products/ori.html",
  "stationary-iecex-atex-sampler": "products/ori.html",
  "stationary-iecex-atex-sampler-1": "products/ori.html",
  "wall-sampler": "products/ori.html",
  "hach-flow": "products/hach-flow.html",
  "fl1500-logger": "products/hach-flow.html",
  "fl900-logger": "products/hach-flow.html",
  "flodar-sensor": "products/hach-flow.html",
  "flotote-3-sensor": "products/hach-flow.html",
  fh950: "products/hach-flow.html",
  "sc200-controller": "products/hach-flow.html",
  flostation: "products/hach-flow.html",
  "sub-av-sensor": "products/hach-flow.html",
  "av-sensor-with-bubbler": "products/hach-flow.html",
  "low-profile-velocity-sensor": "products/hach-flow.html",
  "ultrasonic-depth-sensors": "products/hach-flow.html",
  "flodar-gal": "products/hach-flow.html",
  beadedstream: "products/beadedstream.html",
  d605: "products/beadedstream.html",
  "spot-logger": "products/beadedstream.html",
  mlink: "products/beadedstream.html",
  "temperature-string": "products/beadedstream.html",
  "thermistor-string-1": "products/beadedstream.html",
  "thermistor-string": "products/beadedstream.html",
  beadedcloud: "products/beadedstream.html",
  "capture-mobile-app": "products/beadedstream.html",
  microlevel: "products/microlevel.html",
  "microlevel-portable-sampler": "products/microlevel.html",
  aquamonitrix: "products/aquamonitrix.html",
  "dynaflox-2": "products/dynaflox.html",
  dynaflox: "products/dynaflox.html",
  dynameter: "products/dynaflox.html",
  "3in1": "products/dynaflox.html",
  dmtfh: "products/dynaflox.html",
  dmtfp: "products/dynaflox.html",
  dmtfw: "products/dynaflox.html",
  ultra: "products/dynaflox.html",
  ultrad: "products/dynaflox.html",
  ultraf: "products/dynaflox.html",
  // Dynaflox's Ultra S water meter and Dyna Probe level meter.
  "ultrasonic-depth": "products/dynaflox.html",
  "ultrasonic-depth-1": "products/dynaflox.html",
};

// Documents the old site served from /s/<file name>, which people still follow
// from bookmarks, emails and other sites. The build puts a copy of the document
// in src/assets/docs at each old address.
export const oldFiles = {
  "DNS-51-MSFM-S2-5T-Installation-and-Maintenance-Iss-3-07-06-21.pdf": "detectronic-msfm-s2-5t-manual.pdf",
  "DNS-51-MSFM-S2-5T-Installation-and-Maintenance-Iss-3-07-06-21-xjce.pdf": "detectronic-msfm-s2-5t-manual.pdf",
};

// The EMS-Flow download page (ems-flow/index.html), for sending to clients.
// Unlisted, like the project pages. The installer is not in this repository:
// it is uploaded in /admin and sent by the server at `server`
// (server/software.mjs), which also gives the page its version and size.
export const emsFlow = {
  server: "https://analytics.e-d-s.com.au",
  title: "Download EMS-Flow for Windows | EDS",
  description: "Download EMS-Flow, the EDS software that sets up and commissions the EVO AV area velocity flow sensor.",
  heading: "Download EMS-Flow",
  lede: "Set up your EVO AV, check it against a manual dip and leave site with a finished commissioning report.",
  needs: [
    ["Computer", "Windows 10 or 11, 64-bit"],
    ["Sensor", "EVO AV or EVO AV-EC"],
    ["Adapter", "USB to RS485"],
    ["Internet", "Only to download. It runs offline on site."],
  ],
  install: {
    heading: "Install it in three steps",
    lede: "Already have EMS-Flow? Close it and install over the top. There's no need to uninstall first.",
    steps: [
      ["Open the file", "Download EMS-Flow, then open the installer from your Downloads folder."],
      ["Let Windows run it", "Windows may say it doesn't recognise the app. Check the file name starts with EMS-Flow-Setup, then choose More info and Run anyway."],
      ["Follow the prompts", "EMS-Flow adds a shortcut to your desktop. Plug in the adapter and it connects to the sensor by itself."],
    ],
    drivers: { text: "Adapter not showing up? It may need a driver. Choose the one for its chip:", links: [["CH340 or CH341", "https://www.wch-ic.com/downloads/CH341SER_EXE.html"], ["CP210x", "https://www.silabs.com/developers/usb-to-uart-bridge-vcp-drivers"], ["FTDI", "https://ftdichip.com/drivers/vcp-drivers/"]] },
  },
  setup: {
    heading: "Set up an EVO AV in six steps",
    lede: "EMS-Flow follows the order you work in on site.",
    items: [
      ["Prepare", "Enter the site and technician, then zero the depth with the sensor dry and in hand."],
      ["Pipe or channel", "Choose the shape and pick a common sewer size, or enter your own measurements."],
      ["Readings", "Set the averaging time and logging mode to suit mains, solar or battery power."],
      ["Save to sensor", "One press writes every setting and reads each one back."],
      ["Install and check", "Watch live depth, velocity and flow, and check them against a manual dip."],
      ["Record and finish", "One press stops the recording and saves the report."],
    ],
    screen: { name: "ems-flow-check", alt: "The Install and check step in EMS-Flow: live depth, velocity and flow, with the depth checked against a manual dip and the velocity against a handheld meter, both within tolerance.", caption: "Each check passes or fails on the spot." },
  },
  report: {
    heading: "The report is done when you are",
    lede: "One press exports a PDF with the result, site details, sensor settings and every check.",
    list: ["Charts of depth, velocity and flow during the install", "Notes, captioned photos and sign off", "A CSV file of every reading", "Saved as you go, so a flat battery won't cost you a site visit"],
    screen: { name: "ems-flow-report", alt: "Page one of an EVO commissioning report, marked Commissioned, with mean depth, velocity and flow, site and installation details and the sensor configuration.", caption: "Page one of the commissioning report." },
  },
  dashboard: { name: "ems-flow-dashboard", alt: "The EMS-Flow dashboard, with flow, depth and velocity in large figures, trend lines under each, install checks and the last five readings." },
};

// Client project pages: photos and clips from a job, for sending to the
// client. They sit at an address with a random part, are left out of the
// menus, search, the sitemap, llms.txt and IndexNow, and tell search engines
// not to index them (build.mjs, `unlisted`). The repository is public, so
// nothing here is secret: keep asset numbers, findings and anything from a
// "commercial in confidence" report off these pages. Media is cut by
// tools/project_media.sh into src/assets/projects/<folder>.
export const projectPages = [
  {
    slug: "slr-3f35c29e",
    folder: "slr",
    client: "SLR Consulting",
    title: "Bridge Street Sewer Monitoring for SLR | EDS",
    description: "Photos and clips from the two Bridge Street sewer flow monitoring sites in Fortitude Valley, for SLR Consulting.",
    heading: "Bridge Street sewer flow monitoring",
    lede: "Photos and clips from the two sewer manholes we monitor on the relocated Bridge Street sewer in Fortitude Valley.",
    facts: [
      ["Client", "SLR Consulting"],
      ["Sites", "Bridge Street and Wickham Street, Fortitude Valley"],
      ["Installed", "2 November 2026"],
      ["Site visit", "25 November 2026"],
    ],
    sites: [
      {
        id: "bridge-street",
        label: "Site 1",
        title: "Bridge Street 25-11-26",
        note: "The upstream site, in Bridge Street.",
        clips: [["bridge-1", "Clip 1", "0:30"], ["bridge-2", "Clip 2", "0:32"]],
        photos: [
          ["bridge-down", "Looking down the sewer manhole"],
          ["bridge-sensor", "The sensor in the channel"],
          ["bridge-debris-removed", "Debris removed"],
          ["bridge-bolt-repairs", "Bolt repairs"],
          ["bridge-mortar", "The repair mortar used"],
        ],
      },
      {
        id: "wickham-street",
        label: "Site 2",
        title: "Wickham Street Removal 25-11-26",
        note: "The downstream site, where the line meets the Wickham Street sewer.",
        clips: [["wickham-1", "Clip 1", "0:23"], ["wickham-2", "Clip 2", "0:33"]],
        photos: [["wickham-debris-removed", "Debris removed from the side 150 mm line"]],
      },
    ],
  },
];
