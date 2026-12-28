/* ==========================================================================
   HCMUS RPG — Harmonized Gen 3–5 / HD-2D Color Palettes & Zone Lighting Tints
   ========================================================================== */
window.HCMUSGame = window.HCMUSGame || {};

window.HCMUSGame.Palettes = {
  // Ground & Nature (Natural sun-warmed emerald & olive tones, never harsh neon)
  grass: {
    base: "#5da657",
    alt: "#579e52",
    light: "#72bc68",
    shade: "#468644",
    flower1: "#fbbf24",
    flower2: "#f472b6",
    flower3: "#f8fafc",
  },
  tallGrass: {
    dark: "#2d6a3e",
    mid: "#3d8b4f",
    tip: "#67b868",
    highlight: "#98db88",
  },
  road: {
    asphalt: "#4b5563",
    asphaltAlt: "#46505e",
    curbLight: "#d1d5db",
    curbDark: "#9ca3af",
    lineWhite: "#f1f5f9",
    lineYellow: "#fcd34d",
    paverA: "#d6d3cb",
    paverB: "#cbc7be",
    paverGrout: "#a8a29e",
  },
  water: {
    deep: "#0284c7",
    mid: "#0ea5e9",
    foam: "#e0f2fe",
    rim: "#e2e8f0",
    rimShadow: "#94a3b8",
  },
  // Architectural Themes matching Official HCMUS CS2 Schematic
  buildings: {
    academicRoof: "#c79a52",      // Warm sand-gold / terracotta roofs (Tòa A-F on schematic)
    academicRoofShade: "#9d7438",
    academicWall: "#f4efe6",
    academicWallShade: "#ded6c8",
    buildingGRoof: "#cbd5e1",     // Modern silver-white block (Tòa G & PTNK)
    buildingGWall: "#f8fafc",
    ndhPrimary: "#1d4ed8",        // Iconic Blue-White Nhà Điều Hành
    ndhLight: "#eff6ff",
    ndhGlass: "#60a5fa",
    ndhGold: "#f59e0b",
    gymDome: "#d6b676",           // Iconic Golden-Beige Oval Dome (Nhà Thể Dục)
    gymDomeShade: "#a9894d",
    gymTrim: "#7c5f2c",
    nvhGreen: "#1f6f5b",          // Iconic Multi-story Green Building (Nhà Văn Hóa SV)
    nvhGreenLight: "#34a085",
    nvhGlass: "#a7f3d0",
    parkingRoof: "#475569",       // Angled Dark-Slate Parking Shed (Nhà Xe)
    parkingShade: "#334155",
  },
  // Subtle area lighting tints for atmospheric depth
  zoneTints: {
    outdoorWarm: "rgba(255, 244, 214, 0.06)",
    parkFresh: "rgba(187, 247, 208, 0.05)",
    parkingCool: "rgba(148, 163, 184, 0.07)",
    interiorLab: "rgba(224, 242, 254, 0.07)",
    interiorWarm: "rgba(254, 243, 199, 0.06)",
  },
};
