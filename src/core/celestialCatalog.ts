/**
 * Pure Astronomical Engine & Bright Star Catalog for darkmode.id 3D Celestial Map.
 * Computes true real-time horizontal coordinates (Altitude / Azimuth -> 3D sphere)
 * from any visitor's geographic latitude, longitude, and UTC timestamp.
 */

export interface CatalogStar {
  id: string;
  name: string;
  constellation: string;
  /** Right Ascension in decimal hours [0..24) */
  raHours: number;
  /** Declination in decimal degrees [-90..+90] */
  decDeg: number;
  /** Apparent visual magnitude (lower = brighter) */
  mag: number;
  /** Spectral warmth: true for K/M orange-amber giants (Betelgeuse, Antares, Aldebaran, Arcturus...) */
  warm?: boolean;
}

export interface ProjectedStar extends CatalogStar {
  /** Unit vector on local horizontal 3D celestial sphere (+Y zenith, -Z north, +X east) */
  x: number;
  y: number;
  z: number;
  altDeg: number;
  azDeg: number;
  aboveHorizon: boolean;
}

export interface SkyObserver {
  latDeg: number;
  lonDeg: number;
  label: string;
  isLiveGps: boolean;
}

export const DEFAULT_OBSERVER: SkyObserver = {
  latDeg: -22.9068,
  lonDeg: -43.1729,
  label: 'Rio de Janeiro',
  isLiveGps: false,
};

/**
 * 96 real bright stars spanning Southern & Northern skies (J2000 equatorial coordinates).
 */
