// Three Cipotias – Puzzle (Canvas v2) with states and power-ups
const COLS = 10, ROWS = 20, CELL = 32;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = COLS * CELL;
canvas.height = ROWS * CELL;

const nextCanvas = document.getElementById('next');
const nctx = nextCanvas.getContext('2d');
const overlay = document.getElementById('overlay');
const overlayContent = document.getElementById('overlay-content');
const ui = {
  score: document.getElementById('score'),
  level: document.getElementById('level'),
  lines: document.getElementById('lines'),
  state: document.getElementById('state'),
};

// --- Palette ---
const COLORS = {
  bg: '#0E5B2C',
  grid: '#0a4421',
  ghost: 'rgba(242,192,43,0.25)',
  border: '#177A3E',
  pieces: { I:'#177A3E', O:'#F2C02B', T:'#0E5B2C', S:'#1d8e4b', Z:'#C99C1E', J:'#126737', L:'#2aa058' },
  pow: { gold:'#ffd54d', turbo:'#b3ffde' }
};

// Shapes 4 rotations
const SHAPES = {
  I: [[[0,1],[1,1],[2,1],[3,1]], [[2,0],[2,1],[2,2],[2,3]], [[0,2],[1,2],[2,2],[3,2]], [[1,0],[1,1],[1,2],[1,3]]],
  O: [[[1,1],[2,1],[1,2],[2,2]], [[1,1],[2,1],[1,2],[2,2]], [[1,1],[2,1],[1,2],[2,2]], [[1,1],[2,1],[1,2],[2,2]]],
  T: [[[1,1],[0,2],[1,2],[2,2]], [[1,1],[1,2],[2,1],[1,0]], [[0,1],[1,1],[2,1],[1,2]], [[1,1],[0,1],[1,2],[1,0]]],
  S: [[[1,1],[2,1],[0,2],[1,2]], [[1,0],[1,1],[2,1],[2,2]], [[1,1],[2,1],[0,2],[1,2]], [[1,0],[1,1],[2,1],[2,2]]],
  Z: [[[0,1],[1,1],[1,2],[2,2]], [[2,0],[1,1],[2,1],[1,2]], [[0,1],[1,1],[1,2],[2,2]], [[2,0],[1,1],[2,1],[1,2]]],
  J: [[[0,1],[0,2],[1,2],[2,2]], [[1,0],[2,0],[1,1],[1,2]], [[0,1],[1,1],[2,1],[2,2]], [[1,0],[1,1],[0,2],[1,2]]],
  L: [[[2,1],[0,2],[1,2],[2,2]], [[1,0],[1,1],[1,2],[2,2]], [[0,1],[1,1],[2,1],[0,2]], [[0,0],[1,0],[1,1],[1,2]]],
};

const TYPES = Object.keys(SHAPES);
const STATE = { MENU:'MENU', TUTORIAL:'TUTORIAL', PLAY:'PLAY', PAUSE:'PAUSE', OVER:'OVER' };

class Bag{
  constructor(){ this.b=[]; }
  next(){ if(!this.b.length) this.b = shuffle([...TYPES]); return this.b.pop(); }
}
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }

class Grid{
  constructor(c,r){ this.c=c; this.r=r; this.d = Array.from({length:r},()=>Array(c).fill(null)); }
  inside(x,y){ return x>=0 && x<this.c && y>=0 && y<this.r; }
  get(x,y){ return this.d[y]?.[x] ?? null; }
  set(x,y,v){ this.d[y][x]=v; }
  merge(p){ for(const [x,y] of p.cells()){ if(y>=0) this.set(x,y, {color:p.color, tag:p.tag||null}); } }
  clearLines(){
    let cleared=0; 
    for(let y=this.r-1;y>=0;y--){
      if(this.d[y].every(v=>v)){ this.d.splice(y,1); this.d.unshift(Array(this.c).fill(null)); cleared++; y++; }
    }
    return cleared;
  }
  clearRow(y){ this.d.splice(y,1); this.d.unshift(Array(this.c).fill(null)); }
  topOut(){ return this.d[0].some(Boolean); }
}

