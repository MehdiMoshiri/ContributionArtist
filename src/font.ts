// 5x5 pixel font. Letters occupy Monday-Friday, so in a normal plan heavy days never fall on a weekend.
const GLYPHS: Record<string, string> = {
  A: ".###. #...# ##### #...# #...#",
  B: "####. #...# ####. #...# ####.",
  C: ".#### #.... #.... #.... .####",
  D: "####. #...# #...# #...# ####.",
  E: "##### #.... ####. #.... #####",
  F: "##### #.... ####. #.... #....",
  G: ".#### #.... #..## #...# .####",
  H: "#...# #...# ##### #...# #...#",
  I: "##### ..#.. ..#.. ..#.. #####",
  J: "..### ...#. ...#. #..#. .##..",
  K: "#...# #..#. ###.. #..#. #...#",
  L: "#.... #.... #.... #.... #####",
  M: "#...# ##.## #.#.# #...# #...#",
  N: "#...# ##..# #.#.# #..## #...#",
  O: ".###. #...# #...# #...# .###.",
  P: "####. #...# ####. #.... #....",
  Q: ".###. #...# #.#.# #..#. .##.#",
  R: "####. #...# ####. #..#. #...#",
  S: ".#### #.... .###. ....# ####.",
  T: "##### ..#.. ..#.. ..#.. ..#..",
  U: "#...# #...# #...# #...# .###.",
  V: "#...# #...# #...# .#.#. ..#..",
  W: "#...# #...# #.#.# ##.## #...#",
  X: "#...# .#.#. ..#.. .#.#. #...#",
  Y: "#...# .#.#. ..#.. ..#.. ..#..",
  Z: "##### ...#. ..#.. .#... #####",
  "0": ".###. #..## #.#.# ##..# .###.",
  "1": "..#.. .##.. ..#.. ..#.. .###.",
  "2": ".###. #...# ..##. .#... #####",
  "3": "####. ....# .###. ....# ####.",
  "4": "#..#. #..#. ##### ...#. ...#.",
  "5": "##### #.... ####. ....# ####.",
  "6": ".###. #.... ####. #...# .###.",
  "7": "##### ....# ...#. ..#.. ..#..",
  "8": ".###. #...# .###. #...# .###.",
  "9": ".###. #...# .#### ....# .###.",
  "-": "... ... ### ... ...",
  "+": "..#.. ..#.. ##### ..#.. ..#..",
  "!": "..#.. ..#.. ..#.. ..... ..#..",
  "?": ".###. #...# ..##. ..... ..#..",
  "♥": ".#.#. ##### ##### .###. ..#..",
  "★": "..#.. .###. ##### .###. .#.#.",
  "☺": "..... .#.#. ..... #...# .###.",
  " ": "... ... ... ... ...",
};

/** Look-alike characters that keyboards and emoji pickers produce. */
const ALIASES: Record<string, string> = {
  "–": "-",
  "—": "-",
  "❤": "♥",
  "♡": "♥",
  "☆": "★",
  "⭐": "★",
  "🙂": "☺",
};

export const SYMBOLS = ["-", "+", "!", "?", "♥", "★", "☺"] as const;
export const FONT_HEIGHT = 5;

/** Upper-cases text and replaces look-alike characters with the ones the font draws. */
export function normalizeText(text: string): string {
  return [...text.trim().toUpperCase().replaceAll("️", "")].map((char) => ALIASES[char] ?? char).join("");
}

/** Renders text as FONT_HEIGHT rows of "#" and ".", with one empty column between characters. */
export function renderText(text: string): string[] {
  const glyphs = [...normalizeText(text) || " "].map((char) => {
    const glyph = GLYPHS[char];
    if (!glyph) throw new Error(`Unsupported character "${char}". Use A-Z, 0-9, spaces and ${SYMBOLS.join(" ")}`);
    return glyph.split(" ");
  });
  return Array.from({ length: FONT_HEIGHT }, (_, row) => glyphs.map((g) => g[row]).join("."));
}