export const BRIGHT_STARS: readonly CatalogStar[] = [
  // Crux (Cruzeiro do Sul)
  { id: 'acrux', name: 'Acrux', constellation: 'Cruzeiro do Sul', raHours: 12.443, decDeg: -63.099, mag: 0.77 },
  { id: 'mimosa', name: 'Mimosa', constellation: 'Cruzeiro do Sul', raHours: 12.795, decDeg: -59.689, mag: 1.25 },
  { id: 'gacrux', name: 'Gacrux', constellation: 'Cruzeiro do Sul', raHours: 12.519, decDeg: -57.113, mag: 1.63, warm: true },
  { id: 'imai', name: 'Imai', constellation: 'Cruzeiro do Sul', raHours: 12.252, decDeg: -58.749, mag: 2.79 },
  { id: 'ginan', name: 'Ginan', constellation: 'Cruzeiro do Sul', raHours: 12.356, decDeg: -60.401, mag: 3.59, warm: true },

  // Centaurus
  { id: 'rigil', name: 'Alfa Centauri', constellation: 'Centauro', raHours: 14.66, decDeg: -60.834, mag: -0.01, warm: true },
  { id: 'hadar', name: 'Hadar', constellation: 'Centauro', raHours: 14.064, decDeg: -60.373, mag: 0.61 },
  { id: 'menkent', name: 'Menkent', constellation: 'Centauro', raHours: 14.111, decDeg: -36.37, mag: 2.06, warm: true },
  { id: 'muhlifain', name: 'Muhlifain', constellation: 'Centauro', raHours: 12.692, decDeg: -48.96, mag: 2.17 },
  { id: 'eps_cen', name: 'Epsilon Cen', constellation: 'Centauro', raHours: 13.665, decDeg: -53.466, mag: 2.3 },
  { id: 'eta_cen', name: 'Eta Cen', constellation: 'Centauro', raHours: 14.592, decDeg: -42.158, mag: 2.31 },
  { id: 'zeta_cen', name: 'Zeta Cen', constellation: 'Centauro', raHours: 13.926, decDeg: -47.288, mag: 2.55 },

  // Orion (Órion & Três Marias)
  { id: 'rigel', name: 'Rigel', constellation: 'Órion', raHours: 5.242, decDeg: -8.202, mag: 0.13 },
  { id: 'betelgeuse', name: 'Betelgeuse', constellation: 'Órion', raHours: 5.919, decDeg: 7.407, mag: 0.42, warm: true },
  { id: 'bellatrix', name: 'Bellatrix', constellation: 'Órion', raHours: 5.419, decDeg: 6.35, mag: 1.64 },
  { id: 'alnilam', name: 'Alnilam', constellation: 'Órion', raHours: 5.603, decDeg: -1.202, mag: 1.69 },
  { id: 'alnitak', name: 'Alnitak', constellation: 'Órion', raHours: 5.679, decDeg: -1.943, mag: 1.77 },
  { id: 'mintaka', name: 'Mintaka', constellation: 'Órion', raHours: 5.533, decDeg: -0.299, mag: 2.23 },
  { id: 'saiph', name: 'Saiph', constellation: 'Órion', raHours: 5.796, decDeg: -9.67, mag: 2.09 },
  { id: 'meissa', name: 'Meissa', constellation: 'Órion', raHours: 5.586, decDeg: 9.934, mag: 3.33 },

  // Canis Major & Minor
  { id: 'sirius', name: 'Sirius', constellation: 'Cão Maior', raHours: 6.752, decDeg: -16.716, mag: -1.46 },
  { id: 'adhara', name: 'Adhara', constellation: 'Cão Maior', raHours: 6.977, decDeg: -28.972, mag: 1.5 },
  { id: 'wezen', name: 'Wezen', constellation: 'Cão Maior', raHours: 7.14, decDeg: -26.393, mag: 1.84 },
  { id: 'mirzam', name: 'Mirzam', constellation: 'Cão Maior', raHours: 6.378, decDeg: -17.956, mag: 1.98 },
  { id: 'aludra', name: 'Aludra', constellation: 'Cão Maior', raHours: 7.401, decDeg: -29.303, mag: 2.45 },
  { id: 'procyon', name: 'Procyon', constellation: 'Cão Menor', raHours: 7.655, decDeg: 5.225, mag: 0.34 },

  // Scorpius (Escorpião)
  { id: 'antares', name: 'Antares', constellation: 'Escorpião', raHours: 16.49, decDeg: -26.432, mag: 0.96, warm: true },
  { id: 'shaula', name: 'Shaula', constellation: 'Escorpião', raHours: 17.56, decDeg: -37.104, mag: 1.63 },
  { id: 'sargas', name: 'Sargas', constellation: 'Escorpião', raHours: 17.622, decDeg: -42.998, mag: 1.87 },
  { id: 'dschubba', name: 'Dschubba', constellation: 'Escorpião', raHours: 16.006, decDeg: -22.622, mag: 2.32 },
  { id: 'larawag', name: 'Larawag', constellation: 'Escorpião', raHours: 16.836, decDeg: -34.293, mag: 2.29, warm: true },
  { id: 'graffias', name: 'Graffias', constellation: 'Escorpião', raHours: 16.091, decDeg: -19.805, mag: 2.62 },
  { id: 'lesath', name: 'Lesath', constellation: 'Escorpião', raHours: 17.513, decDeg: -37.296, mag: 2.69 },
  { id: 'wei', name: 'Wei', constellation: 'Escorpião', raHours: 16.901, decDeg: -38.047, mag: 3.0 },
  { id: 'eta_sco', name: 'Eta Sco', constellation: 'Escorpião', raHours: 17.203, decDeg: -43.239, mag: 3.33 },

  // Sagittarius (Sagitário)
  { id: 'kaus_aus', name: 'Kaus Australis', constellation: 'Sagitário', raHours: 18.403, decDeg: -34.385, mag: 1.85 },
  { id: 'nunki', name: 'Nunki', constellation: 'Sagitário', raHours: 18.921, decDeg: -26.297, mag: 2.05 },
  { id: 'ascella', name: 'Ascella', constellation: 'Sagitário', raHours: 19.043, decDeg: -29.88, mag: 2.59 },
  { id: 'kaus_med', name: 'Kaus Media', constellation: 'Sagitário', raHours: 18.35, decDeg: -29.828, mag: 2.7, warm: true },
  { id: 'kaus_bor', name: 'Kaus Borealis', constellation: 'Sagitário', raHours: 18.466, decDeg: -25.422, mag: 2.81, warm: true },
  { id: 'alnasl', name: 'Alnasl', constellation: 'Sagitário', raHours: 18.097, decDeg: -30.424, mag: 2.99, warm: true },
  { id: 'phi_sgr', name: 'Phi Sgr', constellation: 'Sagitário', raHours: 18.761, decDeg: -26.991, mag: 3.17 },

  // Carina & Vela
  { id: 'canopus', name: 'Canopus', constellation: 'Carena', raHours: 6.399, decDeg: -52.696, mag: -0.74 },
  { id: 'miaplacidus', name: 'Miaplacidus', constellation: 'Carena', raHours: 9.22, decDeg: -69.717, mag: 1.68 },
  { id: 'avior', name: 'Avior', constellation: 'Carena', raHours: 8.375, decDeg: -59.51, mag: 1.86, warm: true },
  { id: 'aspidiske', name: 'Aspidiske', constellation: 'Carena', raHours: 9.285, decDeg: -59.275, mag: 2.25 },
  { id: 'regor', name: 'Suhail al Muhlif', constellation: 'Vela', raHours: 8.159, decDeg: -47.337, mag: 1.78 },
  { id: 'alsephina', name: 'Alsephina', constellation: 'Vela', raHours: 8.745, decDeg: -54.709, mag: 1.96 },
  { id: 'suhail', name: 'Suhail', constellation: 'Vela', raHours: 9.133, decDeg: -43.433, mag: 2.21, warm: true },

  // Taurus (Touro)
  { id: 'aldebaran', name: 'Aldebaran', constellation: 'Touro', raHours: 4.599, decDeg: 16.509, mag: 0.86, warm: true },
  { id: 'elnath', name: 'Elnath', constellation: 'Touro', raHours: 5.438, decDeg: 28.607, mag: 1.65 },
  { id: 'alcyone', name: 'Alcyone', constellation: 'Touro', raHours: 3.791, decDeg: 24.105, mag: 2.87 },
  { id: 'tianguan', name: 'Tianguan', constellation: 'Touro', raHours: 5.627, decDeg: 21.143, mag: 3.0 },
  { id: 'ain', name: 'Ain', constellation: 'Touro', raHours: 4.477, decDeg: 19.18, mag: 3.53, warm: true },
  { id: 'hyadum1', name: 'Hyadum I', constellation: 'Touro', raHours: 4.33, decDeg: 15.628, mag: 3.65, warm: true },

  // Gemini (Gêmeos)
  { id: 'pollux', name: 'Pollux', constellation: 'Gêmeos', raHours: 7.755, decDeg: 28.026, mag: 1.14, warm: true },
  { id: 'castor', name: 'Castor', constellation: 'Gêmeos', raHours: 7.577, decDeg: 31.888, mag: 1.58 },
  { id: 'alhena', name: 'Alhena', constellation: 'Gêmeos', raHours: 6.629, decDeg: 16.399, mag: 1.93 },
  { id: 'tejat', name: 'Tejat', constellation: 'Gêmeos', raHours: 6.383, decDeg: 22.514, mag: 2.88, warm: true },
  { id: 'mebsuta', name: 'Mebsuta', constellation: 'Gêmeos', raHours: 6.732, decDeg: 25.131, mag: 2.98, warm: true },

  // Leo (Leão)
  { id: 'regulus', name: 'Regulus', constellation: 'Leão', raHours: 10.139, decDeg: 11.967, mag: 1.35 },
  { id: 'denebola', name: 'Denebola', constellation: 'Leão', raHours: 11.818, decDeg: 14.572, mag: 2.13 },
  { id: 'algieba', name: 'Algieba', constellation: 'Leão', raHours: 10.333, decDeg: 19.842, mag: 2.08, warm: true },
  { id: 'zosma', name: 'Zosma', constellation: 'Leão', raHours: 11.235, decDeg: 20.524, mag: 2.56 },
  { id: 'chertan', name: 'Chertan', constellation: 'Leão', raHours: 11.237, decDeg: 15.43, mag: 3.33 },
  { id: 'adhafera', name: 'Adhafera', constellation: 'Leão', raHours: 10.278, decDeg: 23.417, mag: 3.44 },

  // Virgo & Boötes
  { id: 'spica', name: 'Spica', constellation: 'Virgem', raHours: 13.42, decDeg: -11.161, mag: 0.97 },
  { id: 'arcturus', name: 'Arcturus', constellation: 'Boieiro', raHours: 14.261, decDeg: 19.182, mag: -0.05, warm: true },
  { id: 'izar', name: 'Izar', constellation: 'Boieiro', raHours: 14.75, decDeg: 27.074, mag: 2.37, warm: true },

  // Summer Triangle: Lyra, Aquila, Cygnus
  { id: 'vega', name: 'Vega', constellation: 'Lira', raHours: 18.616, decDeg: 38.784, mag: 0.03 },
  { id: 'altair', name: 'Altair', constellation: 'Águia', raHours: 19.846, decDeg: 8.868, mag: 0.76 },
  { id: 'deneb', name: 'Deneb', constellation: 'Cisne', raHours: 20.69, decDeg: 45.28, mag: 1.25 },
  { id: 'sadr', name: 'Sadr', constellation: 'Cisne', raHours: 20.37, decDeg: 40.257, mag: 2.2 },
  { id: 'gienah_cyg', name: 'Aljanah', constellation: 'Cisne', raHours: 20.77, decDeg: 33.97, mag: 2.46, warm: true },
  { id: 'delta_cyg', name: 'Fawaris', constellation: 'Cisne', raHours: 19.75, decDeg: 45.131, mag: 2.87 },
  { id: 'albireo', name: 'Albireo', constellation: 'Cisne', raHours: 19.512, decDeg: 27.96, mag: 3.08, warm: true },

  // Ursa Major (Ursa Maior)
  { id: 'alioth', name: 'Alioth', constellation: 'Ursa Maior', raHours: 12.9, decDeg: 55.96, mag: 1.77 },
  { id: 'dubhe', name: 'Dubhe', constellation: 'Ursa Maior', raHours: 11.062, decDeg: 61.751, mag: 1.79, warm: true },
  { id: 'alkaid', name: 'Alkaid', constellation: 'Ursa Maior', raHours: 13.792, decDeg: 49.313, mag: 1.86 },
  { id: 'mizar', name: 'Mizar', constellation: 'Ursa Maior', raHours: 13.399, decDeg: 54.925, mag: 2.23 },
  { id: 'merak', name: 'Merak', constellation: 'Ursa Maior', raHours: 11.031, decDeg: 56.382, mag: 2.37 },
  { id: 'phecda', name: 'Phecda', constellation: 'Ursa Maior', raHours: 11.897, decDeg: 53.695, mag: 2.44 },
  { id: 'megrez', name: 'Megrez', constellation: 'Ursa Maior', raHours: 12.257, decDeg: 57.033, mag: 3.31 },

  // Cassiopeia
  { id: 'schedar', name: 'Schedar', constellation: 'Cassiopeia', raHours: 0.675, decDeg: 56.537, mag: 2.23, warm: true },
  { id: 'caph', name: 'Caph', constellation: 'Cassiopeia', raHours: 0.153, decDeg: 59.15, mag: 2.27 },
  { id: 'gamma_cas', name: 'Gamma Cas', constellation: 'Cassiopeia', raHours: 0.945, decDeg: 60.717, mag: 2.47 },
  { id: 'ruchbah', name: 'Ruchbah', constellation: 'Cassiopeia', raHours: 1.43, decDeg: 60.235, mag: 2.68 },
  { id: 'segin', name: 'Segin', constellation: 'Cassiopeia', raHours: 1.906, decDeg: 63.67, mag: 3.37 },

  // Iconic Solo Navigation Stars across the Sphere
  { id: 'achernar', name: 'Achernar', constellation: 'Erídano', raHours: 1.629, decDeg: -57.237, mag: 0.46 },
  { id: 'capella', name: 'Capella', constellation: 'Cocheiro', raHours: 5.278, decDeg: 45.998, mag: 0.08, warm: true },
  { id: 'fomalhaut', name: 'Fomalhaut', constellation: 'Peixe Austral', raHours: 22.961, decDeg: -29.622, mag: 1.16 },
  { id: 'polaris', name: 'Polaris', constellation: 'Ursa Menor', raHours: 2.53, decDeg: 89.264, mag: 1.98 },
  { id: 'peacock', name: 'Peacock', constellation: 'Pavão', raHours: 20.427, decDeg: -56.735, mag: 1.94 },
  { id: 'alnair', name: 'Alnair', constellation: 'Grou', raHours: 22.137, decDeg: -46.961, mag: 1.74 },
  { id: 'diphda', name: 'Diphda', constellation: 'Baleia', raHours: 0.726, decDeg: -17.987, mag: 2.02, warm: true },
  { id: 'enif', name: 'Enif', constellation: 'Pégaso', raHours: 21.736, decDeg: 9.875, mag: 2.39, warm: true },
  { id: 'markab', name: 'Markab', constellation: 'Pégaso', raHours: 23.079, decDeg: 15.205, mag: 2.49 },
  { id: 'alpheratz', name: 'Alpheratz', constellation: 'Andrômeda', raHours: 0.14, decDeg: 29.091, mag: 2.06 },
  { id: 'hamal', name: 'Hamal', constellation: 'Áries', raHours: 2.12, decDeg: 23.462, mag: 2.0, warm: true },
  { id: 'mirfak', name: 'Mirfak', constellation: 'Perseu', raHours: 3.405, decDeg: 49.861, mag: 1.8 },
] as const;

