/* ============================================================
   CardiOrbit - inline icon set

   Small stroke icons drawn in the page, so nothing is fetched and nothing
   depends on an emoji font being installed. Each icon is a 24x24 viewBox
   and inherits currentColor.
   ============================================================ */
(function (global) {
  'use strict';

  var C = global.CardiOrbit = global.CardiOrbit || {};

  var PATHS = {
    heart: '<path d="M12 20.3 4.9 13.2A4.4 4.4 0 0 1 11 6.9l1 1 1-1a4.4 4.4 0 0 1 6.1 6.3z"/>',
    lungs: '<path d="M12 3.2v8"/><path d="M9.6 11.4C7 12 5 14.6 5 17.2 5 19 6.2 20 7.7 20c1.6 0 2.8-1 2.8-2.8v-5.8z"/>' +
           '<path d="M14.4 11.4c2.6.6 4.6 3.2 4.6 5.8 0 1.8-1.2 2.8-2.7 2.8-1.6 0-2.8-1-2.8-2.8v-5.8z"/>',
    brain: '<path d="M12 5.4a3 3 0 0 0-5.6 1.2A3 3 0 0 0 5 12a3 3 0 0 0 1.7 4.6A3 3 0 0 0 12 18z"/>' +
           '<path d="M12 5.4a3 3 0 0 1 5.6 1.2A3 3 0 0 1 19 12a3 3 0 0 1-1.7 4.6A3 3 0 0 1 12 18z"/><path d="M12 5.4V18"/>',
    bone: '<path d="M8.6 8.6l6.8 6.8"/><path d="M6.8 10.4A2.5 2.5 0 1 1 5.4 6.8 2.5 2.5 0 1 1 9 5.4"/>' +
          '<path d="M17.2 13.6a2.5 2.5 0 1 1 1.4 3.6 2.5 2.5 0 1 1-3.6 1.4"/>',
    radiation: '<circle cx="12" cy="12" r="2"/><path d="M12 10 9 4.4a8.2 8.2 0 0 1 6 0z"/>' +
               '<path d="M13.7 13.2l5.9 2a8.2 8.2 0 0 1-3 5.2z"/><path d="M10.3 13.2l-2.9 7.2a8.2 8.2 0 0 1-3-5.2z"/>',
    bandage: '<rect x="3.2" y="8.6" width="17.6" height="6.8" rx="3.4" transform="rotate(-35 12 12)"/>' +
             '<circle cx="10" cy="14" r=".9" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r=".9" fill="currentColor" stroke="none"/>' +
             '<circle cx="14" cy="10" r=".9" fill="currentColor" stroke="none"/>',
    drop: '<path d="M12 3.4s5.6 6.5 5.6 10.1a5.6 5.6 0 0 1-11.2 0C6.4 9.9 12 3.4 12 3.4z"/>',
    head: '<circle cx="12" cy="9.6" r="4.8"/><path d="M9.7 13.4c0 3 .8 6.2 2.3 6.2s2.3-3.2 2.3-6.2"/>' +
          '<path d="M15.2 3.9l1.2-1.7M8.8 3.9 7.6 2.2"/>',
    moon: '<path d="M20 14.6A8 8 0 1 1 9.4 4a6.6 6.6 0 0 0 10.6 10.6z"/>',
    cloud: '<path d="M7.4 18a4 4 0 0 1-.4-8 5.2 5.2 0 0 1 9.9-1.2A3.7 3.7 0 0 1 17 18z"/>',
    signal: '<path d="M4.5 20h.01"/><path d="M8.5 20a4 4 0 0 0-4-4"/><path d="M12.5 20a8 8 0 0 0-8-8"/>' +
            '<path d="M16.5 20A12 12 0 0 0 4.5 8"/>',
    astronaut: '<circle cx="12" cy="9" r="4.2"/><path d="M4.8 20.5c.7-3.6 3.6-5.5 7.2-5.5s6.5 1.9 7.2 5.5"/>',
    sliders: '<path d="M4 7.5h8.5M17.5 7.5H20M4 16.5h2.5M11.5 16.5H20"/>' +
             '<circle cx="15" cy="7.5" r="2.2"/><circle cx="9" cy="16.5" r="2.2"/>',
    lungsTwo: '<path d="M12 3.2v8"/>'
  };

  function svg(name, cls) {
    var body = PATHS[name] || PATHS.heart;
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      body + '</svg>';
  }

  C.icons = { svg: svg, names: Object.keys(PATHS) };
})(window);
