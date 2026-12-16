// =====================================================================
//  MINUN POKEMONIT
// =====================================================================
//
//  Uuden pokemonin lisääminen:
//   1. Laita pokemonin kuva kansioon "kuvat" (esim. kuvat/mindorogos.png).
//      Paras on kuva, jossa on pelkkä pokemon ilman tekstejä.
//   2. Kopioi alta yksi lohko { ... }, liitä se listan loppuun
//      ja vaihda tiedot. Muista pilkku lohkojen väliin!
//   3. Päivitä sivu selaimessa.
//
//  "numero"       paikka listassa (1 = No.001, 2 = No.002 ...)
//  "kortti"       koko piirretty kortti, joka aukeaa "Show card" -napista
//                 (vapaaehtoinen, jätä pois jos korttia ei ole)
//  "kehittyy"     minkä pokemonin nimeksi tämä kehittyy. "?" tarkoittaa,
//                 että kehittyy, mutta seuraavaa ei ole vielä piirretty.
//                 Jätä pois, jos pokemon ei kehity.
//  "erikoisliike" vapaaehtoinen
//
//  Tyypit kirjoitetaan englanniksi (Fire, Water, Grass ...).
//  Lista tyypeistä ja niiden väreistä on tämän tiedoston lopussa.
// =====================================================================

const POKEMONIT = [
  {
    numero: 1,
    nimi: "Puzly",
    kuva: "kuvat/puzly.png",
    kortti: "puzly.png",
    tyypit: ["Psychic"],
    kuvaus: [
      "Puzly is a single puzzle piece that fell out of its puzzle and got lost.",
      "It has only one eye, because it can only see one small part of the whole picture. It wanders around Veylora, looking for the place where it belongs.",
      "It is small, shy, and very curious. It tries to fit itself into everything - into doors, into windows, into other Pokémon's puzzles - but it never fits quite right.",
      "When Puzly finds other lost pieces and sticks together with them, it starts to think and think and think.",
      "It wants so badly to be complete, that its thinking never stops.",
      "And when it has gathered enough pieces, it evolves into Puzzlerigus.",
    ],
    kyky: {
      nimi: "Puzzling Mind",
      selitys: "Randomizes every Pokémon's type and their attacks.",
    },
    kehittyy: "Puzzlerigus",
  },
  {
    numero: 2,
    nimi: "Puzzlerigus",
    kuva: "kuvat/puzzlerigus.png",
    kortti: "puzzlerigus.png",
    tyypit: ["Psychic", "Ghost"],
    kuvaus: [
      "Puzzlerigus is born from the soul of a person who loved puzzles more than anything. When they died, their soul could not find peace, because one puzzle was left unfinished.",
      "Its body is made of scattered puzzle pieces that never fit together. It thinks endlessly, trying to solve itself, but it can never see the whole picture from inside its own mind.",
      "Puzzlerigus can never solve its puzzle alone. It will try forever, piece after piece, and always fail.",
      "Only two beings can help it: a Trainer who sits beside it and patiently helps it piece by piece, or a Mindorogas who has already found peace and returns to help others.",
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
    kehittyy: "Mindorogas",
  },
  {
    numero: 3,
    nimi: "Mindorogas",
    kuva: "kuvat/mindorogas.png",
    kortti: "mindorogas.png",
    tyypit: ["Psychic", "Ghost"],
    kuvaus: [
      "When Puzzlerigus finally finds someone who helps it complete its puzzle, its endless thinking stops.",
      "Its scattered pieces click into place. Its mind becomes quiet for the first time.",
      "It evolves into Mindorogas.",
      "Mindorogas is completely calm. It floats silently and listens. It no longer worries about where its own pieces belong, because it is already whole.",
      "Now it spends its life searching for other Puzzlerigus who are still trapped in their thinking.",
      "It sits beside them, gently helps them place their pieces, and stays until their puzzle is complete.",
      "Mindorogas knows that no puzzle can be solved alone.",
    ],
    kyky: {
      nimi: "Puzzling Mind",
      selitys: "Randomizes every Pokémon's type and their attacks.",
    },
    erikoisliike: {
      nimi: "Puzzle Boom",
      selitys: "Does a lot of damage to the opponent and a bit to itself.",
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