/**
 * Authentic astronomical constellation stick-figure segments rendered as precision particle lines.
 */
export const CONSTELLATION_LINES: ReadonlyArray<readonly [string, string]> = [
  // Cruzeiro do Sul (Southern Cross)
  ['acrux', 'gacrux'],
  ['mimosa', 'imai'],
  // Centauro pointers -> Crux
  ['rigil', 'hadar'],
  ['hadar', 'eps_cen'],
  ['eps_cen', 'zeta_cen'],
  ['zeta_cen', 'eta_cen'],
  ['eta_cen', 'menkent'],
  ['zeta_cen', 'muhlifain'],
  // Órion
  ['betelgeuse', 'bellatrix'],
  ['betelgeuse', 'alnitak'],
  ['bellatrix', 'mintaka'],
  ['mintaka', 'alnilam'],
  ['alnilam', 'alnitak'],
  ['alnitak', 'saiph'],
  ['mintaka', 'rigel'],
  ['rigel', 'saiph'],
  ['betelgeuse', 'meissa'],
  ['bellatrix', 'meissa'],
  // Cão Maior
  ['sirius', 'mirzam'],
  ['sirius', 'wezen'],
  ['wezen', 'adhara'],
  ['wezen', 'aludra'],
  // Escorpião
  ['graffias', 'dschubba'],
  ['dschubba', 'antares'],
  ['antares', 'larawag'],
  ['larawag', 'wei'],
  ['wei', 'eta_sco'],
  ['eta_sco', 'sargas'],
  ['sargas', 'shaula'],
  ['shaula', 'lesath'],
  // Sagitário (Teapot)
  ['alnasl', 'kaus_med'],
  ['kaus_med', 'kaus_bor'],
  ['kaus_bor', 'phi_sgr'],
  ['phi_sgr', 'nunki'],
  ['nunki', 'ascella'],
  ['ascella', 'kaus_aus'],
  ['kaus_aus', 'alnasl'],
  ['kaus_med', 'kaus_aus'],
  // Touro
  ['alcyone', 'hyadum1'],
  ['hyadum1', 'aldebaran'],
  ['hyadum1', 'ain'],
  ['aldebaran', 'tianguan'],
  ['ain', 'elnath'],
  // Gêmeos
  ['castor', 'pollux'],
  ['castor', 'mebsuta'],
  ['mebsuta', 'tejat'],
  ['pollux', 'alhena'],
  // Leão
  ['regulus', 'algieba'],
  ['algieba', 'adhafera'],
  ['algieba', 'zosma'],
  ['zosma', 'denebola'],
  ['denebola', 'chertan'],
  ['chertan', 'regulus'],
  ['zosma', 'chertan'],
  // Cisne (Northern Cross)
  ['deneb', 'sadr'],
  ['sadr', 'albireo'],
  ['delta_cyg', 'sadr'],
  ['sadr', 'gienah_cyg'],
  // Triângulo de Verão
  ['vega', 'altair'],
  ['altair', 'deneb'],
  ['deneb', 'vega'],
  // Ursa Maior
  ['dubhe', 'merak'],
  ['merak', 'phecda'],
  ['phecda', 'megrez'],
  ['megrez', 'dubhe'],
  ['megrez', 'alioth'],
  ['alioth', 'mizar'],
  ['mizar', 'alkaid'],
  // Cassiopeia
  ['caph', 'schedar'],
  ['schedar', 'gamma_cas'],
  ['gamma_cas', 'ruchbah'],
  ['ruchbah', 'segin'],
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Exact Julian Date from a JS Date (UTC).
 */
export function computeJulianDate(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

/**
 * Computes Local Sidereal Time (LST) in radians [0..2π) for a given UTC Date and geographic longitude.
 */
export function computeLocalSiderealTimeRad(date: Date, lonDeg: number): number {
  const jd = computeJulianDate(date);
  const d = jd - 2451545.0; // days since J2000.0
  // GMST in degrees (USNO high-precision linear approximation, <0.01° error over centuries)
  let gmstDeg = 280.46061837 + 360.98564736629 * d;
  gmstDeg = ((gmstDeg % 360) + 360) % 360;
  const lstDeg = ((gmstDeg + lonDeg) % 360 + 360) % 360;
  return lstDeg * DEG2RAD;
}

/**
 * Converts J2000 Equatorial (RA in hours, Dec in degrees) into local horizontal
 * 3D unit sphere coordinates for an observer at (latDeg, lstRad):
 *   +Y = Zenith, -Y = Nadir, -Z = North, +Z = South, +X = East, -X = West
 */
export function equatorialToLocalUnitVector(
  raHours: number,
  decDeg: number,
  latDeg: number,
  lstRad: number,
): { x: number; y: number; z: number; altDeg: number; azDeg: number } {
  const raRad = raHours * 15 * DEG2RAD;
  const decRad = decDeg * DEG2RAD;
  const latRad = latDeg * DEG2RAD;
  const haRad = lstRad - raRad; // Local Hour Angle

  const sinDec = Math.sin(decRad);
  const cosDec = Math.cos(decRad);
  const sinLat = Math.sin(latRad);
  const cosLat = Math.cos(latRad);
  const cosHa = Math.cos(haRad);
  const sinHa = Math.sin(haRad);

  const sinAlt = Math.max(-1, Math.min(1, sinDec * sinLat + cosDec * cosLat * cosHa));
  const altRad = Math.asin(sinAlt);
  const cosAlt = Math.cos(altRad);

  // Local ENU horizontal unit components:
  // East (+X), Up/Zenith (+Y), North (-Z)
  const east = -cosDec * sinHa;
  const north = sinDec * cosLat - cosDec * sinLat * cosHa;
  const up = sinAlt;

  let azRad = Math.atan2(east, north);
  if (azRad < 0) azRad += Math.PI * 2;

  // Normalize defensively for numerical precision
  const len = Math.hypot(east, up, -north) || 1;
  return {
    x: east / len,
    y: up / len,
    z: -north / len,
    altDeg: altRad * RAD2DEG,
    azDeg: azRad * RAD2DEG,
  };
}

/**
 * Converts Galactic coordinates (lDeg, bDeg) into J2000 Equatorial (raHours, decDeg)
 * so the Milky Way band tilts accurately for the observer's real location & time.
 */
export function galacticToEquatorial(lDeg: number, bDeg: number): {
  raHours: number;
  decDeg: number;
} {
  // J2000 North Galactic Pole: RA = 192.85948°, Dec = +27.12825°, l_NCP = 122.93192°
  const raNGP = 192.85948 * DEG2RAD;
  const decNGP = 27.12825 * DEG2RAD;
  const lNCP = 122.93192 * DEG2RAD;

  const l = lDeg * DEG2RAD;
  const b = bDeg * DEG2RAD;

  const sinB = Math.sin(b);
  const cosB = Math.cos(b);
  const sinDecNGP = Math.sin(decNGP);
  const cosDecNGP = Math.cos(decNGP);

  const sinDec = sinB * sinDecNGP + cosB * cosDecNGP * Math.cos(lNCP - l);
  const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));

  const y = cosB * Math.sin(lNCP - l);
  const x = sinB * cosDecNGP - cosB * sinDecNGP * Math.cos(lNCP - l);
  let raRad = raNGP + Math.atan2(y, x);
  raRad = ((raRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

  return {
    raHours: (raRad * RAD2DEG) / 15,
    decDeg: decRad * RAD2DEG,
  };
}

/**
 * Projects the entire Bright Star Catalog into the visitor's live 3D local sky sphere.
 */
export function projectSkyCatalog(
  latDeg: number,
  lonDeg: number,
  date: Date = new Date(),
): {
  lstRad: number;
  stars: ProjectedStar[];
  visibleCount: number;
  featuredConstellations: string[];
} {
  const lstRad = computeLocalSiderealTimeRad(date, lonDeg);
  const constellationHeights = new Map<string, number>();

  const stars: ProjectedStar[] = BRIGHT_STARS.map((star) => {
    const pos = equatorialToLocalUnitVector(star.raHours, star.decDeg, latDeg, lstRad);
    const aboveHorizon = pos.altDeg > 4;
    if (aboveHorizon) {
      const prev = constellationHeights.get(star.constellation) ?? -90;
      if (pos.altDeg > prev) {
        constellationHeights.set(star.constellation, pos.altDeg);
      }
    }
    return {
      ...star,
      ...pos,
      aboveHorizon,
    };
  });

  const visibleCount = stars.filter((s) => s.aboveHorizon).length;
  const featuredConstellations = Array.from(constellationHeights.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([name]) => name);

  return {
    lstRad,
    stars,
    visibleCount,
    featuredConstellations,
  };
}

/**
 * Formats decimal latitude & longitude into crisp astronomical DMS shorthand (e.g. 22°54'S · 43°10'W).
 */
export function formatSkyCoordinates(latDeg: number, lonDeg: number): string {
  const fmt = (val: number, pos: string, neg: string) => {
    const hemi = val >= 0 ? pos : neg;
    const abs = Math.abs(val);
    const deg = Math.floor(abs);
    const min = Math.floor((abs - deg) * 60);
    return `${deg}°${String(min).padStart(2, '0')}'${hemi}`;
  };
  return `${fmt(latDeg, 'N', 'S')} · ${fmt(lonDeg, 'E', 'W')}`;
}

export interface ConstellationMetadata {
  id: string;
  name: string;
  latinName: string;
  alphaStar: string;
  distanceLy: string;
  fact: string;
  starIds: readonly string[];
  segments: ReadonlyArray<readonly [string, string]>;
}

export const CONSTELLATION_CATALOG: readonly ConstellationMetadata[] = [
  {
    id: 'crux',
    name: 'Cruzeiro do Sul',
    latinName: 'Crux',
    alphaStar: 'Acrux · mag 0.77',
    distanceLy: '321 anos-luz',
    fact: 'A menor das 88 constelações e bússola histórica do Hemisfério Sul, apontando diretamente ao Polo Sul Celeste.',
    starIds: ['acrux', 'mimosa', 'gacrux', 'imai', 'ginan'],
    segments: [
      ['acrux', 'gacrux'],
      ['mimosa', 'imai'],
    ],
  },
  {
    id: 'centaurus',
    name: 'Centauro',
    latinName: 'Centaurus',
    alphaStar: 'Alfa Centauri · mag -0.01',
    distanceLy: '4,37 anos-luz',
    fact: 'Abriga o sistema estelar mais próximo do Sol e as duas "Guardas" que apontam para o Cruzeiro do Sul.',
    starIds: ['rigil', 'hadar', 'menkent', 'muhlifain', 'eps_cen', 'eta_cen', 'zeta_cen'],
    segments: [
      ['rigil', 'hadar'],
      ['hadar', 'eps_cen'],
      ['eps_cen', 'zeta_cen'],
      ['zeta_cen', 'eta_cen'],
      ['eta_cen', 'menkent'],
      ['zeta_cen', 'muhlifain'],
    ],
  },
  {
    id: 'orion',
    name: 'Órion',
    latinName: 'Orion',
    alphaStar: 'Rigel · mag 0.13',
    distanceLy: '860 anos-luz',
    fact: 'Visível em todo o planeta, reúne as Três Marias no cinturão e a supergigante vermelha Betelgeuse no ombro.',
    starIds: ['rigel', 'betelgeuse', 'bellatrix', 'alnilam', 'alnitak', 'mintaka', 'saiph', 'meissa'],
    segments: [
      ['betelgeuse', 'bellatrix'],
      ['betelgeuse', 'alnitak'],
      ['bellatrix', 'mintaka'],
      ['mintaka', 'alnilam'],
      ['alnilam', 'alnitak'],
      ['alnitak', 'saiph'],
      ['mintaka', 'rigel'],
      ['rigel', 'saiph'],
      ['betelgeuse', 'meissa'],
      ['bellatrix', 'meissa'],
    ],
  },
  {
    id: 'canis_major',
    name: 'Cão Maior',
    latinName: 'Canis Major',
    alphaStar: 'Sirius · mag -1.46',
    distanceLy: '8,6 anos-luz',
    fact: 'Lar de Sirius, a estrela mais brilhante de todo o céu noturno terrestre, guiando calendários desde o Egito Antigo.',
    starIds: ['sirius', 'adhara', 'wezen', 'mirzam', 'aludra'],
    segments: [
      ['sirius', 'mirzam'],
      ['sirius', 'wezen'],
      ['wezen', 'adhara'],
      ['wezen', 'aludra'],
    ],
  },
  {
    id: 'scorpius',
    name: 'Escorpião',
    latinName: 'Scorpius',
    alphaStar: 'Antares · mag 0.96',
    distanceLy: '550 anos-luz',
    fact: 'Corta o coração luminoso da Via Láctea com Antares, uma supergigante laranja 700 vezes maior que o Sol.',
    starIds: ['antares', 'shaula', 'sargas', 'dschubba', 'larawag', 'graffias', 'lesath', 'wei', 'eta_sco'],
    segments: [
      ['graffias', 'dschubba'],
      ['dschubba', 'antares'],
      ['antares', 'larawag'],
      ['larawag', 'wei'],
      ['wei', 'eta_sco'],
      ['eta_sco', 'sargas'],
      ['sargas', 'shaula'],
      ['shaula', 'lesath'],
    ],
  },
  {
    id: 'sagittarius',
    name: 'Sagitário',
    latinName: 'Sagittarius',
    alphaStar: 'Kaus Australis · mag 1.85',
    distanceLy: '143 anos-luz',
    fact: 'Marca a direção exata do centro da Via Láctea e do buraco negro supermassivo Sagittarius A*.',
    starIds: ['kaus_aus', 'nunki', 'ascella', 'kaus_med', 'kaus_bor', 'alnasl', 'phi_sgr'],
    segments: [
      ['alnasl', 'kaus_med'],
      ['kaus_med', 'kaus_bor'],
      ['kaus_bor', 'phi_sgr'],
      ['phi_sgr', 'nunki'],
      ['nunki', 'ascella'],
      ['ascella', 'kaus_aus'],
      ['kaus_aus', 'alnasl'],
      ['kaus_med', 'kaus_aus'],
    ],
  },
  {
    id: 'taurus',
    name: 'Touro',
    latinName: 'Taurus',
    alphaStar: 'Aldebaran · mag 0.86',
    distanceLy: '65 anos-luz',
    fact: 'Reúne a gigante alaranjada Aldebaran e os aglomerados abertos das Híades e das Plêiades ao longo da eclíptica.',
    starIds: ['aldebaran', 'elnath', 'alcyone', 'tianguan', 'ain', 'hyadum1'],
    segments: [
      ['alcyone', 'hyadum1'],
      ['hyadum1', 'aldebaran'],
      ['hyadum1', 'ain'],
      ['aldebaran', 'tianguan'],
      ['ain', 'elnath'],
    ],
  },
  {
    id: 'gemini',
    name: 'Gêmeos',
    latinName: 'Gemini',
    alphaStar: 'Pollux · mag 1.14',
    distanceLy: '34 anos-luz',
    fact: 'Constelação zodiacal marcada pelos gêmeos celestes Castor e Pollux — esta última orbitada por um exoplaneta confirmado.',
    starIds: ['pollux', 'castor', 'alhena', 'tejat', 'mebsuta'],
    segments: [
      ['castor', 'pollux'],
      ['castor', 'mebsuta'],
      ['mebsuta', 'tejat'],
      ['pollux', 'alhena'],
    ],
  },
  {
    id: 'leo',
    name: 'Leão',
    latinName: 'Leo',
    alphaStar: 'Regulus · mag 1.35',
    distanceLy: '79 anos-luz',
    fact: 'Reconhecida pela foice estelar ao redor de Regulus, uma estrela azul-branca que gira tão rápido que se achata nos polos.',
    starIds: ['regulus', 'denebola', 'algieba', 'zosma', 'chertan', 'adhafera'],
    segments: [
      ['regulus', 'algieba'],
      ['algieba', 'adhafera'],
      ['algieba', 'zosma'],
      ['zosma', 'denebola'],
      ['denebola', 'chertan'],
      ['chertan', 'regulus'],
      ['zosma', 'chertan'],
    ],
  },
  {
    id: 'cygnus',
    name: 'Cisne',
    latinName: 'Cygnus',
    alphaStar: 'Deneb · mag 1.25',
    distanceLy: '2.600 anos-luz',
    fact: 'Conhecida como a Cruz do Norte, cruza a Via Láctea com Deneb, uma das estrelas mais luminosas visíveis a olho nu.',
    starIds: ['deneb', 'sadr', 'gienah_cyg', 'delta_cyg', 'albireo'],
    segments: [
      ['deneb', 'sadr'],
      ['sadr', 'albireo'],
      ['delta_cyg', 'sadr'],
      ['sadr', 'gienah_cyg'],
    ],
  },
  {
    id: 'summer_triangle',
    name: 'Triângulo de Verão',
    latinName: 'Lira · Águia · Cisne',
    alphaStar: 'Vega · mag 0.03',
    distanceLy: '25 anos-luz',
    fact: 'Grande asterismo formado por Vega, Altair e Deneb, servindo de referência de navegação no céu de junho a novembro.',
    starIds: ['vega', 'altair', 'deneb'],
    segments: [
      ['vega', 'altair'],
      ['altair', 'deneb'],
      ['deneb', 'vega'],
    ],
  },
  {
    id: 'ursa_major',
    name: 'Ursa Maior',
    latinName: 'Ursa Major',
    alphaStar: 'Alioth · mag 1.77',
    distanceLy: '83 anos-luz',
    fact: 'Terceira maior constelação do firmamento, abriga o famoso asterismo da Grande Carruagem que aponta para Polaris.',
    starIds: ['alioth', 'dubhe', 'alkaid', 'mizar', 'merak', 'phecda', 'megrez'],
    segments: [
      ['dubhe', 'merak'],
      ['merak', 'phecda'],
      ['phecda', 'megrez'],
      ['megrez', 'dubhe'],
      ['megrez', 'alioth'],
      ['alioth', 'mizar'],
      ['mizar', 'alkaid'],
    ],
  },
  {
    id: 'cassiopeia',
    name: 'Cassiopeia',
    latinName: 'Cassiopeia',
    alphaStar: 'Schedar · mag 2.23',
    distanceLy: '228 anos-luz',
    fact: 'Inconfundível pelo traçado em W ou M no céu boreal, imersa numa região densa de berçários estelares da Via Láctea.',
    starIds: ['schedar', 'caph', 'gamma_cas', 'ruchbah', 'segin'],
    segments: [
      ['caph', 'schedar'],
      ['schedar', 'gamma_cas'],
      ['gamma_cas', 'ruchbah'],
      ['ruchbah', 'segin'],
    ],
  },
] as const;

/**
 * Applies the exact same 3D rotation & vertical translation as `KINETIC_PARTICLE_VERTEX_SHADER`
 * (matching GLSL column-major `mat2(c, -s, s, c)` identically) so 2D constellation hit-testing
 * and SVG leader lines anchor with sub-pixel precision onto the rendered stars.
 */
export function transformSkyPointToWorld(
  x: number,
  y: number,
  z: number,
  rotX: number,
  rotY: number,
  rotZ: number,
  sphereScale: number,
  verticalOffset: number,
  floatY: number,
): { x: number; y: number; z: number } {
  let rx = x * sphereScale;
  let ry = y * sphereScale;
  let rz = z * sphereScale;

  // yz = rot2(rotX) * yz
  {
    const c = Math.cos(rotX);
    const s = Math.sin(rotX);
    const ny = c * ry + s * rz;
    const nz = -s * ry + c * rz;
    ry = ny;
    rz = nz;
  }

  // xz = rot2(rotY) * xz
  {
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    const nx = c * rx + s * rz;
    const nz = -s * rx + c * rz;
    rx = nx;
    rz = nz;
  }

  // xy = rot2(rotZ) * xy
  {
    const c = Math.cos(rotZ);
    const s = Math.sin(rotZ);
    const nx = c * rx + s * ry;
    const ny = -s * rx + c * ry;
    rx = nx;
    ry = ny;
  }

  ry += verticalOffset + floatY;
  return { x: rx, y: ry, z: rz };
}

export interface ScreenProjectedConstellation {
  meta: ConstellationMetadata;
  /** Screen position of the primary anchor star / centroid for the SVG leader line */
  anchorX: number;
  anchorY: number;
  /** View-space Z (more positive = closer to camera on front hemisphere) */
  anchorWorldZ: number;
  /** Local sky altitude in degrees for the constellation's primary star */
  altDeg: number;
  aboveHorizon: boolean;
  /** Local unrotated sphere position of the anchor star (for shader highlight pulse) */
  localAnchor: [number, number, number];
  /** Screen-space stick-figure segments [[ax, ay, bx, by], ...] */
  screenSegments: ReadonlyArray<readonly [number, number, number, number]>;
  /** Screen-space star nodes [[sx, sy], ...] */
  screenStars: ReadonlyArray<readonly [number, number]>;
}

export interface HoveredConstellationHit {
  meta: ConstellationMetadata;
  anchorX: number;
  anchorY: number;
  altDeg: number;
  aboveHorizon: boolean;
  localAnchor: [number, number, number];
  distancePx: number;
}

export function pointToSegmentDistSq(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-6) {
    const ex = px - ax;
    const ey = py - ay;
    return ex * ex + ey * ey;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  const ex = px - projX;
  const ey = py - projY;
  return ex * ex + ey * ey;
}

/**
 * Pure screen-space hit-tester that detects which constellation the pointer is resting over.
 * Checks distance to every star node AND stick-figure line segment, strongly prioritizing
 * constellations on the front hemisphere facing the viewer.
 */
export function findHoveredConstellation(
  pointerX: number,
  pointerY: number,
  constellations: readonly ScreenProjectedConstellation[],
  maxDistPx = 46,
): HoveredConstellationHit | null {
  const maxDistSq = maxDistPx * maxDistPx;
  let bestHit: HoveredConstellationHit | null = null;
  let bestScore = Infinity;

  for (const c of constellations) {
    // Only pick constellations reasonably on the viewer-facing side of the 3D sphere
    if (c.anchorWorldZ < -0.45) continue;

    let minDistSq = Infinity;

    for (const [sx, sy] of c.screenStars) {
      const dx = pointerX - sx;
      const dy = pointerY - sy;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDistSq) minDistSq = dSq;
    }

    for (const [ax, ay, bx, by] of c.screenSegments) {
      const dSq = pointToSegmentDistSq(pointerX, pointerY, ax, ay, bx, by);
      if (dSq < minDistSq) minDistSq = dSq;
    }

    if (minDistSq <= maxDistSq) {
      const dist = Math.sqrt(minDistSq);
      // Slightly prefer constellations closer to the front hemisphere when two overlap
      const depthPenalty = Math.max(0, 1.4 - c.anchorWorldZ) * 8;
      const score = dist + depthPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestHit = {
          meta: c.meta,
          anchorX: c.anchorX,
          anchorY: c.anchorY,
          altDeg: c.altDeg,
          aboveHorizon: c.aboveHorizon,
          localAnchor: c.localAnchor,
          distancePx: dist,
        };
      }
    }
  }

  return bestHit;
}

