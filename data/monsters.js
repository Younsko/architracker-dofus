// Ocre 3.5 quest data: boss stages, archimonsters, then Kralamoure.
// Verified against Dofus pour les Noobs, updated 2026-03-02.
import { ARCHIMONSTRES as ORIG_ARCHIS } from './archimonstres.js';

export const MONSTERS = [
  // Step 1: dungeon bosses
  { id: 20001, name: "Mob l'\u00c9ponge", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/513.png" },
  { id: 20002, name: "Bouftou Royal", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/74.png" },
  { id: 20003, name: "Tournesol Affam\u00e9", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/445.png" },
  { id: 20004, name: "Gel\u00e9e Royale Bleuet", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/20.png" },
  { id: 20005, name: "Gel\u00e9e Royale Menthe", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/38.png" },
  { id: 20006, name: "Shin Larve", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/248.png" },
  { id: 20007, name: "Rakoopeur", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/2319.png" },
  { id: 20008, name: "Scarabosse Dor\u00e9", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/443.png" },
  { id: 20009, name: "Bworkette", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/265.png" },
  { id: 20010, name: "Dragon Cochon", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/60.png" },
  { id: 20011, name: "Choudini", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/1585.png" },
  { id: 20012, name: "Reine Ny\u00e9e", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/1267.png" },
  { id: 20013, name: "Tofu Royal", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/204.png" },
  { id: 20014, name: "Blop Coco Royal", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/645.png" },
  { id: 20015, name: "Blop Griotte Royal", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/646.png" },
  { id: 20016, name: "Blop Indigo Royal", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/647.png" },
  { id: 20017, name: "Blop Reinette Royal", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/648.png" },
  { id: 20018, name: "Rat Noir", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/519.png" },
  { id: 20019, name: "Rat Blanc", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/520.png" },
  { id: 20020, name: "Minotoror", step: 1, type: "boss", img: "https://api.dofusdb.fr/img/monsters/67.png" },

  // Step 2: dungeon bosses
  { id: 20021, name: "Hell Mina", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/55.png" },
  { id: 20022, name: "Tanukou\u00ef San", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/2040.png" },
  { id: 20023, name: "Craqueleur L\u00e9gendaire", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/183.png" },
  { id: 20024, name: "Damadrya", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/2088.png" },
  { id: 20025, name: "Gel\u00e9e Royale Fraise", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/39.png" },
  { id: 20026, name: "Ma\u00eetre Corbac", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/177.png" },
  { id: 20027, name: "Blop Multicolore Royal", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/649.png" },
  { id: 20028, name: "Corailleur Magistral", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/563.png" },
  { id: 20029, name: "Gourlo le Terrible", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/575.png" },
  { id: 20030, name: "Meulou", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/128.png" },
  { id: 20031, name: "Wa Wabbit", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/101.png" },
  { id: 20032, name: "Moon", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/123.png" },
  { id: 20033, name: "Koulosse", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/358.png" },
  { id: 20034, name: "Skeunk", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/431.png" },
  { id: 20035, name: "Abraknyde ancestral", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/97.png" },
  { id: 20036, name: "Hanshi", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/2038.png" },
  { id: 20037, name: "Tynril Ahuri", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/596.png" },
  { id: 20038, name: "Tynril Constern\u00e9", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/596.png" },
  { id: 20039, name: "Tynril D\u00e9concert\u00e9", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/596.png" },
  { id: 20040, name: "Tynril Perfide", step: 2, type: "boss", img: "https://api.dofusdb.fr/img/monsters/596.png" },

  // Step 3: dungeon bosses
  { id: 20041, name: "Gel\u00e9e Royale Citron", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/232.png" },
  { id: 20042, name: "Founoroshi", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/2052.png" },
  { id: 20043, name: "Bworker", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/264.png" },
  { id: 20044, name: "Sphincter Cell", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/523.png" },
  { id: 20045, name: "Minotot", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/459.png" },
  { id: 20046, name: "Silf le Rasboul Majeur", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/595.png" },
  { id: 20047, name: "Crocabulia", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/479.png" },
  { id: 20048, name: "Haute Truche", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/1096.png" },
  { id: 20049, name: "Ch\u00eane mou", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/147.png" },
  { id: 20050, name: "Ougah", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/640.png" },
  { id: 20051, name: "Kimbo", step: 3, type: "boss", img: "https://api.dofusdb.fr/img/monsters/569.png" }
];

export const ARCHIMONSTRES = ORIG_ARCHIS.map(a => ({ ...a, type: 'archi' }));

export const KRALE = {
  id: 35001,
  name: "Kralamoure G\u00e9ant",
  step: 19,
  type: "boss",
  img: "https://api.dofusdb.fr/img/monsters/141.png"
};

export const ALL_DATA = [
  ...MONSTERS,
  ...ARCHIMONSTRES,
  KRALE
];

export const TOTAL_STEPS = 19;
export const TOTAL_REQUIRED_CAPTURES = ALL_DATA.length;

export const BOUATAKLONE_STEPS = Array.from({ length: 15 }, (_, index) => ({
  step: index + 4,
  legacyEtp: index + 20
}));

export const SERVERS = [
  "Draconiros (Mono)", "Dakal", "Mikhal", "Kourial", "Tal Kasha", "Imagiro", "Orukam", "Hell Mina", "Tylezia", "Brial", "Salar", "Rafal", "Ombre (Epique)", "Oshimo", "Herdegrize", "Terra Cogita"
];
