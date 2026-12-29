/* THE WORLD BEFORE: VESPER CITY — static configuration: city grid, vehicles, weapons, palettes, radio. */
window.GTA = window.GTA || {};
(function () {
  const GTA = window.GTA;

  const CFG = {
    N: 7,             // blocks per axis
    ROAD: 16,         // road width
    BLOCK: 56,        // block width
    CELL: 72,         // road + block
    W: 520,           // city extent (7*72 + 16)
    SIDEWALK: 3,
    LANE: 3.6,        // lane offset from road centreline
    PARK_OFFSET: 6.1, // kerbside parking offset
    DAY_LENGTH: 600,  // seconds for a full day/night cycle
    START_TIME: 0.7, // late afternoon, dusk falls during a session
    SAVE_KEY: 'twb_vesper_city_save_v1',
    START_X: 116,
    START_Z: 148,
    START_HEADING: 0,
  };
  GTA.CFG = CFG;

  GTA.DISTRICTS = {
    'DOWNTOWN': { color: '#f3c14b' },
    'OLD QUARTER': { color: '#e0a36b' },
    'NEON STRIP': { color: '#ff6fb5' },
    'DOCKS': { color: '#7fb7c9' },
    'CROWN HEIGHTS': { color: '#c7d6a3' },
  };

  // Special blocks keyed by "i,j" (west->east, north->south).
  GTA.SPECIAL_BLOCKS = {
    '1,1': 'safehouse',
    '2,3': 'bar',
    '5,1': 'gun',
    '5,4': 'hospital',
    '3,2': 'police',
    '1,5': 'garage',
    '2,2': 'plaza',
    '4,3': 'tower',
    '0,3': 'park',
    '6,2': 'park',
    '3,6': 'park',
    '5,3': 'parking',
    '2,1': 'parking',
  };

  GTA.WEAPONS = [
    { id: 'fists', name: 'Fists', slot: 1, melee: true, dmg: 22, rate: 0.34 },
    { id: 'pistol', name: '9mm Pistol', slot: 2, dmg: 34, rate: 0.24, mag: 12, reserveMax: 120, spread: 0.022, aimSpread: 0.006, range: 95, reload: 1.1, auto: false, sfx: 'pistol' },
    { id: 'smg', name: 'SMG', slot: 3, dmg: 16, rate: 0.075, mag: 30, reserveMax: 300, spread: 0.045, aimSpread: 0.02, range: 80, reload: 1.5, auto: true, sfx: 'smg' },
    { id: 'shotgun', name: 'Shotgun', slot: 4, dmg: 11, pellets: 8, rate: 0.85, mag: 6, reserveMax: 48, spread: 0.09, aimSpread: 0.07, range: 34, reload: 1.9, auto: false, sfx: 'shotgun' },
  ];

  GTA.SHOP_STOCK = [
    { id: 'pistol_ammo', label: 'Pistol ammo ×24', price: 60, weapon: 'pistol', ammo: 24 },
    { id: 'smg', label: 'SMG + 60 rounds', price: 250, weapon: 'smg', ammo: 60 },
    { id: 'smg_ammo', label: 'SMG ammo ×90', price: 110, weapon: 'smg', ammo: 90 },
    { id: 'shotgun', label: 'Shotgun + 12 shells', price: 500, weapon: 'shotgun', ammo: 12 },
    { id: 'shotgun_ammo', label: 'Shotgun shells ×12', price: 90, weapon: 'shotgun', ammo: 12 },
    { id: 'armor', label: 'Body armour', price: 200, armor: 100 },
    { id: 'health', label: 'Medkit', price: 50, health: 100 },
  ];

  GTA.VEHICLES = {
    sedan: { name: 'Kessler 4D', w: 1.9, l: 4.5, h: 1.32, maxSpeed: 27, accel: 10.5, brake: 24, grip: 6.5, turn: 1.85, hp: 110, mass: 1.0, colors: [0x8a9aa6, 0xb8b2a4, 0x7a3b3b, 0x2f4a5e, 0xd0d3d6, 0x39424a, 0x8f7a4f, 0x56705e] },
    taxi: { name: 'Vesper Cab', w: 1.9, l: 4.5, h: 1.34, maxSpeed: 26, accel: 10, brake: 24, grip: 6.5, turn: 1.85, hp: 110, mass: 1.0, colors: [0xf2c230] },
    sport: { name: 'Vesper GT', w: 1.96, l: 4.5, h: 1.1, maxSpeed: 37, accel: 15.5, brake: 28, grip: 8, turn: 2.25, hp: 95, mass: 0.9, colors: [0xd23a2e, 0x1f6fe0, 0xf2c230, 0xe8ecef, 0x20242c] },
    van: { name: 'Haulmaster Van', w: 2.1, l: 5.3, h: 2.15, maxSpeed: 22, accel: 8, brake: 17, grip: 6, turn: 1.5, hp: 150, mass: 1.4, colors: [0xd8d6cf, 0x6f7f8c, 0x8a5a3c, 0x3f5a4a] },
    police: { name: 'VCPD Cruiser', w: 1.96, l: 4.7, h: 1.45, maxSpeed: 33, accel: 13.5, brake: 26, grip: 7.5, turn: 2.1, hp: 165, mass: 1.2, colors: [0x181c24] },
  };

  GTA.RADIO = [
    { name: 'RADIO OFF', file: null },
    { name: 'K-OLD 98.1 — Ancient Frequencies', file: 'assets/audio/ambient_ancestral_republics.ogg' },
    { name: 'VESPER FM 104.6 — City After Dark', file: 'assets/audio/ambient_imperial_cities.ogg' },
    { name: 'THE DOCK 88.3 — Harbor Blues', file: 'assets/audio/ambient_maritime_republics.ogg' },
    { name: 'SACRED WAVE 92.9', file: 'assets/audio/ambient_sacred_territories.ogg' },
    { name: 'EXCHANGE 101.5 — Late Trades', file: 'assets/audio/ambient_great_exchange.ogg' },
    { name: 'SEALED 66.6 — After Hours', file: 'assets/audio/ambient_sealed_territories.ogg' },
    { name: 'TERRACE 95.0 — High Ground', file: 'assets/audio/ambient_terraced_kingdoms.ogg' },
  ];

  // Character palettes: jacket, shirt, pants, shoes, skin, hair, accent (cap / extra).
  GTA.PALETTES = {
    player: { jacket: 0x39414f, shirt: 0xd9d2c3, pants: 0x3f5470, shoes: 0x1b1d22, skin: 0xc98f6a, hair: 0x221d18, cap: null },
    cop: { jacket: 0x1f2c4a, shirt: 0x9fb4d6, pants: 0x182136, shoes: 0x0e0e12, skin: 0xc98f6a, hair: 0x2a2018, cap: 0x16213a },
    cop2: { jacket: 0x1f2c4a, shirt: 0x9fb4d6, pants: 0x182136, shoes: 0x0e0e12, skin: 0x8d5a3b, hair: 0x120f0c, cap: 0x16213a },
    thug: { jacket: 0x26262c, shirt: 0xb03a3a, pants: 0x24262e, shoes: 0x101012, skin: 0xb97a52, hair: 0x15120f, cap: null },
    thug2: { jacket: 0x30261e, shirt: 0x3a3a3a, pants: 0x2a2c30, shoes: 0x141414, skin: 0x5f3b26, hair: 0x0f0d0b, cap: 0x3a2a1c },
    mara: { jacket: 0x7a1f2b, shirt: 0x1b1b1f, pants: 0x1f2026, shoes: 0x121214, skin: 0xd9a679, hair: 0x2a1a14, cap: null },
    peds: [
      { jacket: 0xc0392b, shirt: 0xf0e6d2, pants: 0x2b3a55, shoes: 0x1a1a1a, skin: 0xf0c8a0, hair: 0x3a2a1c, cap: null },
      { jacket: 0x2980b9, shirt: 0xd8dde2, pants: 0x3c3c40, shoes: 0x202020, skin: 0xd9a679, hair: 0x1a1512, cap: null },
      { jacket: 0x27ae60, shirt: 0x222222, pants: 0x4a4034, shoes: 0x181818, skin: 0x8d5a3b, hair: 0x120f0c, cap: 0x2a6b3c },
      { jacket: 0xd4a017, shirt: 0x3b3b3b, pants: 0x2c3038, shoes: 0x141414, skin: 0x5f3b26, hair: 0x0f0d0b, cap: null },
      { jacket: 0xecf0f1, shirt: 0xb03a3a, pants: 0x33415c, shoes: 0x1d1d1d, skin: 0xf0c8a0, hair: 0x6b4a2a, cap: null },
      { jacket: 0xd35400, shirt: 0xf0e6d2, pants: 0x3a3f44, shoes: 0x1c1c1c, skin: 0xb97a52, hair: 0x1a1512, cap: 0x3a2a1c },
      { jacket: 0x16a085, shirt: 0x242424, pants: 0x2a2f3a, shoes: 0x121212, skin: 0xd9a679, hair: 0xb8862f, cap: null },
      { jacket: 0x7f8c8d, shirt: 0x34495e, pants: 0x3d3a34, shoes: 0x191919, skin: 0x8d5a3b, hair: 0x999999, cap: null },
    ],
  };

  GTA.WINDOW = {
    lit: [0xffd58a, 0xffe3a8, 0xffc76a, 0xcfe8ff, 0xfff0c4],
    dark: [0x1d2b3a, 0x243648, 0x18242f, 0x2a3d4f],
  };
  GTA.NEON = [0xff4fa0, 0x4dfbe8, 0xffd24a, 0x7cff6b, 0xff7a3c, 0x5aa9ff];

  // Shops, respawns and key points are coordinates in the 520x520 city; filled in by gta-city.js.
  GTA.Places = {};
})();
