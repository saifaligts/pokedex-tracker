// Species-level snapshot. Sources and update procedure are in README.md.
const Releases = (() => {
  const unreleased = new Set([
    489,490,493,
    746,772,773,801,
    833,834,868,869,871,875,878,879,880,881,882,883,896,897,898,902,
    951,952,953,954,963,964,967,976,981,984,985,986,987,988,989,990,
    991,992,993,994,995,1001,1002,1003,1004,1005,1006,1007,1008,1009,
    1010,1014,1015,1016,1017,1018,1020,1021,1022,1023,1024,1025
  ]);
  return {
    date:'2026-12-23',
    status(id) {
      if (!Number.isInteger(id) || id < 1 || id > 1025) return 'unknown';
      return unreleased.has(id) ? 'unreleased' : 'released';
    }
  };
})();
if (typeof module !== 'undefined') module.exports = Releases;
