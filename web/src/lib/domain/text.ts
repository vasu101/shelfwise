/** Case- and accent-insensitive form used for matching. */
export const normalize = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

const words = (text: string): string =>
  ` ${normalize(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean).join(' ')} `

/** Whether `text` contains `phrase` as whole words: "Milk 2%" has "milk", "Buttermilk" doesn't. */
export const containsPhrase = (text: string, phrase: string): boolean =>
  words(text).includes(words(phrase))
