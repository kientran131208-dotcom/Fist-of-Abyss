"use strict";

const $ = (selector) => document.querySelector(selector);
const canvas = $("#arena");
const ctx = canvas.getContext("2d");
const backdrop = document.createElement("canvas");
backdrop.width = canvas.width;
backdrop.height = canvas.height;
const bg = backdrop.getContext("2d");
const WIDTH = 450;
const HEIGHT = 270;
ctx.scale(2,2);
bg.scale(2,2);
ctx.imageSmoothingQuality = "high";
const bounds = { left: 27, right: 423, top: 49, bottom: 239 };
const motionReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const iconPatterns = {
  fist: [
    "................",".....##.........","...######.......","..##########....",
    ".############...","..###########...","..####.#######..","...###.######...",
    "....########....",".....######.....",".....######.....","....########....",
    "....########....","....########....","................","................"
  ],
  sound: [
    "................","................","........#.......",".......##...#...",
    "......###....#..","..#######.#..##.","..#######..#..#.","..#######..#..#.",
    "..#######..#..#.","..#######.#..##.","......###....#..",".......##...#...",
    "........#.......","................","................","................"
  ],
  pause: [
    "................","................","................","....###..###....",
    "....###..###....","....###..###....","....###..###....","....###..###....",
    "....###..###....","....###..###....","....###..###....","....###..###....",
    "....###..###....","................","................","................"
  ]
};

function box(surface, x, y, width, height, color) {
  surface.fillStyle = color;
  surface.fillRect(Math.round(x), Math.round(y), width, height);
}

function shape(surface, nodes, color) {
  surface.beginPath();
  nodes.forEach(([x, y], index) => index === 0 ? surface.moveTo(x, y) : surface.lineTo(x, y));
  surface.closePath();
  surface.fillStyle = color;
  surface.fill();
}

function drawIcons() {
  document.querySelectorAll("canvas[data-icon]").forEach(drawIcon);
}

