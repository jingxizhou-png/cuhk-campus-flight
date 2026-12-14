// Hand-framed entrances to places off the continuous camera loop.
// Each row stores a map pin and an aircraft position in local metres.
import {roadSights} from './strip10.js';
import { places } from './places.js';
export const approaches = [
  [8, -470, 142, -340],
  [11, -119, 197, -450],
  [13, -280, 193, -427],
  [12, 170, 51, -703],
  [9, 699, 151, 47],
  [10, 654, 148, 187],
  [7, 633, 137, 711],
  [14, 124, 130, 1],
  [41, 512, 34, 396],
  [42,565,91,391],[43,743,86,380],[44,618,96,707],[45,-238,172,-22],[46,-92,184,92],
  [48,190,133,237],[49,357,136,202],[53,875,78,441],
  [54,858,64,320],[55,317,107,677],[56,188,99,489],[57,321,90,548],
].map(([pin, x, y, z]) => {
  const [name, , a, c] = places[pin];
  return {
    pin,
    cn: name.split(' · ')[0],
    speed: pin === 12 ? 6 : 9,
    pose: [x, y, z, Math.atan2(a - x, z - c)],
  };
}).concat(roadSights);
