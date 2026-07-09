/* ============================================================
   SKYLINE MALL — First Floor map data
   Traced (simplified) from "HQ Blueprint.png", revision 12-05-2024.
   Grid units: 1 unit ≈ 1 metre. x → east, z → south.
   Floor spans x: 0..100, z: 0..116.
   ============================================================ */

const MAP = {
  mallName: "SKYLINE MALL",
  floorLabel: "First Floor",
  width: 100,
  depth: 116,

  // Walkable corridors (rectangles: x, z, w, d)
  corridors: [
    { x: 8,  z: 8,   w: 86, d: 6 },   // H1 — north walkway
    { x: 8,  z: 32,  w: 86, d: 6 },   // H2 — upper walkway (West/North Court)
    { x: 0,  z: 56,  w: 100, d: 6 },  // H3 — central walkway (west & east gates)
    { x: 8,  z: 80,  w: 86, d: 6 },   // H4 — lower walkway (South/East Court)
    { x: 8,  z: 104, w: 86, d: 6 },   // H5 — south walkway
    { x: 8,  z: 8,   w: 6, d: 102 },  // V1 — west ring
    { x: 28, z: 8,   w: 6, d: 102 },  // V2
    { x: 48, z: 0,   w: 6, d: 116 },  // V3 — central spine (north & south gates)
    { x: 68, z: 8,   w: 6, d: 102 },  // V4
    { x: 88, z: 8,   w: 6, d: 78 },   // V5 — east ring (ends at Event Hall)
  ],

  // Open plazas (walkable discs) — the five courts from the blueprint
  courts: [
    { name: "WEST COURT",   cx: 31, cz: 35, r: 8  },
    { name: "NORTH COURT",  cx: 71, cz: 35, r: 8  },
    { name: "CENTRE COURT", cx: 51, cz: 59, r: 10 },
    { name: "SOUTH COURT",  cx: 31, cz: 83, r: 8  },
    { name: "EAST COURT",   cx: 71, cz: 83, r: 8  },
  ],

  // Mall entrances — quick "I am here" spots
  gates: [
    { id: "gate-n", name: "North Gate", x: 51,  z: 3,   dir: "s" },
    { id: "gate-s", name: "South Gate", x: 51,  z: 113, dir: "n" },
    { id: "gate-w", name: "West Gate",  x: 3,   z: 59,  dir: "e" },
    { id: "gate-e", name: "East Gate",  x: 97,  z: 59,  dir: "w" },
  ],

  // Shop categories → base colours & block heights
  categories: {
    retail:   { label: "Retail",        color: null,      h: 4.4 }, // colour from palette
    anchor:   { label: "Anchor Store",  color: null,      h: 8.0 },
    food:     { label: "Food & Drink",  color: "#ff9f43", h: 5.0 },
    services: { label: "Services",      color: "#2ecc71", h: 4.4 },
    bank:     { label: "Bank",          color: "#8fa3b8", h: 5.2 },
    event:    { label: "Event Hall",    color: "#a55eea", h: 7.0 },
    admin:    { label: "Offices",       color: "#c68642", h: 6.0 },
  },

  retailPalette: [
    "#ff6b6b", "#4ecdc4", "#ffd93d", "#7d6cf0", "#ff8fab", "#00b894",
    "#fdcb6e", "#74b9ff", "#e17055", "#a29bfe", "#55efc4", "#f78fb3",
  ],

  /* Shops: id, default name, rect (x, z, w, d), category.
     Names/unit codes follow the blueprint where labelled. */
  shops: [
    // ---- North strip (faces north walkway) ----
    { id: "n1", name: "U1-201", x: 8,  z: 2, w: 10, d: 6, cat: "retail" },
    { id: "n2", name: "U1-202", x: 18, z: 2, w: 10, d: 6, cat: "retail" },
    { id: "n3", name: "U1-203", x: 28, z: 2, w: 10, d: 6, cat: "retail" },
    { id: "n4", name: "U1-204", x: 38, z: 2, w: 10, d: 6, cat: "retail" },
    { id: "n5", name: "U1-205", x: 54, z: 2, w: 10, d: 6, cat: "retail" },
    { id: "n6", name: "U1-206", x: 64, z: 2, w: 10, d: 6, cat: "retail" },
    { id: "n7", name: "U1-207", x: 74, z: 2, w: 10, d: 6, cat: "retail" },
    { id: "n8", name: "U1-208", x: 84, z: 2, w: 10, d: 6, cat: "retail" },

    // ---- South strip (faces south walkway) ----
    { id: "s1", name: "U1-301", x: 8,  z: 110, w: 10, d: 6, cat: "retail" },
    { id: "s2", name: "U1-302", x: 18, z: 110, w: 10, d: 6, cat: "retail" },
    { id: "s3", name: "U1-303", x: 28, z: 110, w: 10, d: 6, cat: "retail" },
    { id: "s4", name: "U1-304", x: 38, z: 110, w: 10, d: 6, cat: "retail" },
    { id: "s5", name: "U1-305", x: 54, z: 110, w: 10, d: 6, cat: "retail" },
    { id: "s6", name: "U1-306", x: 64, z: 110, w: 10, d: 6, cat: "retail" },
    { id: "s7", name: "U1-307", x: 74, z: 110, w: 10, d: 6, cat: "retail" },
    { id: "s8", name: "U1-308", x: 84, z: 110, w: 10, d: 6, cat: "retail" },

    // ---- West edge column ----
    { id: "w1", name: "U1-101", x: 2, z: 14, w: 6, d: 6, cat: "retail" },
    { id: "w2", name: "U1-102", x: 2, z: 20, w: 6, d: 6, cat: "retail" },
    { id: "w3", name: "U1-103", x: 2, z: 26, w: 6, d: 6, cat: "retail" },
    { id: "w4", name: "U1-104", x: 2, z: 38, w: 6, d: 6, cat: "retail" },
    { id: "w5", name: "U1-105", x: 2, z: 44, w: 6, d: 6, cat: "retail" },
    { id: "w6", name: "U1-106", x: 2, z: 50, w: 6, d: 6, cat: "retail" },
    { id: "w7", name: "Large Format Store C", x: 0, z: 62, w: 8, d: 18, cat: "anchor", color: "#9aa7b8" },
    { id: "w8", name: "U1-107", x: 2, z: 86, w: 6, d: 6, cat: "retail" },
    { id: "w9", name: "U1-108", x: 2, z: 92, w: 6, d: 6, cat: "retail" },
    { id: "w10", name: "U1-109", x: 2, z: 98, w: 6, d: 6, cat: "retail" },

    // ---- East edge column ----
    { id: "e1", name: "U1-111", x: 94, z: 14, w: 6, d: 6, cat: "retail" },
    { id: "e2", name: "U1-112", x: 94, z: 20, w: 6, d: 6, cat: "retail" },
    { id: "e3", name: "U1-113", x: 94, z: 26, w: 6, d: 6, cat: "retail" },
    { id: "e4", name: "U1-114", x: 94, z: 38, w: 6, d: 6, cat: "retail" },
    { id: "e5", name: "U1-115", x: 94, z: 44, w: 6, d: 6, cat: "retail" },
    { id: "e6", name: "U1-116", x: 94, z: 50, w: 6, d: 6, cat: "retail" },
    { id: "e7", name: "U1-025", x: 94, z: 62, w: 6, d: 9, cat: "services" },
    { id: "e8", name: "U1-028", x: 94, z: 71, w: 6, d: 9, cat: "services" },

    // ---- Row 1 (between north & upper walkways) ----
    { id: "a1", name: "Retail Space 01", x: 14, z: 14, w: 14, d: 9, cat: "retail" },
    { id: "a2", name: "U1-117",          x: 14, z: 23, w: 14, d: 9, cat: "retail" },
    { id: "b1", name: "Large Format Store A", x: 34, z: 14, w: 14, d: 18, cat: "anchor", color: "#54a0ff" },
    { id: "c1", name: "U1-002", x: 54, z: 14, w: 14, d: 6, cat: "services" },
    { id: "c2", name: "U1-004", x: 54, z: 20, w: 14, d: 6, cat: "services" },
    { id: "c3", name: "U1-007", x: 54, z: 26, w: 14, d: 6, cat: "services" },
    { id: "d1", name: "Large Format Store B", x: 74, z: 14, w: 14, d: 18, cat: "anchor", color: "#26de81" },

    // ---- Row 2 (between upper & central walkways) ----
    { id: "a3", name: "Retail Space 02", x: 14, z: 38, w: 14, d: 9, cat: "retail" },
    { id: "a4", name: "U1-024",          x: 14, z: 47, w: 14, d: 9, cat: "retail" },
    { id: "b2", name: "Retail Space 03", x: 34, z: 38, w: 14, d: 9, cat: "retail" },
    { id: "b3", name: "U1-032",          x: 34, z: 47, w: 14, d: 9, cat: "retail" },
    { id: "c4", name: "Food Court Area 2", x: 54, z: 38, w: 14, d: 9, cat: "food" },
    { id: "c5", name: "U1-003",            x: 54, z: 47, w: 14, d: 9, cat: "retail" },
    { id: "d2", name: "Food Court Area 1", x: 74, z: 38, w: 14, d: 18, cat: "food" },

    // ---- Row 3 (between central & lower walkways) ----
    { id: "a5", name: "U1-019", x: 14, z: 62, w: 14, d: 9, cat: "retail" },
    { id: "a6", name: "U1-018", x: 14, z: 71, w: 14, d: 9, cat: "retail" },
    { id: "b4", name: "U1-020", x: 34, z: 62, w: 14, d: 9, cat: "retail" },
    { id: "b5", name: "U1-006", x: 34, z: 71, w: 14, d: 9, cat: "retail" },
    { id: "c6", name: "U1-021", x: 54, z: 62, w: 14, d: 9, cat: "services" },
    { id: "c7", name: "U1-023", x: 54, z: 71, w: 14, d: 9, cat: "services" },
    { id: "d3", name: "U1-027", x: 74, z: 62, w: 14, d: 9, cat: "services" },
    { id: "d4", name: "Administration Offices", x: 74, z: 71, w: 14, d: 9, cat: "admin" },

    // ---- Row 4 (between lower & south walkways) ----
    { id: "a7", name: "U1-030", x: 14, z: 86, w: 14, d: 9, cat: "retail" },
    { id: "a8", name: "U1-031", x: 14, z: 95, w: 14, d: 9, cat: "retail" },
    { id: "b6", name: "U1-012", x: 34, z: 86, w: 14, d: 9, cat: "retail" },
    { id: "b7", name: "U1-013", x: 34, z: 95, w: 14, d: 9, cat: "retail" },
    { id: "k1", name: "Janata Bank",       x: 54, z: 86, w: 7, d: 9, cat: "bank" },
    { id: "k2", name: "Janata Bank Booth", x: 54, z: 95, w: 7, d: 9, cat: "bank" },
    { id: "f1", name: "U1-005", x: 61, z: 86, w: 7, d: 9, cat: "food" },
    { id: "f2", name: "U1-009", x: 61, z: 95, w: 7, d: 9, cat: "food" },
    { id: "ev", name: "Event Hall", x: 74, z: 86, w: 26, d: 18, cat: "event" },
  ],
};