class Piece{
  constructor(type, opts={}){
    this.type=type; this.rot=0; this.x=3; this.y=-2;
    this.color = opts.color || COLORS.pieces[type];
    this.tag = opts.tag || null; // 'gold' | 'turbo' | null
  }
  shape(rot=this.rot){ return SHAPES[this.type][rot]; }
  cells(dx=0,dy=0,rot=this.rot){ return this.shape(rot).map(([cx,cy])=>[this.x+cx+dx, this.y+cy+dy]); }
}

class Game{
  constructor(){
    this.state = STATE.MENU;
    this.grid = new Grid(COLS, ROWS);
    this.bag = new Bag();
    this.active = null;
    this.next = this.spawnPiece();
    this.level=1; this.score=0; this.lines=0; this.combo=0;
    this.drop=800; this.acc=0; this.softing=false;
    this.canHold=true; this.held=null;
    this.flags = { pendingGold:false, turboTime:0, scoreMult:1 };
    this.bindUI();
    this.showMenu();
  }

  reset(){
    this.grid = new Grid(COLS,ROWS);
    this.bag = new Bag();
    this.level=1; this.score=0; this.lines=0; this.combo=0;
    this.drop=800; this.acc=0; this.softing=false;
    this.canHold=true; this.held=null;
    this.flags = { pendingGold:false, turboTime:0, scoreMult:1 };
    this.active = null; this.next = this.spawnPiece();
  }

  bindUI(){
    window.addEventListener('keydown', e=>{
      if (this.state===STATE.MENU && e.code==='Space'){ this.start(); }
      if (this.state!==STATE.PLAY) return;
      if (e.code==='ArrowLeft') this.tryMove(-1,0);
      if (e.code==='ArrowRight') this.tryMove(1,0);
      if (e.code==='ArrowDown') this.softDrop();
      if (e.code==='Space') this.hardDrop();
      if (e.code==='ArrowUp'||e.code==='KeyX') this.rotate(+1);
      if (e.code==='KeyZ') this.rotate(-1);
      if (e.code==='KeyC') this.hold();
      if (e.code==='KeyP'){ this.togglePause(); }
    });
    document.getElementById('btn-left').onclick = ()=> this.state===STATE.PLAY && this.tryMove(-1,0);
    document.getElementById('btn-right').onclick = ()=> this.state===STATE.PLAY && this.tryMove(1,0);
    document.getElementById('btn-rotate').onclick = ()=> this.state===STATE.PLAY && this.rotate(+1);
    const soft = document.getElementById('btn-soft');
    soft.onmousedown = ()=> { if(this.state===STATE.PLAY) this.softing=true; };
    soft.onmouseup = ()=> this.softing=false;
    document.getElementById('btn-hard').onclick = ()=> this.state===STATE.PLAY && this.hardDrop();
    document.getElementById('btn-pause').onclick = ()=> this.state===STATE.PLAY && this.togglePause();
    document.getElementById('btn-start').onclick = ()=> this.start();
    document.getElementById('btn-tutorial').onclick = ()=> this.showTutorial();
    document.getElementById('btn-restart').onclick = ()=> { this.reset(); this.start(); };
  }

  start(){
    overlay.classList.add('hidden');
    this.reset();
    this.state = STATE.PLAY;
    ui.state.textContent = 'JUGANDO';
    this.spawn();
  }

  showMenu(){
    ui.state.textContent = 'MENÚ';
    overlay.classList.remove('hidden');
    overlayContent.innerHTML = `
      <h1>Three Cipotias – Puzzle</h1>
      <p>Coloca las piezas para completar líneas. Usa el <span class="kbd">Espacio</span> para caer rápido.</p>
      <button id="ov-start">▶ Empezar</button>
      <button id="ov-tut">❓ Ver tutorial</button>
    `;
    document.getElementById('ov-start').onclick = ()=> this.start();
    document.getElementById('ov-tut').onclick = ()=> this.showTutorial();
  }

