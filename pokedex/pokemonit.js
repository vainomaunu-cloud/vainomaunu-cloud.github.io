// =====================================================================
//  MINUN POKEMONIT
// =====================================================================
//
//  Uuden pokemonin lisääminen:
//   1. Laita pokemonin kuva kansioon "kuvat" (esim. kuvat/mindorogos.png).
//      Paras on kuva, jossa on pelkkä pokemon ilman tekstejä.
//   2. Kopioi alta koko Puzzlerigus-lohko { ... }, liitä se listan loppuun
//      ja vaihda tiedot. Muista pilkku lohkojen väliin!
//   3. Päivitä sivu selaimessa.
//
//  "numero" kertoo paikan listassa (1 = No.001, 2 = No.002 ...).
//  "kortti" on vapaaehtoinen: koko piirretty kortti, joka aukeaa
//  "Show card" -napista. Jos korttia ei ole, jätä rivi pois.
//
//  Tyypit kirjoitetaan englanniksi (Fire, Water, Grass ...).
//  Lista tyypeistä ja niiden väreistä on tämän tiedoston lopussa.
// =====================================================================

const POKEMONIT = [
  {
    numero: 1,
    nimi: "Puzzlerigus",
    kuva: "kuvat/puzzlerigus.png",
    kortti: "puzzlerigus.png",
    tyypit: ["Psychic", "Ghost"],
    kuvaus: [
      "Puzzlerigus is born from the soul of a person who loved puzzles more than anything. When they died, their soul could not find peace, because one puzzle was left unfinished.",
      "Its body is made of scattered puzzle pieces that never fit together. It thinks endlessly, trying to solve itself, but it can never see the whole picture from inside its own mind.",
      "Puzzlerigus can never solve its puzzle alone. It will try forever, piece after piece, and always fail.",
      "Only two beings can help it: a Trainer who sits beside it and patiently helps it piece by piece, or a Mindorogos who has already found peace and returns to help others.",
      "When someone finally helps it, Puzzlerigus cries with relief. Its endless thinking stops. Its puzzle is complete.",
      "And then, it evolves.",
    ],
    kyky: {
      nimi: "Puzzling Mind",
      selitys: "Randomizes every Pokémon's type and their attacks.",
    },
    erikoisliike: {
      nimi: "Puzzle Boom",
      selitys: "Does a lot of damage to the opponent and a little to itself.",
    },
  },
];

// ---------------------------------------------------------------------
//  TYYPIT
//  "vari" on tyyppimerkin väri. "ikoni" on oma piirretty ikoni
//  (vapaaehtoinen). Jos piirrät uuden tyyppi-ikonin, laita se
//  kansioon "kuvat" ja lisää sen nimi tänne.
// ---------------------------------------------------------------------
const TYYPIT = {
  Normal:   { vari: "#9a9a78" },
  Fire:     { vari: "#e8772e" },
  Water:    { vari: "#4f86e8" },
  Grass:    { vari: "#5fae3c" },
  Electric: { vari: "#e0b81c" },
  Ice:      { vari: "#5fc2bd" },
  Fighting: { vari: "#b8302a" },
  Poison:   { vari: "#9a3d98" },
  Ground:   { vari: "#c9a14a" },
  Flying:   { vari: "#8b78e0" },
  Psychic:  { vari: "#e2508a", ikoni: "kuvat/tyyppi-psychic.png" },
  Bug:      { vari: "#93a51c" },
  Rock:     { vari: "#a8953a" },
  Ghost:    { vari: "#6a55b0", ikoni: "kuvat/tyyppi-ghost.png" },
  Dragon:   { vari: "#6236e0" },
  Dark:     { vari: "#6a5444" },
  Steel:    { vari: "#8f90a8" },
  Fairy:    { vari: "#d27aa8" },
};
