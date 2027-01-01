// Vorladen mit node --import: Node meint, es sei PROBE_DATUM. Die Uhr läuft von dort weiter.
const shift = new Date(process.env.PROBE_DATUM) - Date.now(), Real = Date;
globalThis.Date = class extends Real {
  constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); }
  static now() { return Real.now() + shift; }
};
