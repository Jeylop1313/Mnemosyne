// Mapea codigos ISO 639-1 (los que usa la UI y MyMemory) a los codigos de 3
// letras que exige la API de Tatoeba.
const ISO2_TO_TATOEBA = {
  en: 'eng',
  es: 'spa',
  fr: 'fra',
  de: 'deu',
  it: 'ita',
  pt: 'por',
};

function toTatoebaCode(iso2) {
  return ISO2_TO_TATOEBA[iso2] || iso2;
}

module.exports = { toTatoebaCode };
