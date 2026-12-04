// Auto-generated. Per-entity form-enhancements config for "Fahrtangebote".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["mitgliedsnummer", {"row": ["vorname", "nachname"]}, "spiel", "abfahrtsort", "freie_plaetze", "email", "telefon", "telefon_verbergen"],
  defaults: {
    'telefon_verbergen': { kind: 'literal', value: false },
  },
  computed: {},
  numberFields: {
    'freie_plaetze': { max: 8 },
  },
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
