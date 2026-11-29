/* =============================================================================
   Parkly — Animated Dhaka street background with a looping "find parking" story
   Pure SVG + CSS animation. No images, no libraries, no network.

   STORY (one loop, default 40 s):
     1. Dhaka jam. A driver is stuck in traffic, phoning and messaging around,
        "Any parking?" / "No space!"  - stressed face, sweat, brake lights.
     2. The driver finds a spot on Parkly. Route to the parking appears, signal
        turns green, the jam ahead clears.
     3. The car drives to the parking building and parks in the free bay.
        Happy face, "Parking confirmed".
     4. Fade out, loop again.
   SCENERY: skyline + mosque dome, flyover with traffic, overhead wires, tea
   stall (chaa-er dokan), signal & zebra crossing, buses, CNGs, rickshaws,
   trees, lamps, parking building with a free bay.

   USAGE (plain HTML):
     <script src="parkly-dhaka-bg.js" data-lang="en" data-opacity=".9"></script>
       data-target=".hero-bg"  mount inside an element instead of fixed full window
       data-lang="en|bn"       text language (bn needs a Bengali font, e.g. Hind Siliguri)
       data-opacity=".9"       overall strength (the veil fades it for readability)
       data-story="on|off"     off = ambient city only (no hero story)
       data-duration="40"      story loop length in seconds
       data-manual             do not auto-mount; call ParklyDhakaBg.mount(opts)

   API:  var h = ParklyDhakaBg.mount({target, lang, opacity, story, duration});
         h.destroy();          (idempotent, never throws)
         ParklyDhakaBg.build(opts) -> { svg, css }   (for framework components)
   ============================================================================= */