  showTutorial(){
    this.state = STATE.TUTORIAL;
    ui.state.textContent = 'TUTORIAL';
    overlay.classList.remove('hidden');
    overlayContent.innerHTML = `
      <h1>Cómo jugar</h1>
      <ul>
        <li>←/→ mover • ↑/X rotar • Z rotar inverso</li>
        <li>↓ baja más rápido • <span class="kbd">Espacio</span> caída instantánea</li>
        <li><span class="kbd">C</span> guarda pieza (Hold) • <span class="kbd">P</span> pausa</li>
        <li><b>Chip Dorado</b>: pieza especial que limpia la fila donde aterriza.</li>
        <li><b>Bolsa Turbo</b>: acelera 10 s y +20% puntos.</li>
      </ul>
      <button id="ov-play">¡Jugar!</button>
    `;
    document.getElementById('ov-play').onclick = ()=> this.start();
  }

  gameOver(){
    this.state = STATE.OVER;
    ui.state.textContent = 'GAME OVER';
    overlay.classList.remove('hidden');
    overlayContent.innerHTML = `
      <h1>¡Game Over!</h1>
      <p>Puntaje: <b>${this.score}</b> — Líneas: <b>${this.lines}</b> — Nivel: <b>${this.level}</b></p>
      <button id="ov-restart">↻ Jugar de nuevo</button>
      <button id="ov-menu">🏠 Menú</button>
    `;
    document.getElementById('ov-restart').onclick = ()=> { this.reset(); this.start(); };
    document.getElementById('ov-menu').onclick = ()=> this.showMenu();
  }

  togglePause(){
    this.state = this.state===STATE.PLAY ? STATE.PAUSE : STATE.PLAY;
    ui.state.textContent = (this.state===STATE.PAUSE)?'PAUSA':'JUGANDO';
  }

  tick(dt){
    if (this.state!==STATE.PLAY){
      this.render(); return;
    }
    // Turbo timer
    if (this.flags.turboTime>0){
      this.flags.turboTime -= dt;
      if (this.flags.turboTime<=0){ this.flags.turboTime=0; this.flags.scoreMult=1; }
    }
    this.acc += dt * (this.softing?5:1) * (this.flags.turboTime>0?1.5:1);
    if (this.acc >= this.drop){
      this.acc = 0;
      if (!this.tryMove(0,1)) this.lock();
    }
    this.render();
  }

  tryMove(dx,dy){
    const cells = this.active.cells(dx,dy);
    if (cells.every(([x,y])=> this.can(x,y))){
      this.active.x+=dx; this.active.y+=dy; return true;
    }
    return false;
  }
  can(x,y){ return (y<0 || (x>=0 && x<COLS && y<ROWS && !this.grid.get(x,y))); }

  rotate(dir){
    const nr = (this.active.rot + (dir>0?1:3))%4;
    const kicks = [[0,0],[1,0],[-1,0],[0,-1],[0,1],[2,0],[-2,0]];
    for(const [kx,ky] of kicks){
      const cells = this.active.cells(kx,ky,nr);
      if (cells.every(([x,y])=> this.can(x,y))){ this.active.rot=nr; this.active.x+=kx; this.active.y+=ky; return; }
    }
  }
  softDrop(){ if(this.tryMove(0,1)) this.addScore(1); }
  hardDrop(){
    let d=0; while(this.tryMove(0,1)) d++;
    this.addScore(d*2);
    this.lock();
  }
  addScore(val){ this.score += Math.floor(val * this.flags.scoreMult); }

  lock(){
    // Merge & special case for gold piece (clean row)
    this.grid.merge(this.active);
    if (this.active.tag==='gold'){
      // Clean row of the lowest cell of the piece
      const yRow = Math.max(...this.active.cells().map(([_,y])=>y));
      if (yRow >= 0) { this.grid.clearRow(yRow); this.addScore(300*this.level); }
    }
    const cleared = this.grid.clearLines();
    if (cleared>0){
      const table = {1:100,2:300,3:500,4:800};
      this.addScore((table[cleared]||0)*this.level);
      this.lines += cleared; this.combo++;
      // Trigger gold if tetris
      if (cleared===4) this.flags.pendingGold = true;
      // Chance to trigger turbo if 2+ lines
      if (cleared>=2 && Math.random()<0.25){ this.flags.turboTime = 10000; this.flags.scoreMult = 1.2; }
      if (Math.floor(this.lines/10)+1 > this.level) this.levelUp();
    } else { this.combo=0; }

    if (this.grid.topOut()){ this.gameOver(); return; }
    this.spawn();
  }

