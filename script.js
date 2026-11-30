
  (function () { 
    'use strict'; 

  //variabel utama
    let COLS = 10, ROWS = 10;
    const IMG = "assets/";  
    let hitImage = IMG + "hit.png";
    let missImage = IMG + "miss.png";
    let DIRS = {Down: [0, 1], Up: [0, -1], Right: [1, 0], Left: [-1, 0] }; 
    let levelConfig = {1: {shipCount: 2}, 2: {shipCount: 4}, 3: {shipCount: 6}};
    let shipConfig = 
    [
      { name: "ship1", size: 5, sunk: false, image: IMG + "K5L.png"},
      { name: "ship2", size: 4, sunk: false, image: IMG + "K4L.png"},
      { name: "ship3", size: 3, sunk: false, image: IMG + "K3L.png"},
      { name: "ship4", size: 3, sunk: false, image: IMG + "K3L.png"},
      { name: "ship5", size: 2, sunk: false, image: IMG + "K2L.png"},
      { name: "ship6", size: 2, sunk: false, image: IMG + "K2L.png"},
    ];
    let keys = {};                                     
    let G = null, playerName = '', level = 1;

    function $(id) { return document.getElementById(id); }   
    function rand(n) { return Math.floor(Math.random() * n); }

  //Navigasi layar
    function show(id) {                               
      ['welcome', 'levels', 'countdown',  'game', 'leader', 'win', 'over', 'pause'].forEach(function (s) { 
        $(s).classList.add('hidden');  
      });
      $(id).classList.remove('hidden');
    }

    $('username').addEventListener('input', function () {  
      $('btnPlay').disabled = this.value.trim() === '';   
    });
    $('btnPlay').onclick = function () { playerName = $('username').value.trim(); show('levels'); }; 
    $('btnInstr').onclick = function () { $('instr').classList.remove('hidden'); };
    $('btnX').onclick = function () { $('instr').classList.add('hidden'); };  

    Array.prototype.forEach.call(document.querySelectorAll('.lv'), function (b) { 
      b.onclick = function () { level = +b.getAttribute('data-lv'); countdown(); };  
    });

    function countdown() {                             // hitung mundur 3 detik
      let n = 3;   
      $('cd').textContent = n; 
      show('countdown');  
      let t = setInterval(function () {  
        n--;  
        if (n > 0) { $('cd').textContent = n; } 
        else { clearInterval(t); startGame(); }  
      }, 1000);
    }
    
    //Start game
    function startGame() {
      let shipSize = levelConfig[level].shipCount;
      G = {
        Phase: "Place",
        rotate: "Left",
        shipSelected: null,
        placeEarly: null,
        dragging: false,
        mouseX: 0,
        mouseY: 0,
        playerBoard: createBoard(),
        enemyBoard: createBoard(),
        playerShips: shipConfig.slice(0, shipSize).map(s => ({...s, hits: 0, placed: false})),
        enemyShips:  shipConfig.slice(0, shipSize).map(s => ({...s, hits: 0, placed: false})),
        turn: "Player",
        win: false,
        hit: 0,
        lastHit: false,
        huntQueue: [],
        miss: 0,
        notYourTurn: false,
        paused: false,
        over: false
      };

      $('ready').disabled = true;
      

      buildGrid($('PBoard'));
      buildGrid($('boardP'));
      buildGrid($('boardE'));

      $('battle-board').classList.add('hidden');
      $('battle-countdown').classList.add('hidden');

      viewShipList();

      show('game');
      $('place-board').classList.remove('hidden');
    }

    $('PBoard').addEventListener('mousemove', drag);
    $('PBoard').addEventListener('mouseleave', leaveBoard);
    $('PBoard').addEventListener('click', clickBoard);
    $('boardE').addEventListener('click', playerA);
    $('ready').onclick = ready;

    // Buat Papan Taro
    function createBoard() {
      let board = [];
      for(let y = 0; y < ROWS; y++) {
        board[y] = [];
        for(let x = 0; x < COLS; x++) {
          board[y][x] = {
            ship: null,
            hit: false
          }
        }
      }
      return board;
    }

    function buildGrid(el) {
    el.innerHTML = '';
    for (let y = 0; y < ROWS; y++) {
      let row = document.createElement('div');
      row.className = 'brow';
      for (let x = 0; x < COLS; x++) {
        let c = document.createElement('div');
        c.className = 'cell';
        row.appendChild(c);
      }
      el.appendChild(row);
    }
  }

    // Liat Papan taro
    function viewBoard(x, y) {
      if(G.Phase == "Place"){
        let lama = $('PBoard').querySelector('.ship-img');
        if (lama) {
          lama.remove();
        }
        if (G.shipSelected == null || G.dragging == false) {
          return;
        } ;

        let pos = getShipSettings();
        let img = makeShipImg(G.shipSelected, G.rotate, pos, 'ship-img', $('PBoard'));
        $('PBoard').children[pos.y].children[pos.x].appendChild(img);
      }
      if(G.Phase == "Battle"){
        let board, boardBT;
        if(G.turn == "Player") {
          board = G.enemyBoard;
          boardBT = $("boardE");
    }
        else if (G.turn == "Enemy") {
          board = G.playerBoard;
          boardBT = $("boardP");
      }

      let img = document.createElement("img");
      img.className = 'shot';
      if(board[y][x].ship != null) {
        img.src = hitImage;
      } else {
        img.src = missImage;
      }
      boardBT.children[y].children[x].appendChild(img);
    }
    }

    document.addEventListener('keydown', function(e) {
      if(e.code == "KeyR") {
        rotate();
      }
    });
    
    // Liat List Kapal
    function viewShipList() {
      $('ship-list').innerHTML = '';
      for(let i = 0; i < G.playerShips.length; i++) {
        if(G.playerShips[i].placed == false) {
          viewShip(G.playerShips[i]);
        }
      }
    }

    // Liat Kapal
    function viewShip(ship) {
      let item = document.createElement('div');
      item.className = 'ship-item' + (G.shipSelected === ship ? ' selected' : '');
      item.title = 'Kapal ' + ship.size + ' kotak';

      let img = document.createElement('img');
      img.src = ship.image;
      img.style.width = (ship.size * 44) + 'px';
      img.style.height = '44px';
      img.style.objectFit = 'contain';

      item.appendChild(img);
      item.onclick = function () {
        shipSelected(ship);
      };
      $('ship-list').appendChild(item);
    }

    // kapal yang dipilih
    function shipSelected(ship) {
      G.shipSelected = ship;
      G.rotate = "Left";
      viewShipList();
    }

    // 
    function leaveBoard() {
      if(G == null) {
        return
      }
      G.dragging = false;
      let oldP = $('PBoard').querySelector('.ship-img');
      if (oldP) {
        oldP.remove();
      }
    }

    // Drag
    function drag(e) {
      if (G == null || G.Phase != "Place" || G.shipSelected == null) {
        return
      }
      if(!e.target.classList.contains('cell')){
        leaveBoard();
        return;
      }
      let x = Array.from(e.target.parentNode.children).indexOf(e.target);
      let y = Array.from($('PBoard').children).indexOf(e.target.parentNode);

      G.mouseX = x;
      G.mouseY = y;
      G.dragging = true;
      viewBoard();
    }

    function getShipSettings() {
      let size = G.shipSelected.size;
      let horizontal = (G.rotate == "Left" || G.rotate == "Right");

      let panjangX = horizontal ? size : 1;
      let panjangY = horizontal ? 1 : size;

      let startX = horizontal ? G.mouseX - Math.floor(size / 2) : G.mouseX;
      let startY = horizontal ? G.mouseY : G.mouseY - Math.floor(size / 2);

      startX = Math.max(0, Math.min(startX, COLS - panjangX));
      startY = Math.max(0, Math.min(startY, ROWS - panjangY));

      return {x: startX, y: startY, horizontal: horizontal, panjangX: panjangX, panjangY: panjangY};
    }

    function makeShipImg(ship, dir, pos, className, boardEl) {
      let row = boardEl.children[pos.y];
      let lebar = 0;
      for(let i = pos.x; i < pos.x + pos.panjangX; i++) {
        lebar += row.children[i].getBoundingClientRect().width;
      }
      let img = document.createElement('img');
      img.className = className;
      img.src = ship.image.replace('L.png', dir.charAt(0) + '.png');
      img.style.width = pos.horizontal ? lebar + 'px' : '85%';
      img.style.height = pos.horizontal ? '85%' : (ship.size * 100) + '%';
      return img;
    }

    function clickBoard(e) {
      if (G == null || G.Phase != "Place") return;
      if (G.shipSelected == null) {
        take(e);
      } else {
        drop();
      }
    }

    // Bisa Drop
    function canDrop(board, startX, startY, panjangX, panjangY){
      for(let y = startY; y < startY + panjangY; y++) {
        for(let x = startX; x < startX + panjangX; x++) {
        if (board[y][x].ship != null) {
          return false;
        }
      }
    }
    return true
    }

    // Drop
    function drop() {
      if (G == null || G.Phase != "Place" || G.shipSelected == null || G.dragging == false) return;
      let pos = getShipSettings();
      if (!canDrop(G.playerBoard, pos.x, pos.y, pos.panjangX, pos.panjangY)) return;

      for(let y = pos.y; y < pos.y + pos.panjangY; y++) {
        for(let x = pos.x; x < pos.x + pos.panjangX; x++) {
          G.playerBoard[y][x].ship = G.shipSelected;
        }
      }
      G.shipSelected.placed = true;
      G.shipSelected.x = pos.x;
      G.shipSelected.y = pos.y;
      G.shipSelected.dir = G.rotate;

      let img = makeShipImg(G.shipSelected, G.rotate, pos, 'ship-placed', $('PBoard'));
      G.shipSelected.imgEl = img;

      $('PBoard').children[pos.y].children[pos.x].appendChild(img);

      let oldP = $('PBoard').querySelector('.ship-img');
      if (oldP) oldP.remove();

      G.shipSelected = null;
      G.dragging = false;
      let check = true;
      for(let i = 0; i < G.playerShips.length; i++) {
        if(G.playerShips[i].placed == false) check = false;
      }
      viewShipList();
      if (check) $('ready').disabled = false;
    }

    function take(e) {
      if(!e.target.classList.contains('cell')){
        leaveBoard();
        return;
      }
      let x = Array.from(e.target.parentNode.children).indexOf(e.target);
      let y = Array.from($('PBoard').children).indexOf(e.target.parentNode);

      let ship = G.playerBoard[y][x].ship;
      if (ship == null) return;

      let horizontal = (ship.dir == "Left" || ship.dir == "Right");
      let panjangX = horizontal ? ship.size : 1;
      let panjangY = horizontal ? 1 : ship.size;

      for( let yy = ship.y; yy < ship.y + panjangY ; yy++) {
        for( let xx = ship.x; xx < ship.x + panjangX ; xx++) {
          G.playerBoard[yy][xx].ship = null;
        }
      }

      ship.placed = false;
      ship.imgEl.remove();

      G.shipSelected = ship;
      G.rotate = ship.dir;

      G.mouseX = x;
      G.mouseY = y;
      G.dragging = true;
      viewBoard();
      $('ready').disabled = true;    
      viewShipList();                
    }

    // Rotate
    function rotate() {
      if(G == null || G.Phase != "Place" || G.shipSelected == null) {
        return;
      }

      let putar = ["Left", "Up", "Right", "Down"];
      let i = putar.indexOf(G.rotate);
      G.rotate = putar[(i+1) % putar.length];
      viewBoard();
    }

    function ready() {
      if(G == null || G.Phase != "Place") {
        return;
      }
      for(let i = 0; i < G.playerShips.length; i++) {
        if(G.playerShips[i].placed == false) return;
      }

      if( G.shipSelected != null) {
        G.shipSelected = null;
        let lama = $('PBoard').querySelector('.ship-img');
        if(lama) lama.remove();
        G.dragging = false;
      }

      enemyPlaceRandom();
      startBattle();
    }

    function enemyPlaceRandom() {
      for(let i = 0; i < G.enemyShips.length; i++) {
        let kapal = G.enemyShips[i];
        let selesai = false;
        while(!selesai) {
          let dir = ["Left", "Up", "Right", "Down"][rand(4)];
          let horizontal = (dir == "Left" || dir == "Right");
          let panjangX = horizontal ? kapal.size : 1;
          let panjangY = horizontal ? 1 : kapal.size;
          let startX = rand(COLS - panjangX + 1);
          let startY = rand(ROWS - panjangY + 1);

          if(canDrop(G.enemyBoard, startX, startY, panjangX, panjangY) == true) {
            for(let y = startY; y < startY + panjangY; y++) {
              for(let x = startX; x < startX + panjangX; x++) {
                G.enemyBoard[y][x].ship = kapal;
              }
            }
            kapal.x = startX;
            kapal.y = startY;
            kapal.dir = dir;
            kapal.placed = true;
            selesai = true;
          }
        }
      }
    }
    // Start-Battle
    function startBattle() {
      G.Phase = "Battle";
      G.turn = rand(2) == 0 ? "Player" : "Enemy";
      $('place-board').classList.add('hidden');
      $('battle-countdown').classList.remove('hidden');
      let n = 3;   
      $('bt-cd').textContent = n; 
      let t = setInterval(function () {  
        n--;  
        if (n > 0) { $('bt-cd').textContent = n; } 
        else { clearInterval(t); $('battle-board').classList.remove('hidden'); $('battle-countdown').classList.add('hidden'); $('boardP').classList.remove('hidden'); $('boardE').classList.remove('hidden');     
        if (G.turn == "Enemy") setTimeout(enemyA, 800);
        for(let i = 0; i < G.playerShips.length; i++) {
        let ship = G.playerShips[i];
        let horizontal = (ship.dir == "Left" || ship.dir == "Right");
        let panjangX = horizontal ? ship.size : 1;
        let panjangY = horizontal ? 1 : ship.size;
        let pos = {x: ship.x, y: ship.y, horizontal, panjangX, panjangY};
        let img = makeShipImg(ship, ship.dir, pos, 'ship-placed', $('boardP'));
        $('boardP').children[ship.y].children[ship.x].appendChild(img);
      }}  
      }, 1000);
    }

    function playerA(e) {
      if(G == null || G.Phase != "Battle" || G.turn != "Player" || G.over || G.paused || G.notYourTurn) return;
      if(!e.target.classList.contains('cell')) return;

      let x = Array.from(e.target.parentNode.children).indexOf(e.target);
      let y = Array.from($('boardE').children).indexOf(e.target.parentNode);

      if(G.enemyBoard[y][x].hit == true) return;
      G.enemyBoard[y][x].hit = true;
      let ship = G.enemyBoard[y][x].ship;
      viewBoard(x, y);

      if(ship != null) {
        G.hit++;
        ship.hits++;
        updateAInfo("HIT!");
        checkSunk(ship, G.enemyBoard);
      } else {
        G.miss++;
        updateAInfo("MISS!")
      }
      if(checkWin()) return;
      switchTurn();
    }

    function enemyA() {
      let x, y;
      if(G.over || G.paused) return;
      if(level === 1) {
        do {
          x = rand(COLS);
          y = rand(ROWS);
        }
        while (G.playerBoard[y][x].hit)
      } else {
    let t = enemySA();
        x = t.x;
        y = t.y;
      }
      let ship = G.playerBoard[y][x].ship;
      G.playerBoard[y][x].hit = true;
      viewBoard(x, y);
      if(ship != null) {
        addNext(x, y);
        ship.hits++;
        G.lastHit = {x, y};
        updateAInfo("ENEMY HIT!!");
        checkSunk(ship, G.playerBoard);
      } else {
        updateAInfo("ENEMY MISS!!");
      }
      if (checkWin()) return;
      switchTurn();
    }

    function enemySA() {
      while(G.huntQueue.length > 0) {
        let t = G.huntQueue.shift();
        if(G.playerBoard[t.y][t.x].hit == false) {
          return t;
        }
      }

      let chance = [];
      for(let y = 0; y < ROWS; y++) {
        for(let x = 0; x < COLS; x++) {
          if( G.playerBoard[y][x].hit == false && (x + y) % 2 == 0 ) {
            chance.push({x: x, y: y});
          }
        }
      }

      if( chance.length == 0) {
        for(let y = 0; y < ROWS; y++) {
          for(let x = 0; x < COLS; x++) {
            if( G.playerBoard[y][x].hit == false) {
              chance.push({x: x, y: y});
            }
          }
        }
      }
      return chance[rand(chance.length)];
    }

    function addNext(x, y) {
      for( let d in DIRS) {
        let nx = x + DIRS[d][0];
        let ny = y + DIRS[d][1];
        if(nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) continue;
        if(G.playerBoard[ny][nx].hit == true) continue;
        G.huntQueue.push({x: nx, y: ny});
      }
    }

    function checkSunk(ship, board) {
      if(ship.hits < ship.size) return false; ship.sunk = true;
      if(board == G.enemyBoard) showSunkShip(ship);
      else G.huntQueue = [];
      updateAInfo("SHIP SUNK!!");
      return true;
    }

    function showSunkShip(ship) {
        let horizontal = (ship.dir == "Left" || ship.dir == "Right");
        let panjangX = horizontal ? ship.size : 1;
        let panjangY = horizontal ? 1 : ship.size;
        let pos = {x: ship.x, y: ship.y, horizontal, panjangX, panjangY};
        let img = makeShipImg(ship, ship.dir, pos, 'ship-placed', $('boardE'));
        $('boardE').children[ship.y].children[ship.x].appendChild(img);
    }

    function checkWin() {
      let enemyL = G.enemyShips.every(s => s.sunk);
      let playerL = G.playerShips.every(s => s.sunk);

      if(enemyL == true) {
        G.over = true;
        G.win = true;
        $('winText').textContent = 'Good Job ' + playerName + ' Your Stats:';
        $('wHit').textContent = G.hit; $('wMiss').textContent = G.miss;
        $('btnSave').disabled = false; $('btnSave').textContent = 'Save Score';
        show('win');
        return true;
      }
      else if(playerL == true) {
        G.over = true;
        G.win = false;
        $('overText').textContent = 'Good Battle ' + playerName + ' Your Stats:';
        $('oHit').textContent = G.hit; $('oMiss').textContent = G.miss;
        show('over');
        return true;
      }
      return false;
    }

    function history() { return JSON.parse(localStorage.getItem('battle_ships_history') || '[]'); }

    $('btnSave').onclick = function () {
      var h = history();
      h.push({ name: playerName, hit: G.hit, miss: G.miss });
      localStorage.setItem('battle_ships_history', JSON.stringify(h));
      this.disabled = true; this.textContent = 'Saved!';
    };

    function renderLeader() {
      var h = history().sort(function (a, b) {          // urut: tembok, TNT, es
        return b.hit - a.hit || b.miss - a.miss;
      }).slice(0, 10);
      var html = '<tr><th>Player Name</th><th><img src="assets/hit.png"></th>' +
                '<th><img src="assets/miss.png"></th></tr>';
      h.forEach(function (x) {
        html += '<tr><td>' + x.name.replace(/</g, '&lt;') + '</td><td>' + x.hit +
                '</td><td>' + x.miss + '</td></tr>';
      });
      $('lbTable').innerHTML = html;
    }

    $('btnLeader').onclick = function () { renderLeader(); show('leader'); };
    $('btnReset').onclick = function () { localStorage.removeItem('battle_ships_history'); renderLeader(); };
    Array.prototype.forEach.call(document.querySelectorAll('.btnAgain'), function (b) {
      b.onclick = function () { show('welcome'); };
    });

    function switchTurn() {
      if(G.over == true) return;
      else if(G.turn == "Player") {
        G.turn = "Enemy";
        G.notYourTurn = true;
        $('info-battle').textContent = "Enemy's Turn";
        setTimeout(enemyA, 800);
      }
      else if(G.turn == "Enemy") {
        G.turn = "Player";
        G.notYourTurn = false;
        $('info-battle').textContent = "Player's Turn";
      }
    }
    
    let delInfo;
    function updateAInfo(teks) {
      $('attack-info').textContent = teks;

      delInfo = setTimeout(function() {
        $('attack-info').textContent = '';
      }, 1500);
    }

    // Pause game
    function togglePause() {
      if (!G || G.over || $('game').classList.contains('hidden')) return;
      G.paused = !G.paused;
      $('pause').classList.toggle('hidden', !G.paused);
    }
    $('btnContinue').onclick = togglePause;
  })();