// Converted to SSR-safe ES module (artwork untouched)
export function _build(o) { return _build(o); }
/* ------------------------------ palette ------------------------------ */
  var K = {
    teal: '#0F766E', teal2: '#14B8A6', tealL: '#CCFBF1', ink: '#0F172A', slate: '#475569',
    sky1: '#CFE8EE', sky2: '#EAF6F5', sky3: '#F8FAFC',
    road: '#8E9BA1', road2: '#7F8C92', walk: '#D8DEE0', walk2: '#C3CBCE',
    amber: '#F2B01E', red: '#E5484D', skin: '#C98F66'
  };
  var CAR = ['#E5484D', '#2F80ED', '#F2B01E', '#F8FAFC', '#475569', '#14B8A6', '#B07D4F', '#7C5CFC'];

  var TXT = {
    en: { ask: 'Any parking?', none: 'No space!', call: 'Calling...', found: 'Found on Parkly', ok: 'Parking confirmed', tea: 'Tea', park: 'PARKING', jam: 'JAM' },
    bn: { ask: 'পার্কিং আছে?', none: 'জায়গা নেই!', call: 'কল করছি...', found: 'Parkly-তে পাওয়া গেছে', ok: 'পার্কিং নিশ্চিত', tea: 'চা', park: 'পার্কিং', jam: 'জ্যাম' }
  };
  var FONT = "'Hind Siliguri','Noto Sans Bengali',Inter,system-ui,sans-serif";

  /* ------------------------------ helpers ------------------------------ */
  function f(n) { return (Math.round(n * 100) / 100).toString(); }
  function R(x, y, w, h, fill, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function T(x, y, s, fill, size, extra) {
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="' + FONT + '" font-size="' + size + '" font-weight="700" fill="' + fill + '"' + (extra || '') + '>' + s + '</text>';
  }
  function wheel(cx, cy, r, cls) {
    return '<g transform="translate(' + cx + ' ' + cy + ')"><g class="pkw ' + (cls || '') + '"><circle r="' + r + '" fill="#1F2937"/><circle r="' + (r * .5) + '" fill="#CBD5E1"/>' +
      '<path d="M' + (-r * .9) + ' 0H' + (r * .9) + 'M0 ' + (-r * .9) + 'V' + (r * .9) + '" stroke="#94A3B8" stroke-width="1.6"/></g></g>';
  }

  /* sedan / suv, facing right, origin = ground centre */
  function car(o) {
    var c = o.c || CAR[0], suv = o.s === 'suv', wc = o.w === undefined ? '' : o.w;
    var body = suv
      ? 'M-84 -12L-84 -28Q-84 -34 -76 -36L-54 -40L-34 -66Q-30 -72 -22 -72L36 -72Q44 -72 50 -64L60 -44L76 -38Q86 -35 86 -28L86 -12Z'
      : 'M-84 -12L-84 -26Q-84 -32 -76 -34L-52 -38L-30 -58Q-26 -62 -18 -62L30 -62Q38 -62 44 -56L58 -40L76 -36Q86 -33 86 -26L86 -12Z';
    var win = suv ? 'M-28 -44L-18 -64L40 -64L52 -44Z' : 'M-24 -40L-14 -56L10 -56L10 -40ZM16 -56L32 -56L48 -40L16 -40Z';
    return '<g><ellipse cx="0" cy="2" rx="90" ry="6" fill="#000" opacity=".16"/>' +
      '<path d="' + body + '" fill="' + c + '"/><path d="' + win + '" fill="#D6EEF2"/>' +
      '<path d="M-6 -36V-14" stroke="#000" stroke-opacity=".12" stroke-width="2"/>' +
      '<rect x="80" y="-30" width="7" height="7" rx="2" fill="#FDE68A"/>' +
      '<rect class="pkbl ' + (o.bl || '') + '" x="-87" y="-30" width="7" height="8" rx="2" fill="#EF4444"/>' +
      (o.extra || '') + wheel(-52, -12, 15, wc) + wheel(52, -12, 15, wc) + '</g>';
  }
  function bus(c, wc) {
    var w = '';
    for (var i = 0; i < 6; i++) w += R(-96 + i * 31, -66, 24, 24, '#D6EEF2', ' rx="3"');
    return '<g><ellipse cx="0" cy="2" rx="122" ry="6" fill="#000" opacity=".16"/>' +
      '<rect x="-116" y="-80" width="232" height="66" rx="9" fill="' + c + '"/>' + w +
      '<path d="M-116 -36H116" stroke="#fff" stroke-width="4" opacity=".7"/><rect x="-116" y="-30" width="232" height="6" fill="#000" opacity=".12"/>' +
      '<rect x="108" y="-34" width="8" height="8" rx="2" fill="#FDE68A"/><rect class="pkbl" x="-118" y="-34" width="7" height="9" rx="2" fill="#EF4444"/>' +
      wheel(-72, -12, 16, wc) + wheel(72, -12, 16, wc) + '</g>';
  }
  function cng(wc) {
    return '<g><ellipse cx="0" cy="2" rx="64" ry="5" fill="#000" opacity=".16"/>' +
      '<path d="M-50 -14L-50 -62Q-50 -76 -34 -76L22 -76Q34 -76 38 -62L50 -36L60 -34L60 -14Z" fill="#2F9E5B"/>' +
      '<path d="M-38 -50H20L30 -38H-38Z" fill="#D6EEF2"/><path d="M-50 -48H-38M-50 -62H-38" stroke="#1F2937" stroke-width="3"/>' +
      '<rect class="pkbl" x="-52" y="-34" width="6" height="8" rx="2" fill="#EF4444"/>' +
      wheel(-28, -12, 12, wc) + wheel(42, -12, 12, wc) + '</g>';
  }
  function rickshaw(hood, wc) {
    return '<g><ellipse cx="10" cy="2" rx="80" ry="5" fill="#000" opacity=".15"/>' +
      '<path d="M-56 -58Q-22 -108 22 -58V-38H-56Z" fill="' + hood + '"/><path d="M-56 -58Q-22 -108 22 -58" stroke="#F2B01E" stroke-width="4" fill="none"/>' +
      '<circle cx="-36" cy="-60" r="4" fill="#F2B01E"/><circle cx="-14" cy="-64" r="4" fill="#fff"/><circle cx="6" cy="-58" r="4" fill="#F2B01E"/>' +
      '<rect x="-56" y="-38" width="82" height="10" rx="3" fill="#0F766E"/>' +
      '<path d="M26 -34L52 -30L62 -60" stroke="#1F2937" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<rect x="40" y="-52" width="14" height="22" rx="6" fill="#2F80ED"/><circle cx="48" cy="-60" r="7" fill="#C98F66"/>' +
      wheel(-30, -16, 18, wc) + wheel(62, -10, 11, wc) + '</g>';
  }

  /* ------------------------------ scenery ------------------------------ */
  function bld(x, w, h, fill, o) {
    o = o || {};
    var y = 612 - h, s = R(x, y, w, h, fill) + R(x, y, w, h, 'url(#pkWin)', ' opacity=".85"');
    s += R(x - 3, y - 6, w + 6, 8, '#000', ' opacity=".10"');
    if (o.tank) s += R(x + w * .2, y - 18, 22, 14, '#9AA7AA') + R(x + w * .6, y - 12, 14, 8, '#9AA7AA');
    if (o.sign) s += R(x + 6, y + h * .45, w - 12, 18, o.sign) + R(x + 12, y + h * .45 + 6, w - 24, 3, '#fff', ' opacity=".8"');
    if (o.ant) s += '<path d="M' + (x + w * .5) + ' ' + y + 'V' + (y - 34) + '" stroke="#7B8A8E" stroke-width="2"/>';
    return s;
  }
  function tree(x, y, s, bloom) {
    var g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-6 0L-4 -60L6 -60L8 0Z" fill="#6B4A2E"/><g class="pktree">' +
      '<circle cx="0" cy="-82" r="34" fill="#4E9A6A"/><circle cx="-30" cy="-66" r="24" fill="#5FAE7B"/><circle cx="30" cy="-68" r="26" fill="#3F8A5C"/>';
    if (bloom) for (var i = 0; i < 7; i++) g += '<circle cx="' + (-30 + i * 10) + '" cy="' + (-90 + ((i * 17) % 28)) + '" r="3.5" fill="#E5484D"/>';
    return g + '</g></g>';
  }
  function pole(x, y0) {
    return R(x - 3, y0, 6, 640 - y0, '#6B7B7B') + R(x - 24, y0 + 10, 48, 4, '#6B7B7B') + R(x - 20, y0 + 28, 40, 3, '#6B7B7B');
  }
  function lampTop(x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 0V-40Q0 -52 12 -52H26" stroke="#7B8A8E" stroke-width="3" fill="none"/><rect x="22" y="-55" width="12" height="5" rx="2" fill="#7B8A8E"/></g>'; }
  function person(x, shirt, scale, cup) {
    return '<g transform="translate(' + x + ' 640) scale(' + scale + ')"><rect x="-6" y="-34" width="12" height="34" rx="4" fill="#334155"/>' +
      '<rect x="-9" y="-62" width="18" height="32" rx="7" fill="' + shirt + '"/><circle cy="-70" r="8" fill="' + K.skin + '"/><path d="M-8 -74Q0 -84 8 -74Z" fill="#2A1A12"/>' +
      (cup ? '<path d="M8 -50L16 -44" stroke="' + K.skin + '" stroke-width="5" stroke-linecap="round"/><rect x="14" y="-50" width="7" height="8" rx="2" fill="#F3C7AE"/>' : '') + '</g>';
  }
  function teaStall(x, t) {
    return '<g transform="translate(' + x + ' 640)">' +
      R(-86, -96, 6, 96, '#6B4A2E') + R(78, -96, 6, 96, '#6B4A2E') +
      '<path d="M-98 -92L96 -100L108 -80L-110 -74Z" fill="#7E8F8B"/><path d="M-98 -92L96 -100" stroke="#fff" stroke-width="2" opacity=".4"/>' +
      R(-72, -52, 150, 52, '#A9714B') + R(-72, -52, 150, 8, '#C48A5E') +
      R(-60, -86, 40, 14, '#E5484D') + T(-40, -75, t.tea, '#fff', 11) +
      '<rect x="-62" y="-70" width="10" height="14" rx="2" fill="#F2B01E"/><rect x="-46" y="-70" width="10" height="14" rx="2" fill="#2F80ED"/><rect x="-30" y="-70" width="10" height="14" rx="2" fill="#E5484D"/>' +
      '<path d="M20 -54h28l-4-26h-20z" fill="#9AA5A0"/><path d="M48 -72l14-8" stroke="#9AA5A0" stroke-width="5"/>' +
      '<path class="pksteam" d="M36 -84q-6-10 0-18t0-16" stroke="#fff" stroke-width="3" fill="none"/><path class="pksteam d2" d="M42 -84q-6-10 0-18t0-16" stroke="#fff" stroke-width="3" fill="none"/>' +
      '<circle cx="-6" cy="-70" r="8" fill="' + K.skin + '"/><rect x="-14" y="-62" width="16" height="12" rx="5" fill="#0F766E"/>' +
      '<rect x="-80" y="-14" width="160" height="6" fill="#000" opacity=".12"/></g>' +
      person(x + 130, '#2F80ED', .78, true) + person(x + 160, '#E5484D', .74, true) +
      '<g transform="translate(' + (x + 205) + ' 640)"><rect x="-26" y="-22" width="52" height="8" rx="2" fill="#8A5A36"/><rect x="-22" y="-14" width="4" height="14" fill="#6B4A2E"/><rect x="18" y="-14" width="4" height="14" fill="#6B4A2E"/></g>';
  }

  /* ---------------------------- parking building ---------------------------- */
  function parkingBuilding(t) {
    var s = '<g>';
    s += R(1060, 560, 540, 15, '#C9D3D5') + R(1060, 458, 540, 15, K.teal) + R(1060, 473, 540, 87, '#E7EEF0') + R(1060, 575, 540, 80, '#EDF3F4');
    [1060, 1235, 1405, 1584].forEach(function (x) { s += R(x, 473, 16, 182, '#B8C4C6'); });
    s += R(1060, 650, 540, 8, '#9AA7AA');
    /* bay lines */
    [1235, 1405].forEach(function (x) { s += R(x + 6, 636, 4, 18, '#fff', ' opacity=".9"'); });
    /* occupied cars (static) */
    s += '<g transform="translate(1150 655) scale(.74)">' + car({ c: '#2F80ED' }) + '</g>' +
      '<g transform="translate(1495 655) scale(.74)">' + car({ c: '#F2B01E', s: 'suv' }) + '</g>' +
      '<g transform="translate(1150 560) scale(.74)">' + car({ c: '#E5484D', s: 'suv' }) + '</g>' +
      '<g transform="translate(1320 560) scale(.74)">' + car({ c: '#F8FAFC' }) + '</g>' +
      '<g transform="translate(1495 560) scale(.74)">' + car({ c: '#475569' }) + '</g>';
    /* free bay highlight */
    s += '<g class="pkbayvis"><g class="pkglow"><rect x="1250" y="630" width="140" height="26" rx="4" fill="' + K.teal2 + '" opacity=".55"/>' +
      '<rect x="1250" y="630" width="140" height="26" rx="4" fill="none" stroke="' + K.teal + '" stroke-width="3" stroke-dasharray="8 6"/></g></g>';
    /* sign */
    s += R(1318, 440, 4, 20, '#7B8A8E') + '<rect x="1288" y="394" width="64" height="54" rx="10" fill="#fff" stroke="' + K.teal + '" stroke-width="4"/>' +
      T(1320, 436, 'P', K.teal, 42, ' font-family="Inter,system-ui,sans-serif"') + R(1288, 452, 64, 6, K.teal, ' rx="3"');
    s += T(1220, 466, t.park, '#fff', 10, ' opacity=".9"') + T(1420, 466, t.park, '#fff', 10, ' opacity=".9"');
    return s + '</g>';
  }

  /* ------------------------------ story pieces ------------------------------ */
  function bubble(x, y, w, h, txt, o) {
    o = o || {};
    var fill = o.fill || '#fff', stroke = o.stroke || '#CBD5E1', col = o.col || K.ink;
    return '<g transform="translate(' + x + ' ' + y + ')"><g class="' + o.cls + '" style="transform-box:fill-box;transform-origin:50% 100%">' +
      '<path d="M0 0h' + w + 'a10 10 0 0 1 10 10v' + (h - 20) + 'a10 10 0 0 1 -10 10H' + (w * .35 + 12) + 'l-10 12 1-12H0a10 10 0 0 1 -10 -10V10A10 10 0 0 1 0 0Z" transform="translate(' + (-w / 2) + ' ' + (-h) + ')" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>' +
      (o.icon || '') + T(o.tx === undefined ? 0 : o.tx, -h / 2 + 6, txt, col, o.fs || 15) + '</g></g>';
  }
  function phoneIcon(x, y, c) {
    return '<g transform="translate(' + x + ' ' + y + ')"><rect x="-6" y="-10" width="12" height="20" rx="3" fill="' + c + '"/><rect x="-4" y="-7" width="8" height="12" rx="1" fill="#fff" opacity=".85"/></g>';
  }
  function pin() {
    return '<g transform="translate(1320 392)"><g class="pkpin"><path d="M0 0C-14 -16 -18 -26 -18 -34A18 18 0 1 1 18 -34C18 -26 14 -16 0 0Z" fill="' + K.teal + '"/>' +
      '<circle cy="-34" r="11" fill="#fff"/>' + T(0, -29, 'P', K.teal, 15, ' font-family="Inter,system-ui,sans-serif"') + '</g></g>';
  }
  function heroCar() {
    var extra =
      /* driver: stressed */
      '<g class="pkstress"><circle cx="8" cy="-54" r="9.5" fill="' + K.skin + '"/><path d="M-1 -58Q0 -67 9 -67Q19 -67 18 -57Q12 -61 4 -59Z" fill="#2A1A12"/>' +
      '<circle cx="5" cy="-55" r="1.6" fill="#1E293B"/><circle cx="12" cy="-55" r="1.6" fill="#1E293B"/>' +
      '<path d="M2 -60L7 -62.5M10 -62.5L15 -60" stroke="#2A1A12" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M5 -47Q9 -50 13 -47" stroke="#7A2E2E" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '<rect x="-7" y="-59" width="6" height="11" rx="1.5" fill="#1E293B"/>' +
      '<path class="pksweat" d="M21 -62q-3 5 0 7q3 -2 0 -7z" fill="#7DD3FC"/><path class="pksweat d2" d="M-2 -66q-3 5 0 7q3 -2 0 -7z" fill="#7DD3FC"/></g>' +
      /* driver: happy */
      '<g class="pkhappy"><circle cx="8" cy="-54" r="9.5" fill="' + K.skin + '"/><path d="M-1 -58Q0 -67 9 -67Q19 -67 18 -57Q12 -61 4 -59Z" fill="#2A1A12"/>' +
      '<path d="M3 -56Q5 -59 7 -56M10 -56Q12 -59 14 -56" stroke="#1E293B" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M3.5 -49Q9 -42 14.5 -49Z" fill="#fff" stroke="#7A2E2E" stroke-width="1.4" stroke-linejoin="round"/>' +
      '<circle cx="2" cy="-50" r="2.2" fill="#F87171" opacity=".55"/><circle cx="16" cy="-50" r="2.2" fill="#F87171" opacity=".55"/></g>';
    return car({ c: K.teal, s: 'suv', w: 'pkwhero', bl: 'pkblhero', extra: extra });
  }
  function sparkle(x, y, s, d) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path class="pkspk" style="animation-delay:' + d + 's" d="M0 -10Q1 -1 10 0Q1 1 0 10Q-1 1 -10 0Q-1 -1 0 -10Z" fill="' + K.amber + '"/></g>';
  }

  /* ------------------------------ assemble svg ------------------------------ */
  function build(opts) {
    opts = opts || {};
    var t = TXT[opts.lang] || TXT.en, story = opts.story !== false, i;

    /* far skyline + mosque */
    var far = '<path d="M0 612V420L60 420V380L110 380V440L170 440V360L215 360V430L280 430V400L340 400V450L420 450V390L470 390V440L540 440V370L585 370V430L650 430V410L720 410V452L800 452V400L850 400V440L920 440V365L965 365V430L1030 430V400L1090 400V446L1160 446V380L1210 380V438L1280 438V410L1350 410V450L1420 450V372L1470 372V430L1540 430V400L1600 400V612Z" fill="#C9DEE0" opacity=".85"/>' +
      '<g fill="#BBD3D6" opacity=".9"><path d="M690 452Q720 395 750 452Z"/><rect x="718" y="372" width="4" height="22"/><rect x="772" y="395" width="9" height="57"/><path d="M772 395Q776 380 781 395Z"/><rect x="660" y="405" width="9" height="47"/><path d="M660 405Q664 392 669 405Z"/></g>';

    var mid = bld(10, 130, 250, '#B7CDD0', { tank: 1, sign: '#E5484D' }) + bld(150, 120, 330, '#A9C2C6', { ant: 1 }) + bld(280, 150, 220, '#C4D6D8', { sign: '#2F80ED', tank: 1 }) +
      bld(440, 120, 300, '#B0C8CB') + bld(570, 160, 200, '#C9DADC', { sign: '#F2B01E', tank: 1 }) + bld(740, 130, 360, '#A6BFC3', { ant: 1 }) + bld(880, 150, 250, '#BDD1D4', { sign: '#14B8A6' }) +
      bld(1040, 120, 320, '#B3CACD', { tank: 1 }) + bld(1170, 150, 230, '#C6D8DA', { sign: '#E5484D' }) + bld(1330, 130, 340, '#A9C2C6', { ant: 1 }) + bld(1470, 140, 260, '#BED2D5', { sign: '#2F80ED', tank: 1 });

    /* flyover */
    var fly = '';
    [160, 560, 960, 1360].forEach(function (x) { fly += R(x - 17, 304, 34, 330, '#B4C0C3') + R(x - 24, 298, 48, 10, '#A3B0B3'); });
    fly += R(0, 248, 1600, 56, '#C9D3D5') + R(0, 248, 1600, 4, '#E7EEF0') + R(0, 296, 1600, 8, '#9AA7AA') + R(0, 274, 1600, 2, '#fff', ' opacity=".6"');
    fly += '<path d="M0 236H1600" stroke="#8D9A9E" stroke-width="3"/>';
    for (i = 0; i < 40; i++) fly += R(i * 40 + 6, 236, 3, 14, '#8D9A9E');
    for (i = 0; i < 8; i++) fly += lampTop(60 + i * 220, 236);
    var dir = [['R', 24, 0, '#2F80ED', 258], ['R', 31, 9, '#E5484D', 258], ['R', 27, 17, '#F8FAFC', 258], ['L', 29, 5, '#F2B01E', 282], ['L', 36, 14, '#475569', 282], ['L', 25, 22, '#14B8A6', 282]];
    dir.forEach(function (d) {
      fly += '<g class="' + (d[0] === 'R' ? 'pkR' : 'pkL') + '" style="animation-duration:' + d[1] + 's;animation-delay:-' + d[2] + 's"><g transform="translate(0 ' + (d[4] + 6) + ') scale(' + (d[0] === 'R' ? .3 : -.3) + ' .3)">' + car({ c: d[3], w: 'pkw1' }) + '</g></g>';
    });

    /* wires + poles */
    var wires = pole(300, 470) + pole(720, 480) + pole(1030, 470);
    wires += '<g stroke="#6B7B7B" stroke-width="1.6" fill="none" opacity=".6"><path d="M-20 505Q150 540 300 498T720 506T1030 496T1620 520"/><path d="M-20 520Q150 556 300 512T720 520T1030 510T1620 534"/><path d="M300 484Q510 520 720 492T1030 484"/></g>';

    /* sidewalk + sidewalk stuff */
    var walk = R(0, 612, 1600, 53, K.walk) + R(0, 612, 1600, 5, '#E7EEF0') + R(0, 660, 1600, 8, K.walk2);
    var side = tree(420, 650, 1, true) + tree(640, 650, .95, false) + tree(860, 650, 1.05, true) + tree(1000, 650, .9, false) + teaStall(120, t);
    side += '<g class="pkRs" style="animation-duration:70s;animation-delay:-20s"><g transform="translate(0 664) scale(.55)">' + rickshaw('#7C5CFC', 'pkw1') + '</g></g>';

    /* signal pole near road edge */
    var sig = '<g transform="translate(965 664)"><rect x="-3" y="-96" width="6" height="96" fill="#475569"/><rect x="-11" y="-126" width="22" height="46" rx="6" fill="#1F2937"/>' +
      '<circle cx="0" cy="-114" r="6" fill="#4B5563"/><circle cx="0" cy="-94" r="6" fill="#4B5563"/>' +
      '<circle class="pksigR" cx="0" cy="-114" r="6" fill="#EF4444"/><circle class="pksigG" cx="0" cy="-94" r="6" fill="#22C55E"/></g>';

    /* road */
    var road = R(0, 665, 1600, 235, K.road) + R(0, 665, 1600, 6, '#6E7B81', ' opacity=".5"');
    for (i = 0; i < 22; i++) road += R(i * 80 + 10, 736, 44, 4, '#fff', ' opacity=".85"') + R(i * 80 + 50, 816, 44, 4, '#fff', ' opacity=".85"');
    for (i = 0; i < 9; i++) road += R(905 + i * 9, 668, 5, 232, '#fff', ' opacity=".28"');
    var jamTag = '';

    /* lane 1: oncoming traffic, moves left, flowing */
    var on = '';
    [['#E5484D', 'car', 30, 0], ['bus', 'bus', 38, 12], ['#F8FAFC', 'car', 34, 20], ['cng', 'cng', 29, 6]].forEach(function (o) {
      var inner = o[1] === 'bus' ? bus('#F2B01E', 'pkw1') : o[1] === 'cng' ? cng('pkw1') : car({ c: o[0], w: 'pkw1', s: 'suv' });
      on += '<g class="pkL" style="animation-duration:' + o[2] + 's;animation-delay:-' + o[3] + 's"><g transform="translate(0 704) scale(-.7 .7)">' + inner + '</g></g>';
    });

    /* lane 2 queue (story): behind hero, cleared-ahead vehicles */
    var lane2 = '';
    lane2 += '<g class="pkjam a"><g transform="translate(150 782)">' + car({ c: '#2F80ED' }) + '</g></g>';
    lane2 += '<g class="pkclr a"><g class="pkclrb"><g transform="translate(715 782)">' + bus('#E5484D', 'pkwc') + '</g></g></g>';
    lane2 += '<g class="pkclr b"><g class="pkclrb"><g transform="translate(910 782)">' + cng('pkwc') + '</g></g></g>';
    lane2 += '<g class="pkclr c"><g class="pkclrb"><g transform="translate(1075 782)">' + car({ c: '#F2B01E', s: 'suv', w: 'pkwc' }) + '</g></g></g>';

    /* hero */
    var hero = '<g class="pkhero">' + heroCar() +
      bubble(-10, -112, 118, 34, t.ask, { cls: 'pkb1', icon: phoneIcon(-42, -17, K.teal), tx: 12, fs: 14 }) +
      bubble(60, -158, 108, 34, t.none, { cls: 'pkb2', stroke: '#FCA5A5', col: '#B91C1C', fs: 14 }) +
      bubble(-84, -164, 118, 34, t.call, { cls: 'pkb3', icon: '<g transform="translate(-30 -17)"><path class="pkring" d="M0 -6Q5 0 0 6M6 -10Q14 0 6 10" stroke="' + K.teal + '" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>' + phoneIcon(-46, -17, K.slate), tx: 16, fs: 14 }) +
      '<g transform="translate(-6 -110)"><g class="pkb4" style="transform-box:fill-box;transform-origin:50% 100%">' + T(0, 0, '? ! ?', '#B91C1C', 26) +
      '<path d="M-44 -16l8 -10 6 10 8 -10 6 10" stroke="#E5484D" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g>' +
      bubble(10, -112, 168, 40, t.found, { cls: 'pkapp', stroke: K.teal, col: K.teal, fs: 14, tx: 14, icon: '<g transform="translate(-62 -20)"><circle r="12" fill="' + K.teal + '"/>' + T(0, 5, 'P', '#fff', 15, ' font-family="Inter,system-ui,sans-serif"') + '</g>' }) +
      '</g>';

    var lane3 = '';
    [[100, 'bus', '#2F9E5B', 7, 0], [370, 'car', '#F8FAFC', 9, 2], [610, 'rick', '#E5484D', 6, 1], [820, 'car', '#475569', 8, 4], [1030, 'cng', '', 10, 3], [1270, 'car', '#2F80ED', 7, 5], [1500, 'bus', '#F2B01E', 9, 6]].forEach(function (o) {
      var inner = o[1] === 'bus' ? bus(o[2], '') : o[1] === 'cng' ? cng('') : o[1] === 'rick' ? rickshaw(o[2], '') : car({ c: o[2], s: o[0] % 2 ? 'suv' : '' });
      lane3 += '<g class="pkjam" style="animation-duration:' + o[3] + 's;animation-delay:-' + o[4] + 's"><g transform="translate(' + o[0] + ' 868) scale(1.1)">' + inner + '</g></g>';
    });

    /* story overlays: route, pin, badge, sparkles */
    var overlay = '<g class="pkroute"><path d="M520 590C700 470 1000 420 1262 392" stroke="' + K.teal + '" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="12 12" class="pkdash"/></g>' +
      '<g class="pkpinw">' + pin() + '</g>' +
      '<g class="pkbadge" transform="translate(1320 352)"><g><rect x="-92" y="-18" width="184" height="36" rx="18" fill="' + K.teal + '"/><circle cx="-70" cy="0" r="11" fill="#fff"/><path d="M-76 0l5 5 8-10" stroke="' + K.teal + '" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' + T(12, 5, t.ok, '#fff', 14) + '</g></g>' +
      '<g class="pkspw">' + sparkle(1220, 560, 1.1, 0) + sparkle(1420, 540, .9, .4) + sparkle(1380, 600, .7, .8) + sparkle(1262, 520, .8, 1.2) + '</g>';

    var haze = '<rect y="360" width="1600" height="300" fill="url(#pkHaze)"/>';

    /* sky + sun + clouds + birds */
    function cloud(y, dur, dl, sc) { return '<g transform="translate(0 ' + y + ') scale(' + sc + ')"><g class="pkcloud" style="animation-duration:' + dur + 's;animation-delay:-' + dl + 's" fill="#fff" opacity=".75"><ellipse rx="80" ry="18"/><ellipse cx="50" cy="-12" rx="52" ry="20"/><ellipse cx="100" cy="2" rx="60" ry="15"/></g></g>'; }
    function bird(y, dur, dl) { return '<g transform="translate(0 ' + y + ')"><g class="pkfly" style="animation-duration:' + dur + 's;animation-delay:-' + dl + 's"><path class="pkflap" d="M0 0q8-10 16 0q8-10 16 0" stroke="#475569" stroke-width="2.4" fill="none" stroke-linecap="round"/></g></g>'; }

    var svg = '<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      '<defs>' +
      '<linearGradient id="pkSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + K.sky1 + '"/><stop offset=".55" stop-color="' + K.sky2 + '"/><stop offset="1" stop-color="' + K.sky3 + '"/></linearGradient>' +
      '<radialGradient id="pkSun"><stop offset="0" stop-color="#FFF1C9" stop-opacity=".95"/><stop offset="1" stop-color="#FFF1C9" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="pkHaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF6F5" stop-opacity="0"/><stop offset="1" stop-color="#F3EFE6" stop-opacity=".55"/></linearGradient>' +
      '<pattern id="pkWin" width="18" height="24" patternUnits="userSpaceOnUse"><rect x="4" y="5" width="9" height="12" rx="1" fill="#fff" opacity=".5"/></pattern>' +
      '</defs>' +
      R(0, 0, 1600, 900, 'url(#pkSky)') + '<circle cx="1160" cy="190" r="170" fill="url(#pkSun)"/><circle cx="1160" cy="190" r="48" fill="#FFE29A"/>' +
      cloud(110, 160, 30, 1) + cloud(190, 210, 120, .7) + cloud(70, 250, 190, 1.2) + bird(150, 36, 8) + bird(210, 48, 20) + bird(120, 42, 30) +
      far + mid + fly + wires + haze + walk + side + parkingBuilding(t) + sig + road + on +
      (story ? '<g class="pkstory">' + lane2 + hero + '</g>' : '') + lane3 + (story ? overlay : '') +
      '</svg>';

    /* ------------------------------ css ------------------------------ */
    var D = opts.duration || 40;
    function win(name, a, b) {
      return '@keyframes ' + name + '{0%,' + f(a - .01) + '%{opacity:0;transform:translateY(8px) scale(.7)}' + f(a + 1.6) + '%{opacity:1;transform:translateY(0) scale(1.06)}' +
        f(a + 2.6) + '%,' + f(b - 1.6) + '%{opacity:1;transform:translateY(0) scale(1)}' + f(b) + '%,100%{opacity:0;transform:translateY(-8px) scale(.9)}}';
    }
    function vis(name, a, b) { return '@keyframes ' + name + '{0%,' + f(a - 1) + '%{opacity:0}' + f(a) + '%,' + f(b) + '%{opacity:1}' + f(b + 1.5) + '%,100%{opacity:0}}'; }
    function clr(name, a, b) { return '@keyframes ' + name + '{0%,' + f(a) + '%{transform:translateX(0)}' + f(b) + '%,100%{transform:translateX(1800px)}}'; }
    var H = function (x, y, s) { return 'translate(' + x + 'px,' + y + 'px) scale(' + s + ')'; };
    var css =
      '.pkbg{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0;opacity:var(--pk-o,.9);--pk-d:' + D + 's}' +
      '.pkbg.pk-fixed{position:fixed}' +
      '.pkbg svg{width:100%;height:100%;display:block}' +
      '.pkbg{background:linear-gradient(180deg,#CFE8EE 0%,#EAF6F5 55%,#F8FAFC 100%)}' +
      '@media (max-aspect-ratio:9/10){.pkbg svg{position:absolute;left:0;bottom:0;height:auto;aspect-ratio:16/9}}' +
      '.pkbg .pkveil{position:absolute;inset:0;background:linear-gradient(180deg,rgba(248,250,252,.94) 0%,rgba(248,250,252,.62) 30%,rgba(248,250,252,.38) 62%,rgba(248,250,252,.72) 100%)}' +
      ':root.dark .pkbg svg,:root[data-theme="dark"] .pkbg svg{filter:brightness(.42) saturate(.8) contrast(1.05)}' +
      ':root.dark .pkbg .pkveil,:root[data-theme="dark"] .pkbg .pkveil{background:linear-gradient(180deg,rgba(11,18,32,.92) 0%,rgba(11,18,32,.6) 32%,rgba(11,18,32,.42) 62%,rgba(11,18,32,.78) 100%)}' +
      '.pkbg.pk-paused *{animation-play-state:paused!important}' +
      /* ambient */
      '.pkbg .pkcloud{animation:pkcloud linear infinite}@keyframes pkcloud{from{transform:translateX(-320px)}to{transform:translateX(1900px)}}' +
      '.pkbg .pkfly{animation:pkfly linear infinite}@keyframes pkfly{from{transform:translateX(-100px)}to{transform:translateX(1800px)}}' +
      '.pkbg .pkflap{transform-box:fill-box;transform-origin:50% 100%;animation:pkflap .5s ease-in-out infinite alternate}@keyframes pkflap{to{transform:scaleY(.4)}}' +
      '.pkbg .pkR{animation:pkR linear infinite}@keyframes pkR{from{transform:translateX(-260px)}to{transform:translateX(1900px)}}' +
      '.pkbg .pkL{animation:pkL linear infinite}@keyframes pkL{from{transform:translateX(1900px)}to{transform:translateX(-260px)}}' +
      '.pkbg .pkRs{animation:pkR linear infinite}' +
      '.pkbg .pkw{transform-box:fill-box;transform-origin:50% 50%}' +
      '.pkbg .pkw1{animation:pkspin .8s linear infinite}@keyframes pkspin{to{transform:rotate(360deg)}}' +
      '.pkbg .pktree{transform-box:fill-box;transform-origin:50% 100%;animation:pktree 7s ease-in-out infinite alternate}@keyframes pktree{from{transform:rotate(-1.4deg)}to{transform:rotate(1.6deg)}}' +
      '.pkbg .pksteam{animation:pksteam 3s ease-out infinite;opacity:0}.pkbg .pksteam.d2{animation-delay:-1.5s}@keyframes pksteam{0%{opacity:0;transform:translateY(0)}30%{opacity:.7}100%{opacity:0;transform:translateY(-30px)}}' +
      /* jam stop-and-go */
      '.pkbg .pkjam{animation:pkjam 8s ease-in-out infinite}@keyframes pkjam{0%,18%{transform:translateX(0)}30%,52%{transform:translateX(16px)}64%,100%{transform:translateX(0)}}' +
      '.pkbg .pkjam.a{animation-duration:9s;animation-delay:-3s}' +
      '.pkbg .pkbl{animation:pkbl 1.6s ease-in-out infinite alternate}@keyframes pkbl{from{opacity:1}to{opacity:.45}}' +
      '.pkbg .pkdash{animation:pkdash 1.1s linear infinite}@keyframes pkdash{to{stroke-dashoffset:-24}}' +
      '.pkbg .pkglow{animation:pkglow 1.3s ease-in-out infinite alternate}@keyframes pkglow{from{opacity:.45}to{opacity:1}}' +
      '.pkbg .pksweat{animation:pksweat 1.4s ease-in infinite}.pkbg .pksweat.d2{animation-delay:-.7s}@keyframes pksweat{0%{opacity:0;transform:translateY(-3px)}30%{opacity:1}100%{opacity:0;transform:translateY(9px)}}' +
      '.pkbg .pkring{animation:pkring .9s ease-in-out infinite alternate}@keyframes pkring{from{opacity:.2}to{opacity:1}}' +
      '.pkbg .pkspk{transform-box:fill-box;transform-origin:50% 50%;animation:pkspk 1.4s ease-in-out infinite}@keyframes pkspk{0%,100%{transform:scale(.3);opacity:.2}50%{transform:scale(1.15);opacity:1}}' +
      '.pkbg .pkpin{transform-box:fill-box;transform-origin:50% 100%}' +
      /* story timeline (percent of loop) */
      '.pkbg .pkstory{animation:pkact var(--pk-d) linear infinite}@keyframes pkact{0%{opacity:0}3%,94%{opacity:1}98%,100%{opacity:0}}' +
      '.pkbg .pkhero{animation:pkhero var(--pk-d) ease-in-out infinite}' +
      '@keyframes pkhero{0%,6%{transform:' + H(360, 792, 1.2) + '}12%,18%{transform:' + H(400, 792, 1.2) + '}24%,30%{transform:' + H(436, 792, 1.2) + '}36%,46%{transform:' + H(462, 792, 1.2) + '}' +
      '70%{transform:' + H(1230, 792, 1.2) + '}80%,98%{transform:' + H(1320, 652, .8) + '}100%{transform:' + H(360, 792, 1.2) + '}}' +
      '.pkbg .pkwhero{animation:pkwh var(--pk-d) ease-in-out infinite}@keyframes pkwh{0%{transform:rotate(0)}36%,46%{transform:rotate(200deg)}70%{transform:rotate(1800deg)}80%,100%{transform:rotate(2300deg)}}' +
      '.pkbg .pkblhero{animation:pkblh var(--pk-d) linear infinite}@keyframes pkblh{0%,44%{opacity:1}48%,100%{opacity:.15}}' +
      '.pkbg .pkstress{animation:pkstress var(--pk-d) linear infinite}@keyframes pkstress{0%,47%{opacity:1}50%,100%{opacity:0}}' +
      '.pkbg .pkhappy{opacity:0;animation:pkhappy var(--pk-d) linear infinite}@keyframes pkhappy{0%,49%{opacity:0}53%,100%{opacity:1}}' +
      '.pkbg .pkclr .pkclrb{animation-duration:var(--pk-d);animation-timing-function:cubic-bezier(.5,0,.8,.6);animation-iteration-count:infinite}' +
      '.pkbg .pkclr.a .pkclrb{animation-name:pkca}.pkbg .pkclr.b .pkclrb{animation-name:pkcb}.pkbg .pkclr.c .pkclrb{animation-name:pkcc}' +
      clr('pkca', 42, 70) + clr('pkcb', 41, 66) + clr('pkcc', 40, 64) +
      '.pkbg .pkwc{animation:pkwc var(--pk-d) linear infinite}@keyframes pkwc{0%,41%{transform:rotate(0)}70%,100%{transform:rotate(1900deg)}}' +
      '.pkbg .pksigR{animation:pksr var(--pk-d) linear infinite}@keyframes pksr{0%,40%{opacity:1}42%,96%{opacity:0}98%,100%{opacity:1}}' +
      '.pkbg .pksigG{opacity:0;animation:pksg var(--pk-d) linear infinite}@keyframes pksg{0%,40%{opacity:0}42%,96%{opacity:1}98%,100%{opacity:0}}' +
      '.pkbg .pkb1{animation:pkb1 var(--pk-d) ease-out infinite}.pkbg .pkb2{animation:pkb2 var(--pk-d) ease-out infinite}.pkbg .pkb3{animation:pkb3 var(--pk-d) ease-out infinite}.pkbg .pkb4{animation:pkb4 var(--pk-d) ease-out infinite}' +
      '.pkbg .pkapp{animation:pkapp var(--pk-d) ease-out infinite}' +
      win('pkb1', 4, 16) + win('pkb2', 12, 24) + win('pkb3', 20, 32) + win('pkb4', 28, 40) + win('pkapp', 41, 54) +
      '.pkbg .pkroute{animation:pkroute var(--pk-d) linear infinite;opacity:0}' + vis('pkroute', 42, 72) +
      '.pkbg .pkpinw{animation:pkpinw var(--pk-d) linear infinite;opacity:0}' + vis('pkpinw', 41, 55) +
      '.pkbg .pkbayvis{animation:pkbay var(--pk-d) linear infinite;opacity:0}' + vis('pkbay', 41, 80) +
      '.pkbg .pkbadge{opacity:0;animation:pkbadge var(--pk-d) ease-out infinite}' +
      '@keyframes pkbadge{0%,81%{opacity:0}84%,95%{opacity:1}98%,100%{opacity:0}}' +
      '.pkbg .pkspw{animation:pkspw var(--pk-d) linear infinite;opacity:0}' + vis('pkspw', 82, 95) +
      '@media(prefers-reduced-motion:reduce){.pkbg *{animation:none!important}' +
      '.pkbg .pkhero{transform:' + H(1320, 652, .8) + '!important}.pkbg .pkstress,.pkbg .pkb1,.pkbg .pkb2,.pkbg .pkb3,.pkbg .pkb4,.pkbg .pkapp,.pkbg .pkclr,.pkbg .pkroute,.pkbg .pkpinw,.pkbg .pkbayvis,.pkbg .pkL,.pkbg .pkR,.pkbg .pkRs,.pkbg .pkcloud,.pkbg .pkfly{display:none}' +
      '.pkbg .pkhappy,.pkbg .pkbadge,.pkbg .pkspw{opacity:1!important}.pkbg .pksigR{opacity:0}.pkbg .pksigG{opacity:1}}';

    return { svg: svg, css: css };
  }

  /* ------------------------------ mount / destroy ------------------------------ */
  var current = null;
  function mount(o) {
    o = o || {};
    if (current) current.destroy();
    var out = build(o), host = null;
    try { host = o.target ? (typeof o.target === 'string' ? document.querySelector(o.target) : o.target) : null; } catch (e) { host = null; }
    var style = document.createElement('style');
    style.setAttribute('data-parkly-bg', '');
    style.textContent = out.css;
    document.head.appendChild(style);
    var el = document.createElement('div');
    el.className = 'pkbg ' + (host ? 'pk-host' : 'pk-fixed');
    el.setAttribute('aria-hidden', 'true');
    el.id = 'parklyBg';
    if (o.opacity != null && !isNaN(o.opacity)) el.style.setProperty('--pk-o', String(o.opacity));
    el.innerHTML = out.svg + '<div class="pkveil"></div>';
    var parent = host || document.body;
    parent.insertBefore(el, parent.firstChild);
    function vc() { el.classList.toggle('pk-paused', document.hidden); }
    document.addEventListener('visibilitychange', vc);
    var handle = {
      el: el,
      destroy: function () {
        try { document.removeEventListener('visibilitychange', vc); } catch (e) {}
        try { el.remove(); } catch (e) {}
        try { style.remove(); } catch (e) {}
        if (current === handle) current = null;
      }
    };
    current = handle;
    return handle;
  }

  export function createDhakaBackground(o) { return mount(o); }
export default { build, createDhakaBackground };
