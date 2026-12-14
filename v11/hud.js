import { rings, clock } from './league.js';
import * as T from 'three';
import { clamp } from './world.js';
import { $ } from './ui.js';
const cyan = '#60e0ff',
  red = '#ff6554',
  gold = '#ffbc47',
  white = '#fffef2',
  dark = '#08121adb',
  teams = [cyan, red],
  pi = Math.PI;
const v = new T.Vector3(),
  marker = new T.Vector3();
export function createHUD(world, camera, actors) {
  const canvas = $('hud'),
    g = canvas.getContext('2d'),
    p = actors[0];
  let w, h, cx, cy;
  function size() {
    const d = Math.min(2, devicePixelRatio),
      scale = clamp(Math.min(innerWidth / 1260, innerHeight / 765), 0.73, 1.72);
    w = innerWidth / scale;
    h = innerHeight / scale;
    cx = w / 2;
    cy = h / 2;
    canvas.width = innerWidth * d;
    canvas.height = innerHeight * d;
    g.setTransform(d * scale, 0, 0, d * scale, 0, 0);
    g.textBaseline = 'middle';
  }
  size();
  addEventListener('resize', size);
  const text = (t, x, y, sz, c = white, align = 'center', weight = 700, face = 'Arial') => {
    g.font = weight + ' ' + sz + 'px ' + face;
    g.fillStyle = c;
    g.textAlign = align;
    g.fillText(t, x, y);
  };
  const rect = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  function line(x, y, X, Y, c, width = 1) {
    g.strokeStyle = c;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(X, Y);
    g.stroke();
  }
  function circle(x, y, r, c, width = 1, fill = false) {
    g.beginPath();
    g.arc(x, y, r, 0, pi * 2);
    if (fill) {
      g.fillStyle = c;
      g.fill();
    } else {
      g.strokeStyle = c;
      g.lineWidth = width;
      g.stroke();
    }
  }
  function poly(a, c) {
    g.beginPath();
    g.moveTo(a[0], a[1]);
    for (let i = 2; i < a.length; i += 2) g.lineTo(a[i], a[i + 1]);
    g.closePath();
    g.fillStyle = c;
    g.fill();
  }
  const arrow = (x, y, s, c) =>
    poly([x, y - s, x + s * 0.72, y + s * 0.68, x, y + s * 0.4, x - s * 0.72, y + s * 0.68], c);
  const map = document.createElement('canvas');
  map.width = 512;
  map.height = 512;
  const ctx = map.getContext('2d');
  ctx.translate(256, 256);
  ctx.scale(5, 5);
  ctx.fillStyle = '#40555a70';
  ctx.fillRect(-42, -46, 84, 86);
  ctx.fillStyle = '#78949d4f';
  ctx.fillRect(-42, -46, 84, 41.4);
  ctx.fillStyle = '#cedede22';
  ctx.fillRect(-7.7, 1.6, 15.4, 38.4);
  ctx.fillStyle = '#c4e9f455';
  for (const b of world.blocks) {
    if (
      b.z > 40 ||
      b.x > 42 ||
      b.X < -42 ||
      b.Z < -46 ||
      b.y < -0.01 ||
      b.y > 4.21 ||
      b.Y - b.y < 0.4 ||
      b.X - b.x > 41
    )
      continue;
    ctx.fillRect(b.x, b.z, b.X - b.x, b.Z - b.z);
  }
  for (let i = -40; i <= 40; i += 10) {
    ctx.fillStyle = '#b8d0dd1e';
    ctx.fillRect(i, -46, 0.15, 86);
    ctx.fillRect(-42, i, 84, 0.15);
  }
  function radar(time, s) {
    g.save();
    g.translate(108, 107);
    circle(0, 0, 77, '#05121add', 1, true);
    circle(0, 0, 78, '#dfe8e6a0', 1.3);
    g.save();
    g.beginPath();
    g.arc(0, 0, 75, 0, pi * 2);
    g.clip();
    g.save();
    g.rotate(p.yaw);
    g.scale(2.52, 2.52);
    g.translate(-p.pos.x, -p.pos.z);
    g.drawImage(map, -51.2, -51.2, 102.4, 102.4);
    if (s.zone) {
      const z = rings[s.zoneIndex],
        c = teams[s.owner] || gold;
      circle(z.x, z.z, z.r, c + '42', 1, true);
      circle(z.x, z.z, z.r, c, 0.7);
    }
    g.restore();
    poly([0, 0, -60, -75, 60, -75], '#fff8de12');
    circle(0, 0, 38, '#ebffff40');
    line(-75, 0, 75, 0, '#ebffff38');
    line(0, -75, 0, 75, '#ebffff38');
    for (let b of actors) {
      if (!b.alive || b === p || (b.team && time - b.fireTime > 1.65)) continue;
      const dx = b.pos.x - p.pos.x,
        dz = b.pos.z - p.pos.z,
        k = Math.min(2.52, 68 / (Math.hypot(dx, dz) || 1));
      g.save();
      g.rotate(p.yaw);
      g.translate(dx * k, dz * k);
      g.rotate(-b.yaw);
      if (b.team) {
        circle(0, 0, 4.4, red, 1, true);
        circle(0, 0, 6 + (time - b.fireTime) * 5, '#ff493c9f', 1.7);
      } else arrow(0, 0, 6.4, cyan);
      g.restore();
    }
    arrow(0, 0, 10, dark);
    arrow(0, 0, 8, white);
    g.restore();
    for (let a = 0; a < 24; a++) {
      g.save();
      g.rotate((a * pi) / 12 + p.yaw);
      line(0, -76, 0, a % 6 === 0 ? -68 : -73, a % 6 === 0 ? white : '#d5ebf380', 1.5);
      g.restore();
    }
    // On the real east–west axis of the Mall, +x is north and +z is east.
    for (let i = 0; i < 4; i++) {
      const a = p.yaw + (i * pi) / 2;
      text('NESW'[i], Math.cos(a) * 63, Math.sin(a) * 63, i === 0 ? 12 : 10, i === 0 ? gold : '#d6e7ebba');
    }
    const name =
      p.pos.z < -27.5
        ? 'UNIVERSITY LIBRARY'
        : p.pos.z < -4
          ? 'BEACON PLAZA'
          : p.pos.z < 2
            ? 'BEACON STEPS'
            : p.pos.z > 32 && p.pos.x > 16
              ? 'SUI LOONG PAO'
              : p.pos.z > 32 && p.pos.x < -16
                ? 'ART MUSEUM'
                : Math.abs(p.pos.x) > 17
                  ? 'CENTRAL CAMPUS'
                  : 'UNIVERSITY MALL';
    rect(-74, 87, 148, 22, '#0b1623be');
    text(name, 0, 99, 11, white);
    g.restore();
  }
  function markers() {
    for (const b of actors) {
      if (b === p || !b.alive) continue;
      const dist = camera.position.distanceTo(b.pos);
      if (dist > 50 || dist < 1.2) continue;
      v.copy(b.pos);
      v.y += 2.07 - 0.48 * b.crouch + dist * 0.004;
      v.project(camera);
      if (v.z > 1 || v.z < 0 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
      marker.copy(b.pos);
      marker.y += 1.61 - 0.48 * b.crouch;
      if (!world.canSee(camera.position, marker)) continue;
      const x = cx * (1 + v.x),
        y = cy * (1 - v.y);
      g.save();
      g.translate(x, y);
      g.shadowColor = '#07131a';
      g.shadowBlur = 3;
      if (b.team) {
        poly([-6, -6, 0, -3, 6, -6, 6, -2, 0, 2, -6, -2], red);
        if (b.health < 100) {
          rect(-14, -12, 28, 3, dark);
          rect(-14, -12, 0.28 * b.health, 3, red);
        }
      } else {
        poly([-5, -4, 0, -9, 5, -4, 0, 1], cyan);
        if (dist < 29) text(b.name, 0, -18, 11, cyan);
      }
      g.restore();
    }
  }
  function scoreboard(s) {
    const x = cx - 251,
      y = cy - 213;
    rect(x, y, 502, 426, '#08141cf5');
    rect(x, y, 502, 3, gold);
    text(s.zone ? '轮换占点' : '团队对战', x + 25, y + 36, 19, white, 'left', 900);
    text('目标 ' + s.limit + ' 分　 ·　' + clock(s.time), x + 472, y + 36, 12, gold, 'right');
    for (let j = 0; j < 2; j++) {
      let yy = y + 76 + j * 174;
      rect(x + 16, yy - 15, 470, 28, j ? '#532f30' : '#174357');
      text((j ? 'RED' : 'BLUE') + '   /   ' + s.score[j], x + 30, yy, 14, teams[j], 'left');
      ['淘汰', '出局', s.zone ? '占点 / 秒' : 'K/D'].forEach((l, i) => text(l, x + 309 + i * 70, yy, 12));
      const roster = actors
        .filter((a) => a.team === j)
        .sort((a, b) => (s.zone ? b.hold - a.hold : 0) || b.kills - a.kills);
      for (const a of roster) {
        yy += 34;
        text(a.name, x + 30, yy, 14, a.player ? gold : white, 'left');
        [
          a.kills,
          a.deaths,
          s.zone ? a.hold.toFixed(1) : (a.kills / Math.max(a.deaths, 1)).toFixed(2),
        ].forEach((n, i) => text(n, x + 309 + i * 70, yy, 14));
      }
    }
  }
  function pointHUD(s) {
    const z = rings[s.zoneIndex],
      dx = z.x - p.pos.x,
      dz = z.z - p.pos.z,
      d = Math.hypot(dx, dz);
    const col = teams[s.owner] || gold;
    const state =
      s.owner === -1 ? '未占领' : s.owner === -2 ? '争夺中' : s.owner === 0 ? '蓝队占领' : '红队占领';
    const yaw = p.yaw + Math.atan2(dx, -dz);
    g.save();
    g.translate(cx, w < 750 ? 81 : 88);
    if (w < 750) g.scale(0.79, 0.79);
    rect(-124, -15, 248, 31, dark);
    rect(-124, -15, 3, 31, col);
    text(z.id + '  ' + z.title, -109, 1, 13, white, 'left');
    text(state, 0, 1, 13, col);
    text('换区 ' + Math.max(1, Math.ceil(s.swapAt - s.time)) + 's', 110, 1, 12, white, 'right');
    rect(-124, 16, (248 * (s.swapAt - s.time)) / 25, 2, col);
    if (s.inside) {
      rect(-60, 24, 120, 21, dark);
      text(s.owner === 0 ? '占点中　+1 / 秒' : s.blue + ' 蓝　·　' + s.red + ' 红', 0, 35, 12, col);
    } else if (p.alive) {
      const a = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      const x = Math.sin(a) * Math.min(154, cx * 0.36);
      g.save();
      g.translate(x, 42);
      g.rotate(a);
      arrow(0, 0, 11, '#121921df');
      arrow(0, 0, 8, col);
      g.restore();
      g.shadowBlur = 4;
      g.shadowColor = '#001014';
      text(z.id + ' · ' + Math.round(d) + ' m', x, 62, 13, white);
    }
    g.restore();
  }
  function draw(s) {
    const { time, score, ads, reload, ammo, reserve, feed } = s;
    g.clearRect(0, 0, w, h);
    markers();
    g.save();
    if (w < 750) g.scale(0.66, 0.66);
    radar(time, s);
    g.restore();
    g.save();
    g.translate(cx, 40);
    if (w < 750) g.scale(0.75, 0.75);
    poly([-116, -18, 116, -18, 107, 19, -107, 19], dark);
    for (let i = 0; i < 2; i++) {
      const x = (2 * i - 1) * 74,
        c = teams[i];
      rect(x - 33, 17, 66, 3, i ? '#663235' : '#20464f');
      rect(x - 33, 17, (66 * score[i]) / s.limit, 3, c);
      text(score[i], x, 1, 24, c);
    }
    text(s.time >= s.elapsedLimit ? '加时' : clock(Math.ceil(s.elapsedLimit - s.time)), 0, -5, 13);
    text('目标 ' + s.limit, 0, 9, 10, '#c8d4df');
    g.restore();
    if (s.zone) pointHUD(s);
    let fy = w < 750 ? 169 : 33;
    for (const f of feed) {
      const age = time - f.time;
      if (age > 5) continue;
      g.save();
      g.globalAlpha = clamp(5 - age, 0, 1);
      rect(w - 232, fy - 12, 204, 25, '#061522ae');
      rect(w - 232, fy - 12, 3, 25, teams[f.from.team]);
      text(f.from.name, w - 146, fy + 1, 13, teams[f.from.team], 'right');
      text(f.to.name, w - 112, fy + 1, 13, teams[f.to.team], 'left');
      if (f.head) circle(w - 129, fy, 7, gold, 1.5);
      line(w - 133, fy - 4, w - 125, fy + 4, white, 1.8);
      line(w - 133, fy + 4, w - 125, fy - 4, white, 1.8);
      g.restore();
      fy += 29;
    }
    if (!p.alive) {
      rect(0, 0, w, h, '#1410185c');
      rect(cx - 168, cy + 46, 336, 89, '#080e19df');
      rect(cx - 168, cy + 46, 336, 2, red);
      text('淘汰者　' + s.killer, cx, cy + 74, 15, red);
      text('重新入场　' + Math.max(0, 3 - time + p.died).toFixed(1), cx, cy + 108, 21);
    } else {
      g.save();
      g.translate(cx, cy);
      const a = time - p.hitTime;
      if (a < 1.1) {
        g.save();
        g.rotate(s.hurtAngle + p.yaw);
        g.globalAlpha = clamp((1.1 - a) * 1.4, 0, 1);
        g.beginPath();
        g.arc(0, 0, 103, -1.89, -1.25);
        g.arc(0, 0, 96, -1.25, -1.89, true);
        g.fillStyle = red;
        g.fill();
        g.restore();
      }
      const gap = 6 + 5 * p.move + 12 * s.bloom + 4 * s.sprint;
      g.save();
      g.globalAlpha = (1 - ads) * (reload ? 0 : 1);
      g.shadowColor = '#101616';
      g.shadowBlur = 3;
      for (let i = 0; i < 4; i++) {
        g.rotate(pi / 2);
        rect(gap, -1, 8, 2, white);
      }
      circle(0, 0, 1.65, white, 1, true);
      g.restore();
      if (time - s.hit < 0.215) {
        const k = s.hitKill;
        g.save();
        g.shadowBlur = 2;
        g.shadowColor = '#0009';
        for (let i = 0; i < 4; i++) {
          g.rotate(pi / 2);
          line(5, 5, k ? 14 : 10, k ? 14 : 10, k ? red : white, k ? 3 : 2);
        }
        g.restore();
      }
      if (time - s.lastKill < 1.45) {
        g.save();
        g.globalAlpha = clamp((s.lastKill + 1.45 - time) * 3, 0, 1);
        g.shadowColor = '#0a141c';
        g.shadowBlur = 4;
        text(s.zone ? '淘汰  ' + s.eliminated : '+1   团队得分', 44, -32, 16, gold, 'left', 900);
        rect(-108, cy * 0.49, 216, 29, dark);
        text('ELIMINATED    ' + s.eliminated, 0, cy * 0.49 + 15, 13);
        g.restore();
      }
      if (reload > 0) {
        rect(-52, 68, 104, 19, '#08121a9e');
        text('RELOADING', 0, 78, 12);
        rect(-52, 87, reload * 104, 3, gold);
      } else if (ammo <= 6) {
        rect(-69, 72, 138, 26, dark);
        text(reserve ? '[ ' + (s.reloadKey || 'R') + ' ]   RELOAD' : 'OUT OF AMMO', 0, 86, 13, gold);
      }
      g.restore();
      g.save();
      g.translate(w < 510 ? 12 : 34, h - 42);
      if (w < 510) g.scale(0.8, 0.8);
      const color = p.health < 35 ? red : cyan;
      poly([-4, -35, 196, -35, 186, 13, -4, 13], dark);
      rect(9, -21, 16, 5, color);
      rect(14.5, -26.5, 5, 16, color);
      text(Math.ceil(p.health), 34, -17, 22, white, 'left');
      const status =
        p.crouch > 0.5
          ? 'CROUCHED'
          : s.sprint > 0.5
            ? 'SPRINTING'
            : p.health < 100 && time - p.hitTime > 4
              ? 'HEALING'
              : s.cruise
                ? 'AUTO WALK'
                : 'BLUE SQUAD';
      text(status, 176, -16, 11, color, 'right');
      for (let j = 0; j < 10; j++) {
        rect(9 + j * 17, 2, 15, 5, '#51606a');
        rect(9 + j * 17, 2, 15 * clamp(p.health / 10 - j, 0, 1), 5, color);
      }
      g.restore();
      g.save();
      g.translate(w - (w < 510 ? 12 : 35), h - 42);
      if (w < 510) g.scale(0.8, 0.8);
      poly([-185, -52, 5, -52, 5, 13, -198, 13], dark);
      text('AXIS  /  PULSE', -12, -38, 11, cyan, 'right');
      for (let i = 0; i < 5; i++) rect(-169 + 6 * i, -43, 4, 9, i < Math.ceil(ammo / 6) ? cyan : '#334552');
      text(String(ammo).padStart(2, '0'), -88, -9, 34, ammo > 6 ? white : gold, 'right', 900);
      text('/', -72, -9, 21, '#a6b3bb');
      text(String(reserve).padStart(3, '0'), -12, -8, 20, white, 'right');
      g.restore();
    }
    if (p.pos.z > 37.3 && p.alive && !s.zone) {
      rect(cx - 123, 78, 246, 25, dark);
      text('对战边界 · 漫游模式可继续向东', cx, 91, 13, gold);
    }
    if (s.unlocked) {
      rect(cx - 170, h - 43, 340, 27, dark);
      text('单击恢复视角控制   ·   方向键也可转向', cx, h - 29, 12);
    }
    if (s.board) {
      g.save();
      const q = Math.min(1, w / 530, h / 450);
      g.translate(cx * (1 - q), cy * (1 - q));
      g.scale(q, q);
      scoreboard(s);
      g.restore();
    }
  }
  return draw;
}