function randomizer(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Pixel coordinates in the two transparent sprite sheets.
const castFrames = {
  merchant:[1080,328,335,289,49],
  king:[4,620,486,393,67], bull:[520,624,471,381,65], queen:[1010,620,519,401,66]
};
const itemFrames = {
  hook:[88,2,382,338], launch:[575,4,378,336], spark:[1070,1,395,339],
  frost:[77,341,393,340], ember:[556,341,429,341], quake:[1060,343,402,340],
  chest:[88,720,362,290], open:[577,687,361,333], heal:[1120,681,287,336]
};
const terrainFrames = {
  rocks0:[52,2,440,321], gate0:[541,4,455,319], bars0:[1034,3,466,320],
  rocks1:[42,333,453,332], gate1:[536,330,460,333], bars1:[1026,332,475,335],
  rocks2:[41,677,454,333], gate2:[533,668,465,350], bars2:[1030,668,474,350]
};
const frames = new Map();
const halls = $("#halls");
const gearSheet = $("#gearSheet");
const castSheet = $("#castSheet");

function cacheFrames(sheet, list) {
  for (const [name, [sx,sy,w,h]] of Object.entries(list)) {
    const sprite = document.createElement("canvas");
    sprite.width = Math.round((w/h) * 132);
    sprite.height = 132;
    const painter = sprite.getContext("2d");
    painter.imageSmoothingQuality = "high";
    if (list===armyFrames) clipArmy(painter,name,sx,sy,w,h);
    painter.drawImage(sheet,sx,sy,w,h,0,0,sprite.width,sprite.height);
    frames.set(name,sprite);
  }
}

function drawFrame(surface, name, x, y, height) {
  const texture = frames.get(name);
  if (!texture) return;
  const width = height * texture.width / texture.height;
  surface.drawImage(texture,Math.round(x-width/2),Math.round(y-height),Math.round(width),Math.round(height));
}

function drawIcon(icon) {
  const surface = icon.getContext("2d");
  const type = icon.dataset.icon;
  surface.clearRect(0,0,icon.width,icon.height);
  if (itemFrames[type]) {
    drawFrame(surface,type,32,58,52);
    return;
  }
  iconPatterns[type].forEach((row,y) => {
    [...row].forEach((pixel,x) => {
      if (pixel === "#") box(surface,x,y,1,1,getComputedStyle(icon).color);
    });
  });
}

function ellipse(x,y,rx,ry,color,surface=ctx) {
  surface.beginPath();
  surface.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  surface.fillStyle=color;
  surface.fill();
}

function glow(x,y,radius,color,strength=.55,surface=ctx) {
  const halo = surface.createRadialGradient(x,y,0,x,y,radius);
  halo.addColorStop(0,color);
  halo.addColorStop(1,color+"00");
  surface.save();
  surface.globalCompositeOperation = "lighter";
  surface.globalAlpha *= strength;
  surface.fillStyle = halo;
  surface.fillRect(x-radius,y-radius,radius*2,radius*2);
  surface.restore();
}

function line(points,color,width=1,surface=ctx) {
  surface.beginPath();
  for (const [x,y] of points) surface.lineTo(x,y);
  surface.strokeStyle=color;
  surface.lineWidth=width;
  surface.stroke();
  surface.lineWidth=1;
}

function ring(x,y,r,h,color,width=1,surface=ctx) {
  surface.beginPath();
  surface.ellipse(x,y,r,h,0,0,Math.PI*2);
  surface.strokeStyle=color;
  surface.lineWidth=width;
  surface.stroke();
  surface.lineWidth=1;
}

function paintDungeon(cell) {
  const biome = cell.biome===9?3:cell.biome;
  const rng = randomizer(cell.seed);
  bg.imageSmoothingEnabled = false;
  if(wildZone(cell.biome))wildBackdrop(bg,cell.biome,450,270);
  else bg.drawImage(halls,biome%2*793+2,Math.floor(biome/2)*496+2,789,492,0,0,450,270);
  for(const p of cell.rubble||[]){
    const x=p.x+p.w/2,y=p.y+p.h*.65;
    pixelOval(x,y,16,7,"#0a071950",true,bg);
    for(let i=0;i<9;i++){
      const X=x+Math.floor(Math.cos(i*1.7)*i*1.9),Y=y+Math.floor(Math.sin(i*1.7)*i);
      box(bg,X-3,Y-2,6,4,"#2d2337");box(bg,X-2,Y-2,4,2,i%3?"#806773":worlds[biome].color);
    }
  }
  for (const wall of cell.obstacles) {
    const {x,y,w,h}=wall;
    if(wall.ward){paintWard(wall,biome);continue}
    if(wall.pillar||w<=25&&h<=24){paintPillar(wall,biome);continue}
    const rock = frames.get("rocks"+biome);
    const cols = Math.ceil(w/54);
    const rows = Math.ceil(h/48);
    const tileWidth = w/cols+4;
    const tileHeight = Math.max(tileWidth*.76,h/rows+6);
    for (let j=0; j<rows; j++) {
      for (let i=0; i<cols; i++) {
        bg.save();
        bg.translate(x+(i+.5)*w/cols,y+(j+1)*h/rows);
        if (rng()<.5) bg.scale(-1,1);
        bg.imageSmoothingEnabled=true;
        bg.drawImage(rock,-tileWidth/2,-tileHeight,tileWidth,tileHeight+1);
        bg.restore();
      }
    }
  }
}

const signs = {shop:"$", cache:"◆", gate:"»", boss:"!", fight:""};
const doorColors = {shop:"#ffe161", cache:"#69f8ca", boss:"#ff5369", gate:"#90eaff", fight:"#74dfff"};
function paintDoor(direction, open, destination, t) {
  const door = exits[direction];
  const kind = destination.kind;
  const color = open ? doorColors[kind] : "#e14e58";
  ctx.save();
  ctx.translate(door.x,door.y);
  ctx.rotate(Math.atan2(door.dy,door.dx)+Math.PI/2);
  const height = direction==="n" ? 45 : 36;
  const name = (open?"gate":"bars") + dungeon.world.biome;
  drawFrame(ctx,name,0,8,height);
  if (open) {
    glow(0,-6,23,color,.55);
    for(let i=0;i<9;i++){
      const y = (t*15+i*4)%19;
      box(ctx,-10+(i*19)%21,-y,1,2,color);
    }
    const offset = motionReduced ? 0 : Math.sin(t*5)*1.5;
    line([[-5,13+offset],[0,9+offset],[5,13+offset]],color,2);
  }
  if (open && kind!=="fight") {
    const offset = direction === "n" ? -11 : -7;
    ctx.translate(0,offset);
    ctx.rotate(-Math.atan2(door.dy,door.dx)-Math.PI/2);
    shape(ctx,[[-10,0],[0,-10],[10,0],[0,10]],doorColors[kind]);
    shape(ctx,[[-9,0],[0,-9],[9,0],[0,9]],"#180e25");
    ctx.textAlign="center";
    ctx.fillStyle=doorColors[kind];
    ctx.font="bold 10px system-ui";
    ctx.fillText(signs[kind],0,3);
  }
  ctx.restore();
}

function paintDrop(drop) {
  const {x,y} = drop;
  const bob = motionReduced ? 0 : Math.round(Math.sin(ambient*3+x)*2);
  if (drop.kind === "heal") {
    glow(x,y-6,19,"#ff5570",.42);
    drawFrame(ctx,"heal",x,y+bob,17);
    return;
  }
  const rarity = ranks[drop.rank];
  const color = rarity.color;
  const shop = Boolean(drop.price);
  if(drop.fromChampion){pixelOval(x,y,20,6,"#ffda70");gleam(x+10,y-20,4,"#ffda70")}
  ellipse(x,y,18,5,"#090820a8");
  glow(x,y-8,27,color,.45);
  ring(x,y,16,4,color,1);
  for (let i=0;i<=drop.rank;i++) {
    const offset = ((ambient*12+i*11)%24);
    box(ctx,x+Math.sin(i*4+ambient)*14,y-offset,1,2,color);
  }
  drawFrame(ctx,drop.type,x,y-2+bob,24);
  if (shop) {
    const offset = distance(player,drop)<53 && player.y>y ? -47 : 14;
    label(x,y+offset,gloves[drop.type].name,color);
    label(x,y+offset+12,drop.price+" gold"+(drop.blood?" / "+drop.blood+" HP":""),player.gold>=drop.price||player.hp>drop.blood?"#ffdc68":"#ff9890");
  } else if (distance(player,drop)>30) label(x,y-31,rarity.name,color);
}

function label(x,y,text,color) {
  ctx.save();
  ctx.font='700 9px "Barlow Condensed", sans-serif';
  ctx.textAlign="center";
  const w = Math.ceil(ctx.measureText(text).width)+9;
  box(ctx,x-w/2,y-9,w,12,"#0e0c22e8");
  ctx.fillStyle=color;
  ctx.fillText(text,Math.round(x),Math.round(y));
  ctx.restore();
}

function drawFurniture() {
  if(room.portal)paintPassage(room.portal);
  if(room.incoming)drawArrivals();
  for(const a of room.altars||[])paintStatue(a);
  if (room.chest) {
    const {x,y,opened} = room.chest;
    ellipse(x,y,23,6,"#0e091dcc");
    glow(x,y-10,41,"#ffd040",opened?.28:.52);
    drawFrame(ctx,opened?"open":"chest",x,y,32);
    if (!opened) {
      for (let i=0;i<17;i++) box(ctx,x+Math.sin(i*39)*20,y-((ambient*18+i*8)%47),1,2,"#ffde69");
      if (distance(player,room.chest)>35) label(x,y-39,"Mystery Chest","#ffe19a");
    }
  }
  if (room.kind === "shop") {
    ellipse(225,101,35,6,"#04071799");
    glow(225,76,39,"#ffbf53",.25);
    drawFrame(ctx,"merchant",225,102+Math.sin(ambient*3),50);
    if (distance(player,{x:225,y:157})>55) label(225,115,"Lucky Cat Shop","#ffe288");
  }
}

function frameOf(actor) {
  if(actor.kind==="boss")return actor.phase===2?lordOf(actor).id:lordOf(actor).key;
  return mobBook[actor.kind]?actor.kind:actor.kind+room.biome;
}

function paintMap(dungeon, current, map=$("#minimap"), compact=false) {
  const surface = map.getContext("2d");
  const { cells } = dungeon;
  const minX = Math.min(...cells.map((cell) => cell.x));
  const maxX = Math.max(...cells.map((cell) => cell.x));
  const minY = Math.min(...cells.map((cell) => cell.y));
  const maxY = Math.max(...cells.map((cell) => cell.y));
  const gap = Math.min(24, Math.floor((map.width-17)/Math.max(1,maxX-minX)),Math.floor((map.height - 15) / Math.max(1, maxY - minY)));
  const offsetX = Math.floor((map.width - (maxX + minX) * gap) / 2);
  const offsetY = Math.floor((map.height - (maxY + minY) * gap) / 2);
  const point = (cell) => [offsetX + cell.x * gap, offsetY + cell.y * gap];
  surface.clearRect(0,0,map.width,map.height);
  if(!compact){
    box(surface, 0, 0, map.width, map.height, "#15162a");
    for (let x = 4; x < map.width; x += 5) {
      for (let y = 4; y < map.height; y += 5) box(surface, x, y, 1, 1, "#232e37");
    }
  }
  for (const cell of cells) {
    const [x, y] = point(cell);
    for (const id of Object.values(cell.links)) {
      if (id < cell.id) continue;
      const other = cells[id];
      const [ox, oy] = point(other);
      const color = cell.visited && other.visited ? "#98ffe0" : "#b4b2c8";
      box(surface, Math.min(x, ox), Math.min(y, oy), Math.max(2, Math.abs(x - ox)), Math.max(2, Math.abs(y - oy)), color);
    }
  }
  const nodeHalfHeight = gap < 16 ? 5 : 6;
  for (const cell of cells) {
    const [x, y] = point(cell);
    const here = cell === current;
    const color = here ? "#ffffff" : cell.kind==="fight" ? (cell.visited ? "#79d7b6" : "#9c9fbb") : doorColors[cell.kind];
    const fill = here ? "#ffbe4d" : cell.visited ? "#264750" : "#15132a";
    box(surface, x - 7, y - nodeHalfHeight, 15, nodeHalfHeight * 2 + 1, color);
    box(surface, x - 5, y - nodeHalfHeight + 2, 11, nodeHalfHeight * 2 - 3, fill);
    if (here) box(surface, x - 2, y - 2, 5, 5, "#472037");
    else if (cell.kind === "shop") {
      surface.fillStyle = color;
      surface.font = "bold 10px system-ui";
      surface.fillText("$",x-3,y+3);
    }
    else if(cell.kind==="gate"){
      for(const dx of [-4,0])pixelLine([[x+dx,y-3],[x+dx+3,y],[x+dx,y+3]],color,1,surface);
    }
    else if (cell.kind === "boss") pixelText(surface, "!", x-1, y - 4, color,1.7);
    else if (cell.kind === "cache") shape(surface, [[x, y - 2],[x + 3, y],[x, y + 3],[x - 3, y]], color);
    else if (cell.visited) box(surface, x - 1, y, 3, 2, color);
  }
}

const digitPixels = {
  "+": ["000","010","111","010","000"],
  "0": ["111","101","101","101","111"], "1": ["010","110","010","010","111"],
  "2": ["111","001","111","100","111"], "3": ["111","001","111","001","111"],
  "4": ["101","101","111","001","001"], "5": ["111","100","111","001","111"],
  "6": ["111","100","111","101","111"], "7": ["111","001","010","010","010"],
  "8": ["111","101","111","101","111"], "9": ["111","101","111","001","111"],
  "!": ["1","1","1","0","1"]
};

function pixelText(surface, content, x, y, color, scale = 1) {
  let offset = 0;
  for (const character of String(content)) {
    const rows = digitPixels[character];
    if (!rows) continue;
    rows.forEach((row, line) => {
      [...row].forEach((pixel, column) => {
        if (pixel === "1") box(surface, x + offset + column * scale, y + line * scale, scale, scale, color);
      });
    });
    offset += (rows[0].length + 1) * scale;
  }
}

