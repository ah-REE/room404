// Original vector artwork. The floor is baked to a single static texture at load.
const ink = '#512f2c'
const g = (x: number, y: number, s: string, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})">${s}</g>`
const r = (x: number, y: number, w: number, h: number, c: string, rad = 7, stroke = 4) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rad}" fill="${c}" stroke-width="${stroke}"/>`
const e = (x: number, y: number, a: number, b: number, c: string, k = 4) =>
  `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}" stroke-width="${k}"/>`
const p = (d: string, c = 'none', k = 4, s = ink) =>
  `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${k}"/>`
const many = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('')
const text = (x: number, y: number, t: string, size = 25, color = '#fff4ca') =>
  `<text x="${x}" y="${y}" font-weight="900" text-anchor="middle" font-family="Arial,sans-serif" font-size="${size}" stroke="none" fill="${color}">${t}</text>`
export const svg = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><g stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`
const shadow = (x: number, y: number, w: number, h: number) => r(x + 8, y + 12, w, h, '#73392938', 13, 0)
const wood = (x: number, y: number, w: number, h: number, c = '#ce8045') =>
  g(
    x,
    y,
    shadow(0, 0, w, h) +
      r(0, 0, w, h, '#88513c') +
      r(0, -12, w, h - 4, c) +
      p(`M9 -4H${w - 10}M9 3H${w / 2}`, 'none', 3, '#ffdb91'),
  )
const leaves = g(
  0,
  0,
  e(0, 18, 41, 32, '#6c3b3033', 0) +
    r(-25, 0, 50, 43, '#ce623f', 15) +
    e(0, 5, 32, 19, '#9e503b') +
    many(10, (i) =>
      g(
        0,
        0,
        p('M0 0Q-27 -34 1 -54Q26 -37 0 0', ['#519063', '#8bb550', '#34684f'][i % 3], 3, '#314839') +
          p('M0 -4V-39', 'none', 2, '#bcd57c'),
        i * 137,
      ),
    ),
)
const colors = ['#ee7453', '#4d9696', '#e8ac48', '#5082aa', '#ffffdc']
const books = many(3, (i) =>
  g(
    i * 3,
    -i * 8,
    r(0, 0, 43, 28, colors[i], 3, 3) +
      r(4, 19, 37, 6, '#fff6d4', 2, 1) +
      p('M8 7H23', 'none', 3, 'white'),
    i * 9 - 10,
  ),
)
const bag = (c: string) =>
  e(4, 11, 40, 29, '#59302439', 0) +
  r(-13, -54, 27, 17, c) +
  r(-34, -45, 68, 79, c, 22) +
  r(-26, -10, 52, 36, '#ffffff41', 10, 3) +
  p('M-21 0H20M13 1V8M-27 -26Q-5 -44 21 -29', 'none', 3) +
  r(-9, -30, 18, 12, '#ffc76a', 2, 2)
const windowArt =
  r(-12, -9, 221, 108, '#9d6144') +
  r(0, 0, 198, 88, '#a1e4e3') +
  p('M0 61Q9 33 34 56Q63 14 86 49Q118 22 150 51Q193 20 198 46V86H0Z', '#93bc69', 0) +
  p('M98 0V88M0 38H196', 'none', 7, '#fff7cc') +
  r(-17, 86, 231, 16, '#ffeaba') +
  many(2, (i) =>
    g(
      i * 197,
      0,
      p('M-28 -12H27L12 62L25 98H-24Z', '#459b97') +
        p('M-7 -4L-11 80M11 -4L0 52', 'none', 4, '#77c3ad') +
        r(-22, 49, 42, 10, '#ffd065', 4, 2),
    ),
  )
const poster = (c: string) =>
  g(
    0,
    0,
    r(0, 0, 61, 80, '#ffe8b6', 1, 2) +
      r(4, 4, 53, 57, c, 0, 0) +
      e(25, 25, 14, 14, '#ffcc50', 0) +
      p('M4 60L20 34L34 48L42 30L57 60Z', '#314961', 0) +
      p('M9 68H48', 'none', 3) +
      r(19, -5, 22, 11, '#edcc93', 0, 0),
    -5,
  )
function bed(c: string) {
  return (
    shadow(55, 111, 186, 310) +
    r(55, 112, 184, 304, '#955236', 13) +
    r(61, 92, 172, 300, '#fdf1cf', 17) +
    r(76, 107, 141, 74, '#e2c6a9', 20) +
    g(
      73,
      110,
      r(0, 0, 144, 65, '#fff8e2', 18, 3) + p('M10 15L23 22M132 48L114 42', 'none', 3, '#ddbe99'),
      -4,
    ) +
    r(56, 183, 183, 215, c, 13) +
    g(
      61,
      193,
      many(5, (i) => r(i * 37, 0, 9, 201, '#fff6d04d', 0, 0)) +
        many(6, (i) => r(0, 14 + i * 32, 174, 8, '#fff6d04d', 0, 0)) +
        many(4, (i) => p(`M${i * 37 + 20} 0v198`, 'none', 2, '#40263245')),
    ) +
    p('M56 186Q119 202 239 177V220Q123 246 56 225Z', c) +
    p('M62 211Q139 224 231 206', 'none', 5, '#ffffff80') +
    r(52, 382, 189, 24, '#db8c50')
  )
}
function desk(i: number) {
  return g(
    485,
    128,
    wood(0, 0, 260, 89) +
      g(12, 26, books) +
      g(
        80,
        -12,
        r(0, 0, 107, 66, '#3f3a49') +
          r(6, 6, 95, 52, i === 1 ? '#7154b4' : '#69bec5', 3, 2) +
          p('M11 43L42 20L62 40L80 29L97 49', '#fdecac', 0) +
          r(-5, 65, 117, 37, '#8d949b') +
          many(3, (j) => p(`M4 ${73 + j * 7}H100`, 'none', 3, '#3f3a49')),
      ) +
      e(225, 46, 20, 17, '#fcf2d5') +
      e(225, 33, 18, 13, '#884735') +
      p('M244 35q21 6 0 14') +
      g(
        68,
        74,
        shadow(0, 0, 99, 76) +
          r(0, 0, 99, 76, '#835643', 17) +
          r(6, 4, 87, 59, '#ebac65', 14) +
          r(-5, 57, 109, 25, '#ab5c38', 10),
      ),
  )
}
const slippers = many(2, (i) =>
  g(
    i * 30,
    i * 3,
    r(0, 0, 23, 47, '#407b8f', 10, 3) + p('M2 29L11 10L22 29', 'none', 4, '#ffb554'),
    i * 15 - 13,
  ),
)
const shelf =
  wood(0, 0, 105, 150) +
  many(2, (i) =>
    g(
      7,
      i * 65,
      r(0, 2, 91, 59, '#995238', 3, 3) +
        r(3, 5, 85, 51, '#b76b41', 2, 1) +
        r(30, 23, 27, 9, '#ffce79', 3, 2),
    ),
  ) +
  g(19, -16, books)
const wall = (w: number, h = 118) =>
  r(0, 0, w, h, '#df956c', 1) +
  r(1, 10, w - 2, h - 30, '#ffce92', 0, 1) +
  r(0, 0, w, 19, '#784135', 2) +
  r(0, h - 15, w, 15, '#ac6044', 1, 3)
const plaque = (label: string, w = 152) =>
  r(-w / 2, 0, w, 48, '#663c32', 9) +
  r(5 - w / 2, 5, w - 10, 38, '#245f61', 6, 2) +
  text(0, 32, label, 22)
const sofa = (c: string) =>
  shadow(0, 0, 162, 311) +
  r(0, 0, 162, 311, c, 32) +
  many(3, (i) => r(26, 15 + 93 * i, 126, 95, c, 18, 3)) +
  r(-1, 5, 49, 299, c, 22) +
  many(2, (i) => r(6, 270 * i, 157, 42, c, 18)) +
  g(53, 65, r(0, 0, 60, 58, '#eea64f', 13) + p('M14 14L44 44M43 14L14 45', 'none', 3, '#ffdb91'), -12)
const comic = (x: number, y: number, c: string, rot = 0) =>
  g(
    x,
    y,
    shadow(-8, -8, 41, 55) +
      r(0, 0, 41, 55, c, 3, 2) +
      r(4, 5, 33, 33, '#ffefc9', 0, 0) +
      p('M7 32L17 22L24 29L33 20', 'none', 4, c) +
      p('M7 45H26', 'none', 3, '#fff6e4'),
    rot,
  )
const cricket =
  g(
    0,
    0,
    p('M11 39V-10', 'none', 12) +
      p('M11 39V-10', 'none', 6, '#509591') +
      p('M-5 48L11 32L28 48V136Q9 146 -5 136Z', '#ffdb97') +
      p('M0 60H23V89L0 81Z', '#ec6442', 2) +
      p('M3 102V128', 'none', 4, '#f8b864'),
    15,
  ) +
  e(30, 134, 16, 16, '#cb4839') +
  p('M22 122L35 148M26 120L39 146', 'none', 2, '#fff3d2')
const alarm =
  e(0, 10, 25, 11, '#4e263447', 0) +
  p('M-12 5l-7 14M12 5l6 14') +
  e(0, -7, 23, 23, '#f86238') +
  e(0, -7, 17, 17, '#fff1bd', 2) +
  p('M-10 -2L0 -7L-4 -19', 'none', 3) +
  p('M-28 -18Q-26 -39 -7 -31ZM28 -18Q26 -39 7 -31Z', '#ef5732', 3)
const notes = (x: number, y: number, w: number) =>
  g(
    x,
    y,
    r(0, 0, w, 62, '#ae623b', 4) +
      r(5, 5, w - 10, 52, '#d99454', 3, 2) +
      many(4, (j) =>
        g(
          10 + (j * (w - 14)) / 4,
          10,
          r(0, 0, w / 5, 40, ['#fff1b9', '#fed38a', '#ccf2df', '#fff2cb'][j], 1, 1) +
            e(w / 10, 3, 3, 3, '#d35135', 1) +
            many(3, (k) => p(`M4 ${13 + k * 7}h${w / 5 - 9}`, 'none', 2, '#85533f')),
          [-4, 7, 0, 6][j],
        ),
      ),
  )
const smallPlant = `<g transform="scale(.52)">${leaves}</g>`
const pot = g(
  0,
  0,
  r(0, 0, 30, 34, '#53848b', 6, 3) +
    p('M5 4l-6 -27M16 4v-24M23 4l9 -29', 'none', 5) +
    p('M5 4l-6 -27M16 4v-24M23 4l9 -29', 'none', 2, '#ffb746'),
)
function bedroomDetails(i: number) {
  if (i === 0)
    return (
      g(298, 155, alarm) +
      g(
        535,
        145,
        p('M-30 8L-10 -23L-23 -54', 'none', 7) +
          e(-30, 6, 16, 5, '#204c56', 3) +
          p('M-34 -59L-13 -60L0 -34L-43 -35Z', '#4f9895', 3) +
          e(-21, -34, 20, 5, '#fff5a6', 2),
      ) +
      g(742, 342, smallPlant) +
      comic(79, 259, '#cf412b', -14) +
      comic(105, 260, '#4c95b8', 10) +
      g(
        553,
        33,
        r(0, 0, 54, 60, '#fff5d2', 2, 2) +
          r(0, 0, 54, 15, '#db4b37', 2, 2) +
          text(27, 49, '22', 30, ink),
        5,
      ) +
      notes(551, 611, 168)
    )
  if (i === 1)
    return (
      g(
        141,
        288,
        r(-54, -24, 108, 54, '#293142', 12) +
          r(-36, -22, 72, 50, '#486687', 3, 3) +
          p('M-28 14L-5 -13L28 14Z', '#92e5e1', 0) +
          p('M-42 -7V5M-48 -1h12', 'none', 3, '#ffdc69') +
          e(43, -6, 5, 5, '#fe5f67', 2) +
          e(44, 9, 4, 4, '#64bb8d', 2),
        12,
      ) +
      g(275, 150, books) +
      g(700, 342, r(0, 0, 39, 25, '#423b51', 2, 3) + e(20, 13, 9, 9, '#6fbcdc', 2)) +
      g(
        670,
        147,
        p('M0 -11Q14 -62 62 -47Q94 -31 79 45L59 105', 'none', 4) +
          r(49, 87, 25, 39, '#36404d', 11, 3) +
          p('M61 89V102', 'none', 4, '#58d8ef'),
      ) +
      g(
        565,
        116,
        r(5, 6, 97, 53, '#31294f', 3, 2) +
          many(7, (j) => e(13 + j * 12, 11 + ((j * 23) % 38), 2, 2, '#b2c8fd', 0)) +
          p('M52 12L40 45L53 40L65 46Z', '#54effa', 2) +
          p('M49 43L53 56L58 42Z', '#ff6146', 1),
      ) +
      g(
        30,
        43,
        p('M0 0Q110 63 249 5', 'none', 3) +
          many(9, (j) =>
            e(
              18 + j * 27,
              14 + 27 * Math.sin(j * 0.36),
              5,
              8,
              ['#ffde73', '#6be2c2', '#ff7967'][j % 3],
              2,
            ),
          ),
      ) +
      g(597, 634, r(-60, -20, 120, 40, '#663837', 4, 3) + text(0, 7, 'NO LAG', 20, '#ffeb91'))
    )
  return (
    g(717, 385, cricket) +
    g(274, 151, books) +
    g(
      289,
      127,
      p('M-12 -12H24Q24 13 7 15V24H17V31H-4V24H4V15Q-12 10 -12 -12Z', '#ffcc4a', 3) +
        p('M-13 -6Q-29 -10 -9 7M25 -6Q39 -10 21 7', 'none', 3),
    ) +
    g(
      82,
      286,
      p('M0 0L28 -18Q44 3 60 -18L94 0L79 26L68 19V76H23V17L10 24Z', '#367cbd') + text(45, 48, '07', 26),
      -9,
    ) +
    g(681, 650, p('M0 0H42V-48H0Z', '#f6d980', 2) + text(21, -16, '1', 26, ink), -6)
  )
}
export function floor() {
  const blankets = ['#358e90', '#526cab', '#df654a']
  let out = `<defs><pattern id="tile" width="110" height="110" patternUnits="userSpaceOnUse"><rect width="110" height="110" fill="#eed1a1" stroke="#d5aa7a" stroke-width="2"/><path d="M3 106V3H106" fill="none" stroke="#f8dfb9" stroke-width="3"/><path d="M0 9L9 0M101 110L110 101" stroke="#ba8159" stroke-width="3"/></pattern><pattern id="bath" width="62" height="62" patternUnits="userSpaceOnUse"><rect width="62" height="62" fill="#96c8c6" stroke="#e2ece1" stroke-width="4"/></pattern></defs>`
  out +=
    r(0, 0, 2400, 1450, 'url(#tile)', 0, 0) +
    r(0, 890, 800, 560, 'url(#bath)', 0, 0) +
    r(0, 675, 2400, 207, '#c6703c22', 0, 0) +
    `<defs><linearGradient id="sunbeam" x1="0" y1="0" x2=".3" y2="1"><stop stop-color="#fff9ac" stop-opacity=".86"/><stop offset="1" stop-color="#ffeb8a" stop-opacity=".08"/></linearGradient>
    <radialGradient id="light"><stop stop-color="#ffc55a" stop-opacity="0"/><stop offset="1" stop-color="#b34424" stop-opacity=".13"/></radialGradient></defs>`
  for (let i = 0; i < 3; i++) {
    out += g(
      i * 800,
      0,
      wall(800, 155) +
        g(302, 30, windowArt) +
        g(149, 36, poster(blankets[i])) +
        g(636, 24, poster(colors[i])) +
        p('M277 143H518L770 514L495 597Z', 'url(#sunbeam)', 0) +
        p('M284 143L534 585M392 146L649 548M277 348L589 280', 'none', 10, '#ab672c22') +
        p('M570 241L705 410H773L732 193L571 198Z M188 399L255 468L290 432L206 176Z', '#82362c1a', 0) +
        bed(blankets[i]) +
        desk(i) +
        g(650, 370, shelf) +
        g(212, 458, bag(blankets[i])) +
        g(107, 526, leaves) +
        wood(263, 143, 70, 68) +
        g(489, 433, slippers, 23) +
        g(
          346,
          540,
          r(0, 0, 116, 47, '#ba7150', 4, 2) + many(7, (j) => r(6 + j * 16, 4, 5, 38, '#f4bc77', 0, 0)),
        ) +
        g(0, 599, wall(308, 84) + g(492, 0, wall(308, 84)) + g(202, 25, plaque(`ROOM ${404 + i}`))) +
        g(
          0,
          869,
          wall(308, 124) +
            g(492, 0, wall(308, 124)) +
            g(168, 42, plaque(['WASHROOM', 'COMMON ROOM', 'WARDEN'][i], 217)) +
            (i === 1 ? notes(526, 43, 218) : g(568, 26, poster(colors[2 - i]))),
        ) +
        bedroomDetails(i) +
        p('M12 684H308L338 707H38ZM492 684H795V707H521Z', '#702c2e21', 0) +
        many(3, (j) => g(514 + 83 * j, 817, p('M-13 -9L0 0L-13 9', 'none', 5, '#ae6c3e55'))) +
        (i ? r(-16, 0, 32, 603, '#854733', 0) + r(-16, 870, 32, 580, '#854733', 0) : ''),
    )
  }
  out +=
    g(98, 703, leaves) +
    g(
      1520,
      690,
      r(-31, -9, 62, 50, '#a95736') +
        e(0, 5, 12, 14, '#ffde77') +
        p('M-25 20Q-16 17 -17 0Q0 -30 18 0Q16 16 25 20Z', '#ffba35'),
    ) +
    g(
      2321,
      702,
      r(-25, 0, 92, 150, '#bb7746') + many(4, (i) => r(-23 + i * 24, 0, 10, 150, '#845342', 0, 0)),
    ) +
    g(2290, 625, plaque('EXIT  ➜', 133)) +
    many(3, (i) =>
      g(
        49,
        1004 + i * 111,
        wood(0, 0, 112, 104, '#f9eccb') +
          e(56, 44, 44, 39, '#d5e4d7') +
          e(61, 45, 8, 7, '#456572') +
          r(0, 33, 37, 16, '#9dadb4'),
      ),
    ) +
    g(
      581,
      1006,
      r(0, 0, 194, 219, '#579ba6') +
        many(2, (i) =>
          g(
            95 * i,
            0,
            r(1, 1, 92, 216, '#e2ebe2') +
              r(10, 12, 72, 160, '#93babc') +
              e(45, 75, 26, 40, '#fef7dc') +
              r(-2, 173, 99, 45, '#5c9b9c'),
          ),
        ),
    ) +
    g(
      624,
      1330,
      r(-37, -27, 77, 65, '#327fc0', 15) + e(0, -22, 39, 23, '#8ddbea') + p('M-39 -22Q-28 43 39 -22'),
    ) +
    g(
      868,
      1018,
      r(0, 0, 650, 370, '#ad5740', 20) +
        r(15, 15, 620, 340, '#cf7752', 18, 3) +
        r(30, 30, 590, 310, 'none', 16, 4) +
        many(15, (i) => g(42 + i * 39, 47, p('M0 0l9 -9l9 9l-9 9Z', '#f7c774', 2))),
    ) +
    g(850, 1028, sofa('#398986')) +
    g(1548, 1334, `<g transform="scale(.6 1)">${sofa('#e7a341')}</g>`, 180) +
    g(1084, 1345, leaves) +
    g(
      1151,
      1210,
      wood(0, 0, 175, 175) +
        r(10, 0, 155, 155, '#ffde93') +
        r(30, 20, 115, 115, 'none', 1, 3) +
        e(87, 77, 21, 21, '#df643e') +
        many(4, (i) => e(21 + (i % 2) * 132, 11 + Math.floor(i / 2) * 132, 9, 9, ink)) +
        many(7, (i) => e(57 + i * 12, 40 + ((i * 39) % 76), 6, 6, i % 2 ? ink : 'white', 2)),
    ) +
    g(1660, 1010, shelf) +
    g(
      1662,
      1264,
      wood(0, 0, 133, 112) +
        r(5, 0, 123, 77, '#784339') +
        g(23, 23, books) +
        g(74, 32, slippers) +
        r(9, 59, 115, 36, '#ffdda3') +
        text(67, 85, 'LOST', 20, ink),
    ) +
    g(
      700,
      888,
      p('M-59 20H66', 'none', 8) +
        r(-45, 13, 49, 87, '#e55f46', 3, 3) +
        r(14, 13, 35, 71, '#579b99', 3, 3) +
        p('M-42 83H0M17 68H45', 'none', 5, '#fff6ba'),
    ) +
    g(
      130,
      1074,
      r(0, 0, 97, 122, '#276a72', 17, 0) + many(4, (i) => r(5, 9 + i * 29, 86, 6, '#e2efdd', 1, 0)),
      -5,
    ) +
    g(2282, 935, e(0, 0, 37, 37, '#944537') + e(0, 0, 30, 30, '#fff3cc', 3) + p('M-15 7H0V-22')) +
    g(1720, 1182, p('M-24 -12H23V18H-24Z', '#f9cc6e', 3) + p('M-24 -12L0 4L23 -12', 'none', 2), 14) +
    g(887, 1221, books, -7) +
    g(936, 1243, r(0, 0, 33, 53, '#416073', 4, 2) + r(4, 5, 25, 37, '#8fd2d2', 1, 1), -15) +
    g(
      1256,
      1267,
      e(0, 20, 34, 34, 'none', 2) +
        many(8, (i) => g(0, 20, p('M-5 -15L0 -34L5 -15Z', '#bb4b2e', 1), i * 45)),
    ) +
    g(
      2114,
      1141,
      wood(0, 0, 205, 122) +
        g(18, 30, books) +
        g(
          138,
          25,
          r(0, 0, 41, 60, '#fff4d9', 1, 2) + many(5, (i) => p(`M5 ${10 + i * 8}h29`, 'none', 2)),
          12,
        ),
    ) +
    g(2280, 1340, leaves) +
    g(2270, 1122, pot) +
    g(1630, 951, smallPlant) +
    r(0, 0, 33, 1450, '#764037', 0) +
    r(2367, 0, 33, 688, '#764037', 0) +
    r(2367, 868, 33, 585, '#764037', 0) +
    r(0, 1415, 2400, 35, '#764037', 0) +
    r(0, 0, 2400, 1450, 'url(#light)', 0, 0)
  return svg(2400, 1450, out)
}
export function person(i: number, step = 0, back = false) {
  const c = ['#ffbb29', '#528fe6', '#6fc5a6', '#ff6b32', '#eb4146', '#d9ab77'][i],
    skin = i === 3 ? '#a45b3a' : '#d9915c',
    hair = '#32242d'
  return svg(
    120,
    168,
    g(
      60,
      0,
      many(2, (j) =>
        g(
          j ? 1 : -43,
          step === (j ? 1 : -1) ? -14 : 0,
          r(6, 118, 30, 34, '#38405c', 9) +
            r(3, 141, 36, 21, i === 0 ? '#df5442' : '#faf2de', 9) +
            p('M9 153H34', 'none', 4, '#fff4dc'),
        ),
      ) +
        r(-44, 80, 88, 50, '#2b797e', 19) +
        many(2, (j) =>
          g(j ? 26 : -48, step * (j ? -7 : 7), r(0, 96, 22, 34, skin, 11) + r(-2, 87, 26, 25, c, 9)),
        ) +
        r(-32, 82, 64, 52, c, 14) +
        p('M-26 124Q-5 134 28 123', 'none', 5, '#71333455') +
        (i === 0
          ? p('M-22 90v23M22 90v23', 'none', 9, '#386468') +
            p('M-2 99l-7 12h8l-3 11l12 -16h-7l6 -7Z', '#fff4bf', 1)
          : i === 2
            ? p('M-26 107h52M-26 119h52', 'none', 5, '#e2ffde')
            : text(0, 122, i === 3 ? '07' : i === 1 ? 'GG' : '★', 20)) +
        (back && i === 0
          ? r(-35, 82, 70, 59, '#328b84', 12) +
            r(-28, 108, 56, 27, '#4dac9a', 7) +
            p('M-23 116H23M18 117V122', 'none', 3)
          : '') +
        e(0, 50, 49, 44, hair) +
        e(-43, 68, 11, 13, skin) +
        e(43, 68, 11, 13, skin) +
        r(-43, 23, 86, 73, back ? hair : skin, 33) +
        p(
          'M-42 65Q-55 54 -49 36L-55 23L-38 24Q-41 5 -13 14L4 3L10 12Q44 1 44 27Q55 34 44 64L35 50L28 37Q14 53 -12 48L-2 36Q-14 47 -33 48Z',
          hair,
          4,
          '#241923',
        ) +
        p('M-34 30Q-21 18 -13 24M8 20L21 19', 'none', 5, '#60404a') +
        (back
          ? p('M-32 70Q-20 82 -3 78L-8 84L14 75L28 74', 'none', 4, '#563443')
          : many(2, (j) =>
              g(
                j ? 18 : -18,
                0,
                (i === 2
                  ? p('M-6 67q6 4 12 0')
                  : e(0, 66, 5, 8, '#231c27', 1) + e(1, 63, 2, 2, 'white', 0)) +
                  e(j ? 6 : -6, 77, 8, 4, '#f27962', 0),
              ),
            ) +
            p('M-5 81q6 5 12 -1', 'none', 3) +
            (i === 1 || i === 5
              ? r(-37, 54, 32, 23, 'none', 8) + r(5, 54, 32, 23, 'none', 8) + p('M-5 63H5')
              : '')) +
        (i === 1
          ? p('M-49 60Q-55 5 0 6Q55 5 49 60', 'none', 7, '#46c9da') +
            r(-57, 49, 16, 31, '#4bd3ec') +
            r(41, 49, 16, 31, '#4bd3ec')
          : i === 2
            ? r(-39, 21, 78, 23, '#429687', 11) + text(0, 40, 'z z z', 19)
            : i === 3
              ? r(-47, 30, 94, 14, '#f9edce')
              : i === 4
                ? p('M-46 31Q-37 -8 13 6Q43 8 47 37L-54 39Z', c) + r(-54, 32, 84, 11, '#a93438')
                : i === 5 && !back
                  ? p('M0 76Q-9 71 -20 84Q0 90 0 81Q5 91 20 84Q12 72 0 76', hair)
                  : ''),
    ),
  )
}
export const icons: Record<string, string> = {
  Charger:
    p('M20 43Q14 56 32 56T52 42V20', 'none', 6) +
    r(8, 16, 27, 29, '#fff7dd') +
    p('M14 15V6M28 15V6') +
    r(46, 9, 12, 16, '#fff7dd', 3) +
    p('M24 20L16 31H22L20 39L29 26H23Z', '#e8792b', 1),
  Headphones:
    p('M9 42V30C9 -3 55 -3 55 30V42', 'none', 9) +
    p('M9 39V30C9 0 55 0 55 30V39', 'none', 4, '#97baff') +
    r(5, 29, 17, 26, '#4e90da') +
    r(42, 29, 17, 26, '#4e90da'),
  Sneakers:
    p('M7 26L15 16Q18 25 29 22L41 34L58 39Q64 52 51 52H8Z', '#ff643d') +
    p('M8 43H59L57 51H8Z', '#fff5da', 3) +
    p('M30 26L25 31M36 31L31 36', 'none', 4, 'white'),
  Bottle:
    r(24, 4, 16, 13, '#f19436', 4) +
    r(17, 16, 30, 43, '#5bd4dd', 11) +
    r(17, 29, 30, 18, '#fff9d4', 2, 3) +
    p('M26 21V26', 'none', 4, 'white'),
  Notebook: g(
    8,
    10,
    r(2, 1, 41, 49, '#ffeac1', 4) +
      r(2, -3, 42, 47, '#ed6143', 4) +
      r(13, 7, 22, 13, '#ffdf91', 2, 2) +
      many(4, (i) => p(`M-2 ${i * 9 + 6}h9`)),
    -8,
  ),
  'ID card':
    p('M18 3L32 26L47 3', 'none', 7, '#367dc5') +
    r(10, 20, 45, 36, '#fffcda') +
    e(23, 33, 5, 5, '#3887ac', 2) +
    p('M16 46Q22 33 30 46Z', '#3887ac', 2) +
    p('M36 34H48M36 43H46', 'none', 3),
  'Power bank': r(14, 9, 36, 48, '#4ca88e') + p('M24 17H39M36 24L26 36H34L29 46', 'none', 4, '#fff5c2'),
  'Lost keys':
    e(23, 22, 14, 14, '#ffc84e') +
    p('M32 32L53 53M46 46L54 38', 'none', 11) +
    p('M32 32L53 53M46 46L54 38', 'none', 5, '#ffc84e'),
}
export const icon = (id: string) => svg(64, 64, icons[id] || '')