export interface CalloutGeometry {
  side: 'left' | 'right';
  elbowX: number;
  elbowY: number;
  endX: number;
  endY: number;
  cardLeft: number;
  cardTop: number;
  cardWidth: number;
}

/**
 * Computes clean non-overlapping elbow leader-line & card geometry from a constellation's
 * projected screen anchor, always routing outward and clamping inside safe viewport bounds.
 */
export function computeCalloutLayout(
  anchorX: number,
  anchorY: number,
  viewportWidth: number,
  viewportHeight: number,
): CalloutGeometry {
  const cardWidth = viewportWidth < 640 ? Math.min(256, viewportWidth - 32) : 288;
  const cardHeightApprox = 198;
  const topSafe = 82;
  const bottomSafe = viewportHeight - 108;

  // Route outward toward whichever side has more clear space away from the sphere center
  const preferRight = anchorX >= viewportWidth * 0.46;
  let side: 'left' | 'right' = preferRight ? 'right' : 'left';

  if (side === 'right' && anchorX + 68 + cardWidth > viewportWidth - 24) {
    side = 'left';
  } else if (side === 'left' && anchorX - 68 - cardWidth < 24) {
    side = 'right';
  }

  const dir = side === 'right' ? 1 : -1;
  const verticalDir = anchorY > viewportHeight * 0.52 ? -1 : 1;

  const elbowX = Math.max(20, Math.min(viewportWidth - 20, anchorX + dir * 34));
  const rawElbowY = Math.max(topSafe + 24, Math.min(bottomSafe - 24, anchorY + verticalDir * 32));

  const endX = Math.max(
    side === 'left' ? cardWidth + 16 : 24,
    Math.min(
      side === 'right' ? viewportWidth - cardWidth - 16 : viewportWidth - 24,
      elbowX + dir * 44,
    ),
  );

  const rawCardLeft = side === 'right' ? endX : endX - cardWidth;
  const cardLeft = Math.max(16, Math.min(viewportWidth - cardWidth - 16, rawCardLeft));
  const cardTop = Math.max(
    topSafe,
    Math.min(bottomSafe - cardHeightApprox, rawElbowY - 36),
  );

  // Guarantee the elbow horizontal segment always connects cleanly onto the card's vertical edge
  const endY = Math.max(cardTop + 24, Math.min(cardTop + cardHeightApprox - 24, rawElbowY));
  const elbowY = endY;

  return {
    side,
    elbowX,
    elbowY,
    endX,
    endY,
    cardLeft,
    cardTop,
    cardWidth,
  };
}

