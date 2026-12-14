// Metres (east, elevation, south). The camera and its gaze are separate
// periodic cubic B-splines so that position, velocity and acceleration agree
// at every join, including the final return to the Mall.
const path = [
  // Lens position        subject centre      vertical FOV
  [262, 188, 22, 91, 103, 1, 39],
  [207, 161, 2, 56, 105, 1, 39],
  [152, 150, -3, 27, 106, 1, 38],
  [119, 157, 5, 12, 111, 1, 36],
  [99, 182, 42, 4, 114, -3, 39],
  [55, 209, 58, -10, 118, -39, 43],
  [19, 230, 17, -38, 136, -106, 43],
  [-14, 232, -50, -43, 147, -155, 41],
  [-47, 218, -98, -9, 148, -167, 40],
  [-38, 216, -164, 31, 165, -154, 39],
  [40, 224, -214, 140, 138, -165, 43],
  [130, 239, -219, 243, 138, -174, 43],
  [225, 229, -198, 334, 148, -169, 42],
  [302, 246, -152, 357, 146, -168, 45],
  [348, 246, -220, 421, 145, -167, 39],
  [423, 246, -262, 449, 136, -171, 47],
  [518, 226, -237, 448, 153, -168, 43],
  [598, 242, -155, 391, 164, -136, 41],
  [597, 220, -104, 365, 131, -17, 41],
  [583, 198, -46, 463, 93, 44, 44],
  [610, 172, 30, 534, 75, 101, 42],
  [631, 154, 120, 503, 57, 154, 43],
  [630, 140, 206, 479, 33, 260, 43],
  [615, 124, 313, 480, 15, 368, 43],
  [588, 94, 406, 487, 7, 393, 41],
  [554, 74, 466, 470, 8, 381, 39],
  [491, 72, 490, 453, 13, 364, 38],
  [425, 96, 486, 395, 19, 342, 40],
  [346, 116, 470, 292, 30, 377, 42],
  [290, 123, 434, 206, 39, 410, 40],
  [277, 159, 372, 172, 62, 246, 44],
  [298, 220, 307, 133, 134, 4, 46],
  [332, 269, 235, 136, 144, -42, 46],
  [364, 262, 160, 178, 108, -9, 41],
  [354, 240, 99, 157, 105, 0, 40],
  [319, 216, 55, 130, 107, 1, 40],
];
export const step = 6.5;
export const duration = path.length * step;
// Every chapter has an entry point and can be selected independently.
export const chapters = [
  [0, '百萬大道', 'The University Mall', 0],
  [2.25, '大學圖書館', 'University Library', 1],
  [6.18, '聯合書院', 'United College', 3],
  [8.7, '聯合水塔', 'The Lady Tower', 19],
  [10.1, '山城校園', 'The Hillside Campus', -1],
  [12.15, '圓形廣場', 'New Asia Amphitheatre', 22],
  [14.03, '新亞書院', 'New Asia College', 4],
  [16.55, '新亞水塔', 'The Gentleman Tower', 20],
  [18, '科學館', 'University Science Centre', 2],
  [19.55, '晨興與善衡', 'Morningside & S.H. Ho Colleges', 10],
  [22, '崇基學院', 'Chung Chi College', 6],
  [23.6, '未圓湖', 'Lake Ad Excellentiam', 5],
  [26.72, '牟路思怡圖書館', 'Elisabeth Luce Moore Library', 37],
  [28.45, '崇基禮拜堂', 'Chung Chi College Chapel', 36],
  [30.7, '中央校園', 'Central Campus', -1],
].map(([t, cn, en, pin]) => ({ t: t * step, cn, en, pin }));
export function sample(time) {
  const u = (((time % duration) + duration) % duration) / step;
  const i = Math.floor(u),
    f = u - i,
    g = 1 - f,
    n = path.length;
  const a = path[(i + n - 1) % n],
    b = path[i % n],
    c = path[(i + 1) % n],
    d = path[(i + 2) % n];
  const l = g * g * g,
    r = f * f * f,
    p = 4 - 6 * f * f + 3 * r,
    q = 4 - 6 * g * g + 3 * l;
  return a.map((v, k) => (v * l + b[k] * p + c[k] * q + d[k] * r) / 6);
}