  spawnPiece(){
    // Decide next type or power-up
    if (this.flags?.pendingGold){ this.flags.pendingGold=false; 
      return new Piece('O', {color: COLORS.pow.gold, tag:'gold'});
    }
    const type = this.bag.next();
    return new Piece(type);
  }

  spawn(){
    this.active = this.next;
    this.active.x=3; this.active.y=-2; this.active.rot=0;
    // Random turbo piece: mark visually but behavior is global on clear; we hint with border later
    this.next = this.spawnPiece();
    this.canHold=true;
  }

  hold(){
    if (!this.canHold) return;
    const temp = this.held;
    this.held = new Piece(this.active.type, {color:this.active.color, tag:this.active.tag});
    if (temp){
      this.active = new Piece(temp.type, {color:temp.color, tag:temp.tag});
    } else {
      this.active = this.next;
      this.next = this.spawnPiece();
    }
    this.active.x=3; this.active.y=-2; this.active.rot=0;
    this.canHold=false;
  }

  levelUp(){
    this.level++;
    this.drop = Math.max(80, Math.floor(this.drop*0.92));
  }

  // --------- Rendering ---------
  render(){
    // BG
    ctx.fillStyle = COLORS.bg; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = COLORS.grid;
    for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++){ ctx.fillRect(x*CELL+CELL-2, y*CELL+CELL-2, 2, 2); }
    // static
    for(let y=0;y<ROWS;y++) for(let x=0;x<COLS;x++){
      const cell = this.grid.get(x,y);
      if(cell) drawCell(x,y, cell.color, false, cell.tag);
    }
    // ghost
    const gy = this.ghostY();
    for(const [x,y] of this.active?this.active.cells():[]){
      if (y>=0) drawCell(x, gy + (y-(this.active.y)), COLORS.ghost, true);
    }
    // active
    if (this.active){
      for(const [x,y] of this.active.cells()){
        if (y>=0) drawCell(x,y,this.active.color,false,this.active.tag);
      }
    }
    // HUD
    ui.score.textContent = this.score;
    ui.level.textContent = this.level;
    ui.lines.textContent = this.lines;
    ui.state.textContent = {MENU:'MENÚ',TUTORIAL:'TUTORIAL',PLAY:'JUGANDO',PAUSE:'PAUSA',OVER:'GAME OVER'}[this.state];

    // Next preview
    nctx.clearRect(0,0,nextCanvas.width,nextCanvas.height);
    nctx.fillStyle = COLORS.border; nctx.fillRect(0,0,nextCanvas.width,nextCanvas.height);
    const s = SHAPES[this.next.type][0]; const ox=10, oy=10;
    for(const [x,y] of s){
      drawMini(ox + x*20, oy + y*20, 18, this.next.color, this.next.tag);
    }
  }

  ghostY(){
    if (!this.active) return 0;
    let dy=0; while(this.active.cells(0,dy+1).every(([x,y])=> this.can(x,y))) dy++; return this.active.y+dy;
  }
}

function drawCell(x,y,color,ghost=false, tag=null){
  ctx.fillStyle = color;
  ctx.fillRect(x*CELL+1, y*CELL+1, CELL-2, CELL-2);
  if (!ghost){
    ctx.strokeStyle = '#07351c'; ctx.lineWidth = 2;
    ctx.strokeRect(x*CELL+1, y*CELL+1, CELL-2, CELL-2);
    if (tag==='gold'){ // chip dorado halo
      ctx.strokeStyle = '#ffd54d'; ctx.lineWidth = 3;
      ctx.strokeRect(x*CELL+3, y*CELL+3, CELL-6, CELL-6);
    }
  }
}
function drawMini(x,y,size,color,tag){
  nctx.fillStyle = color; nctx.fillRect(x,y,size,size);
  nctx.strokeStyle = '#0E5B2C'; nctx.lineWidth = 2; nctx.strokeRect(x,y,size,size);
  if (tag==='gold'){ nctx.strokeStyle = '#ffd54d'; nctx.lineWidth = 2; nctx.strokeRect(x+2,y+2,size-4,size-4); }
}

// --- Main loop ---
const game = new Game();
let last = performance.now();
function loop(now){ const dt = now-last; last=now; game.tick(dt); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
