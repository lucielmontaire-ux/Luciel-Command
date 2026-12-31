import { useMemo, useState } from "react";
import "./ComparableResearch.css";

type Enrichment = {
  apn: string;
  sqft: number | null;
  subdivision: string;
  latitude: number | null;
  longitude: number | null;
  propertyType: string;
};

type Sale = {
  apn: string;
  address: string;
  city: string;
  zip: string;
  saleDate: Date | null;
  price: number;
  propertyType: string;
  enrichment?: Enrichment;
};

type Comp = Sale & {
  distance: number | null;
  sizeDifference: number | null;
  subdivisionMatch: boolean;
  historical: boolean;
  reasons: string[];
};


function clean(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function numberValue(value: string): number | null {
  const n = Number(value.replace(/[$,\s]/g, ""));
  return value.trim() && Number.isFinite(n) && n >= 0 ? n : null;
}

function parseSaleDate(value: string): Date | null {
  const raw = value.trim();

  if (/^\d{6}$/.test(raw)) {
    const month = Number(raw.slice(0, 2));
    const year = Number(raw.slice(2, 6));
    if (month >= 1 && month <= 12) return new Date(year, month - 1, 1);
  }

  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function csvRows(source: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < source.length; i++) {
    const char = source[i];

    if (char === '"') {
      if (quoted && source[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && source[i + 1] === "\n") i++;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }

  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function haversine(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) {
  const radians = (n: number) => (n * Math.PI) / 180;
  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) *
      Math.cos(radians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  return 3958.8 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getHeader(headers: string[], aliases: string[]) {
  return headers.findIndex((header) =>
    aliases.includes(clean(header)),
  );
}

function parseEnrichment(source: string): Map<string, Enrichment> {
  const rows = csvRows(source);
  if (rows.length < 2) return new Map();

  const headers = rows[0];
  const indexes = {
    apn: getHeader(headers, ["apn", "parcelnumber", "parcelid", "parcel"]),
    sqft: getHeader(headers, ["sqft", "livingsqft", "livingarea", "squarefeet", "buildingarea"]),
    subdivision: getHeader(headers, ["subdivision", "subdivisionname", "neighborhood"]),
    latitude: getHeader(headers, ["latitude", "lat", "y"]),
    longitude: getHeader(headers, ["longitude", "lon", "lng", "x"]),
    propertyType: getHeader(headers, ["propertytype", "propertytypedesc", "assettype", "usetype"]),
  };

  if (indexes.apn < 0) {
    throw new Error("Enrichment CSV needs an APN or PARCELNUMBER column.");
  }

  const output = new Map<string, Enrichment>();

  for (const row of rows.slice(1)) {
    const apn = clean(row[indexes.apn] ?? "");
    if (!apn) continue;

    const get = (index: number) => index >= 0 ? row[index] ?? "" : "";

    output.set(apn, {
      apn,
      sqft: numberValue(get(indexes.sqft)),
      subdivision: get(indexes.subdivision),
      latitude: numberValue(get(indexes.latitude)),
      longitude: numberValue(get(indexes.longitude)),
      propertyType: get(indexes.propertyType),
    });
  }

  return output;
}

function parseSales(source: string): Sale[] {
  const lines = source.split(/\r?\n/).filter((line) => line.trim());
  const pipeDelimited = lines[0]?.includes("|") ?? false;

  if (pipeDelimited) {
    return lines.map((line) => {
      const cells = line.split("|");

      return {
        apn: clean(cells[0] ?? ""),
        saleDate: parseSaleDate(cells[1] ?? ""),
        price: numberValue(cells[2] ?? "") ?? 0,
        propertyType: cells[8] || cells[9] || "",
        address: cells[10] || "",
        city: cells[12] || "",
        zip: cells[13] || "",
      };
    }).filter((sale) => sale.apn && sale.price > 0);
  }

  const rows = csvRows(source);
  if (rows.length < 2) return [];

  const headers = rows[0];
  const indexes = {
    apn: getHeader(headers, ["apn", "parcelnumber", "parcelid", "parcel"]),
    date: getHeader(headers, ["saledate", "recordeddate", "transferdate"]),
    price: getHeader(headers, ["saleprice", "price", "consideration"]),
    type: getHeader(headers, ["propertytype", "propertytypedesc", "usetype"]),
    address: getHeader(headers, ["situsaddress", "address", "propertyaddress"]),
    city: getHeader(headers, ["situscity", "city"]),
    zip: getHeader(headers, ["situszip", "zip", "zipcode"]),
  };

  if (indexes.apn < 0 || indexes.price < 0) {
    throw new Error("Sales CSV needs parcel/APN and sale-price columns.");
  }

  return rows.slice(1).map((row) => ({
    apn: clean(row[indexes.apn] ?? ""),
    saleDate: parseSaleDate(row[indexes.date] ?? ""),
    price: numberValue(row[indexes.price] ?? "") ?? 0,
    propertyType: indexes.type >= 0 ? row[indexes.type] ?? "" : "",
    address: indexes.address >= 0 ? row[indexes.address] ?? "" : "",
    city: indexes.city >= 0 ? row[indexes.city] ?? "" : "",
    zip: indexes.zip >= 0 ? row[indexes.zip] ?? "" : "",
  })).filter((sale) => sale.apn && sale.price > 0);
}

function buildCandidates(
  sales: Sale[],
  enrichment: Map<string, Enrichment>,
  subject: {
    subdivision: string;
    zip: string;
    sqft: number | null;
    latitude: number | null;
    longitude: number | null;
    assetType: string;
  },
): Comp[] {
  const now = new Date();
  const recentCutoff = new Date(now);
  recentCutoff.setMonth(recentCutoff.getMonth() - 24);

  const historicalCutoff = new Date(now);
  historicalCutoff.setFullYear(historicalCutoff.getFullYear() - 8);

  const historyStart = new Date(now);
  historyStart.setFullYear(historyStart.getFullYear() - 5);

  const seen = new Set<string>();
  const candidates: Comp[] = [];

  for (const sale of sales) {
    const key = `${sale.apn}-${sale.saleDate?.getTime()}-${sale.price}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const enriched = enrichment.get(sale.apn);
    const combined: Sale = { ...sale, enrichment: enriched };

    const sqft = enriched?.sqft ?? null;
    const subdivision = enriched?.subdivision ?? "";
    const latitude = enriched?.latitude ?? null;
    const longitude = enriched?.longitude ?? null;

    const subdivisionMatch =
      !!subject.subdivision &&
      clean(subject.subdivision) === clean(subdivision);

    const distance =
      subject.latitude !== null &&
      subject.longitude !== null &&
      latitude !== null &&
      longitude !== null
        ? haversine(subject.latitude, subject.longitude, latitude, longitude)
        : null;

    const sizeDifference =
      subject.sqft !== null && sqft !== null
        ? Math.abs(subject.sqft - sqft)
        : null;

    const typeText = `${sale.propertyType} ${enriched?.propertyType ?? ""}`.toLowerCase();
    const subjectType = subject.assetType.toLowerCase();

    if (
      subjectType === "sfr" &&
      typeText &&
      !/single|residential|dwelling|family|sfr/.test(typeText)
    ) continue;

    if (
      subject.zip &&
      sale.zip &&
      subject.zip !== sale.zip &&
      !subdivisionMatch
    ) continue;

    const historical =
      !!sale.saleDate &&
      sale.saleDate >= historicalCutoff &&
      sale.saleDate < historyStart;

    if (!sale.saleDate || sale.saleDate < historicalCutoff) continue;

    const reasons: string[] = [];
    if (!sale.saleDate) reasons.push("Sale date missing");
    if (!subdivision) reasons.push("Subdivision unavailable");
    if (sizeDifference === null) reasons.push("Square footage unavailable");
    if (distance === null) reasons.push("Coordinates unavailable");
    if (!sale.zip) reasons.push("ZIP unavailable");

    if (sizeDifference !== null && sizeDifference > 150) continue;
    if (distance !== null && distance > 0.7) continue;

    candidates.push({
      ...combined,
      distance,
      sizeDifference,
      subdivisionMatch,
      historical,
      reasons,
    });
  }

  return candidates.sort((a, b) => {
    if (a.historical !== b.historical) return Number(a.historical) - Number(b.historical);
    if (a.subdivisionMatch !== b.subdivisionMatch) return Number(b.subdivisionMatch) - Number(a.subdivisionMatch);
    if (a.distance === null) return 1;
    if (b.distance === null) return -1;
    return a.distance - b.distance;
  });
}

export default function ComparableResearch() {
  const [subject, setSubject] = useState({
    address: "",
    assetType: "SFR",
    subdivision: "",
    zip: "",
    sqft: "",
    latitude: "",
    longitude: "",
  });

  const [sales, setSales] = useState<Sale[]>([]);
  const [enrichment, setEnrichment] = useState<Map<string, Enrichment>>(new Map());
  const [salesName, setSalesName] = useState("");
  const [enrichmentName, setEnrichmentName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const candidates = useMemo(() => {
    return buildCandidates(
      sales,
      enrichment,
      {
        subdivision: subject.subdivision,
        zip: subject.zip,
        sqft: numberValue(subject.sqft),
        latitude: numberValue(subject.latitude),
        longitude: numberValue(subject.longitude),
        assetType: subject.assetType,
      },
    );
  }, [sales, enrichment, subject]);

  const recent = candidates.filter((item) => !item.historical);
  const historical = candidates.filter((item) => item.historical);
  const coordinateReady =
    numberValue(subject.latitude) !== null &&
    numberValue(subject.longitude) !== null;

  const radius05 = recent.filter((item) =>
    item.distance !== null && item.distance <= 0.5,
  );

  const radius07 = recent.filter((item) =>
    item.distance !== null && item.distance <= 0.7,
  );

  const selected = radius05.length >= 5
    ? radius05.slice(0, 10)
    : radius07.length >= 5
      ? radius07.slice(0, 10)
      : recent.slice(0, 10);

  const qualified = selected.filter((item) =>
    item.distance !== null &&
    item.sizeDifference !== null &&
    item.sizeDifference <= 150 &&
    item.saleDate !== null &&
    item.subdivisionMatch,
  );

  async function loadSales(file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage("");

    try {
      const parsed = parseSales(await file.text());
      setSales(parsed);
      setSalesName(file.name);
      setMessage(`${parsed.length.toLocaleString()} recorded sales imported.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Sales file could not be read.");
    } finally {
      setBusy(false);
    }
  }

  async function loadEnrichment(file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage("");

    try {
      const parsed = parseEnrichment(await file.text());
      setEnrichment(parsed);
      setEnrichmentName(file.name);
      setMessage(`${parsed.size.toLocaleString()} parcel enrichment records imported.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Parcel file could not be read.");
    } finally {
      setBusy(false);
    }
  }

  function update(key: keyof typeof subject, value: string) {
    setSubject((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="panel comparable-engine">
      <div className="comparable-heading">
        <div>
          <span className="eyebrow">03 / AUTOMATED RESEARCH</span>
          <h3>Comparable Research Engine</h3>
          <p className="muted">
            Local sales-data matching. Source records remain reviewable.
          </p>
        </div>
        <span className="comparable-engine-status">MARICOPA COUNTY / LOCAL DATA</span>
      </div>

      <div className="comparable-subject-grid">
        <label>Subject property address
          <input value={subject.address} onChange={(e) => update("address", e.target.value)} placeholder="Subject street address" />
        </label>
        <label>Asset type
          <select value={subject.assetType} onChange={(e) => update("assetType", e.target.value)}>
            <option value="SFR">SFR</option>
            <option value="Condo">Condo</option>
            <option value="Townhome">Townhome</option>
            <option value="Multifamily">Multifamily</option>
            <option value="Other">Other</option>
          </select>
        </label>
        <label>Subdivision
          <input value={subject.subdivision} onChange={(e) => update("subdivision", e.target.value)} placeholder="Exact subdivision name" />
        </label>
        <label>ZIP code
          <input value={subject.zip} onChange={(e) => update("zip", e.target.value)} placeholder="85000" />
        </label>
        <label>Living square feet
          <input inputMode="numeric" value={subject.sqft} onChange={(e) => update("sqft", e.target.value)} placeholder="1800" />
        </label>
        <label>Subject latitude
          <input inputMode="decimal" value={subject.latitude} onChange={(e) => update("latitude", e.target.value)} placeholder="Optional" />
        </label>
        <label>Subject longitude
          <input inputMode="decimal" value={subject.longitude} onChange={(e) => update("longitude", e.target.value)} placeholder="Optional" />
        </label>
      </div>

      <div className="comparable-import-grid">
        <label>
          <strong>01 / Sales Affidavit file</strong>
          <span>County pipe-delimited file or CSV export</span>
          <input type="file" accept=".txt,.dat,.csv,.psv" onChange={(e) => void loadSales(e.target.files?.[0])} />
          <small>{salesName || "No sales file loaded"}</small>
        </label>
        <label>
          <strong>02 / Parcel enrichment CSV</strong>
          <span>APN, square feet, subdivision, latitude, longitude</span>
          <input type="file" accept=".csv,.txt" onChange={(e) => void loadEnrichment(e.target.files?.[0])} />
          <small>{enrichmentName || "No enrichment file loaded"}</small>
        </label>
      </div>

      {message && <p className="comparable-message" role="status">{busy ? "Reading file…" : message}</p>}

      <div className="comparable-stats">
        <div><span>Sales loaded</span><strong>{sales.length.toLocaleString()}</strong></div>
        <div><span>Parcel records</span><strong>{enrichment.size.toLocaleString()}</strong></div>
        <div><span>Recent candidates</span><strong>{recent.length}</strong></div>
        <div><span>Strictly qualified</span><strong>{qualified.length}</strong></div>
      </div>

      {!coordinateReady && (
        <p className="comparable-warning">
          Radius screening is not verified yet. Add the subject coordinates and ensure the parcel CSV contains latitude and longitude. Results without coordinates are candidates only, not distance-qualified comps.
        </p>
      )}

      {sales.length === 0 ? (
        <p className="comparable-empty">
          Import the county Sales Affidavit file to begin. No live or fabricated sales are displayed.
        </p>
      ) : candidates.length === 0 ? (
        <p className="comparable-empty">
          No matching sales found with the current subject criteria and imported records.
        </p>
      ) : (
        <div className="comparable-results">
          <div className="comparable-results-heading">
            <strong>Research results</strong>
            <span>{selected.length} recent candidate(s) · {historical.length} historical record(s) available</span>
          </div>
          <div className="comparable-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sale property</th>
                  <th>Recorded price</th>
                  <th>Sale date</th>
                  <th>Size</th>
                  <th>Distance</th>
                  <th>Subdivision</th>
                  <th>Evidence status</th>
                </tr>
              </thead>
              <tbody>
                {[...selected, ...historical.slice(0, Math.max(0, 10 - selected.length))].map((item, index) => (
                  <tr key={`${item.apn}-${index}`}>
                    <td>{item.address || "Address unavailable"}<small>{item.city} {item.zip}</small></td>
                    <td>${item.price.toLocaleString("en-US")}</td>
                    <td>{item.saleDate?.toLocaleDateString("en-US", { month: "short", year: "numeric" }) ?? "Unknown"}</td>
                    <td>{item.enrichment?.sqft?.toLocaleString() ?? "—"}</td>
                    <td>{item.distance === null ? "Unverified" : `${item.distance.toFixed(2)} mi`}</td>
                    <td>{item.subdivisionMatch ? "Same subdivision" : item.enrichment?.subdivision || "Unknown"}</td>
                    <td>{item.historical ? "Historical fallback" : item.reasons.length ? `Review: ${item.reasons.join(", ")}` : "Review required"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <p className="comparable-footnote">
        County sales affidavits are recorded sale evidence, not an MLS verification of arm’s-length status or property condition. Confirm deed details, multi-parcel indicators, property characteristics and market similarity before using any result in underwriting.
      </p>
    </section>
  );
}
