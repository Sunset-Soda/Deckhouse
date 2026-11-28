
  /* ---------- Windows 95 style win: cards bounce off the table and leave trails ---------- */
  var casc = null;
  function clearCascade() {
    if (!casc) return;
    cancelAnimationFrame(casc.raf);
    if (casc.cv.parentNode) casc.cv.parentNode.removeChild(casc.cv);
    casc.hid.forEach(function (id) { cardEls[id].style.visibility = ''; });
    casc = null;
    $('winOv').classList.remove('trails');
  }
  function skipCascade() { if (casc && casc.running) { casc.running = false; cancelAnimationFrame(casc.raf); casc.done(); } }
  function roundRect(x, px, py, w, h, r) {
    x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r);
    x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath();
  }
  function themedSprite(r, s, cw, ch, dpr) {
    var c = document.createElement('canvas'); c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr);
    var x = c.getContext('2d'); x.scale(dpr, dpr);
    var face = cardEls[0].firstChild, saved = face.className;
    face.className = 'face'; var cs = getComputedStyle(face), ink = cs.color, bg = cs.backgroundColor, edge = cs.borderTopColor;
    face.className = 'face red'; var redInk = getComputedStyle(face).color;
    face.className = saved;
    var ixFont = getComputedStyle(face.firstChild).fontFamily;
    roundRect(x, 0.5, 0.5, cw - 1, ch - 1, cw * 0.085);
    x.fillStyle = bg; x.fill(); x.strokeStyle = edge; x.lineWidth = 1; x.stroke();
    x.fillStyle = isRedS(s) ? redInk : ink; x.textBaseline = 'alphabetic';
    x.font = '800 ' + (cw * 0.27) + 'px ' + ixFont; x.textAlign = 'left';
    var lx = cw * 0.07, ly = cw * 0.27 + ch * 0.02, lab = RANK_LABELS[r - 1];
    x.fillText(lab, lx, ly);
    x.font = '700 ' + (cw * 0.25) + 'px sans-serif';
    x.fillText(SUITS[s], lx + x.measureText(lab).width + cw * 0.07, ly);
    x.font = (cw * 0.5) + 'px sans-serif'; x.textAlign = 'right';
    x.fillText(SUITS[s], cw * 0.91, ch * 0.95);
    return c;
  }
  function loadSprites(list, cw, ch, dpr) {
    var cache = {};
    return Promise.all(list.map(function (it) {
      var key = it.r + '-' + it.s;
      if (cache[key]) return cache[key];
      var url = deck.faces[key];
      cache[key] = !url ? Promise.resolve(themedSprite(it.r, it.s, cw, ch, dpr)) : new Promise(function (res) {
        var im = new Image(); im.onload = function () { res(im); }; im.onerror = function () { res(themedSprite(it.r, it.s, cw, ch, dpr)); }; im.src = url;
      });
      return cache[key];
    }));
  }
  function cascade() {
    return new Promise(function (resolve) {
      var cv = document.createElement('canvas'); cv.className = 'cascade'; cv.setAttribute('aria-hidden', 'true');
      var dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight, cw = G.cw, ch = G.ch;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      document.body.appendChild(cv);
      var ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
      casc = { cv: cv, raf: 0, running: true, hid: [], done: resolve };
      cv.addEventListener('pointerdown', skipCascade);
      var me = casc, order = game.cascade(st);
      var tr = table.getBoundingClientRect();
      var starts = order.map(function (o) {
        var el = o.slot && slotEls[o.slot];
        if (el) { var rc = el.getBoundingClientRect(); return { x: rc.left, y: rc.top }; }
        return { x: tr.left + tr.width / 2 - cw / 2, y: tr.top + ch };
      });
      loadSprites(order, cw, ch, dpr).then(function (sp) {
        if (casc !== me || !me.running) return;
        var next = 0, frame = 0, active = [], acc = 0, last = performance.now(), g = 0.55 * Math.max(0.7, H / 800), every = order.length > 60 ? 4 : 7;
        function step(now) {
          if (casc !== me || !me.running) return;
          acc = Math.min(6, acc + (now - last) / 16.667); last = now;
          while (acc >= 1) {
            acc -= 1; frame++;
            if (next < order.length && frame % every === 0) {
              var o = order[next], p = starts[next], k = next++;
              if (cardEls[o.id].style.display !== 'none') { cardEls[o.id].style.visibility = 'hidden'; me.hid.push(o.id); }
              active.push({ k: k, x: p.x, y: p.y, vx: (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 4), vy: -Math.random() * 5, age: 0 });
            }
            for (var i = active.length - 1; i >= 0; i--) {
              var a = active[i];
              a.vy += g; a.x += a.vx; a.y += a.vy; a.age++;
              if (a.y > H - ch) { a.y = H - ch; a.vy = -a.vy * 0.86; }
              ctx.drawImage(sp[a.k], a.x, a.y, cw, ch);
              if (a.x < -cw || a.x > W || a.age > 2400) active.splice(i, 1);
            }
          }
          if (next >= order.length && !active.length) { me.running = false; resolve(); return; }
          me.raf = requestAnimationFrame(step);
        }
        me.raf = requestAnimationFrame(step);
      });
    });
  }
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
