(function(){
  var route=document.body.getAttribute('data-route')||'home';
  document.querySelectorAll('nav.links a[data-route]').forEach(function(a){
    var on=a.getAttribute('data-route')===route;
    a.classList.toggle('active',on);
    if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  });
  var rl=document.querySelector('.rail-label');
  if(rl)rl.textContent=route.charAt(0).toUpperCase()+route.slice(1);
  /* legacy hash links (old shared URLs) -> real routes */
  if(location.hash.indexOf('/')===0){
    var h=location.hash.replace(/^#\/?/,'').split(/[?/]/)[0].toLowerCase();
    var map={about:'/about/',work:'/work/',services:'/services/',contact:'/contact/'};
    if(map[h]&&location.pathname!==map[h])location.replace(map[h]);
  }
})();

(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* mobile menu */
  var btn = document.getElementById('menuBtn');
  var links = document.getElementById('navLinks');
  if (btn && links) {
    var setMenu = function (open) {
      links.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? 'Close' : 'Menu';
    };
    btn.addEventListener('click', function () {
      setMenu(!links.classList.contains('open'));
    });
    links.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) setMenu(false);
    });
    /* any route change closes the menu (brand logo, footer, next-page links) */
    window.addEventListener('hashchange', function () { setMenu(false); });
    /* tap outside the header, or press Escape, to close */
    document.addEventListener('click', function (e) {
      if (!links.classList.contains('open')) return;
      if (e.target.closest && e.target.closest('header.nav')) return;
      setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('open')) {
        setMenu(false);
        btn.focus();
      }
    });
  }

  /* copy keyword */
  var copyBtn = document.getElementById('copyBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var done = function () {
        copyBtn.textContent = 'Copied ✓';
        setTimeout(function () { copyBtn.textContent = 'Copy keyword'; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText('AGENT').then(done, done);
      } else { done(); }
    });
  }
  document.getElementById('year').textContent = new Date().getFullYear();

  /* marquee: duplicate track content for a seamless loop */
  var track = document.getElementById('marqueeTrack');
  if (track) { track.innerHTML += track.innerHTML; }

  /* scroll reveal */
  var revealEls = document.querySelectorAll('.rv:not(.in)');
  if (reduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* animated counters */
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduced || isNaN(target)) { el.textContent = target + suffix; return; }
    var start = null, dur = 1400;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && !reduced) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { animateCount(en.target); cio.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  }

  /* 3D tilt + glare (desktop pointers only) — lerp-smoothed, rect cached on enter */
  if (finePointer && !reduced) {
    document.querySelectorAll('[data-tilt]').forEach(function (card) {
      var max = parseFloat(card.getAttribute('data-tilt')) || 6;
      var chips = Array.prototype.slice.call(card.querySelectorAll('[data-depth]'));
      var rect = null, rectDirty = true, hovering = false, raf = null, lastT = 0;
      var tx = 0, ty = 0, cx = 0, cy = 0; /* pointer offset, -0.5..0.5 */
      function frame(t) {
        raf = null;
        var dt = lastT ? Math.min(50, t - lastT) : 16.7; lastT = t;
        var a = 1 - Math.exp(-dt / 70);
        cx += (tx - cx) * a; cy += (ty - cy) * a;
        if (Math.abs(tx - cx) < 0.0004 && Math.abs(ty - cy) < 0.0004) { cx = tx; cy = ty; }
        card.style.transform = 'rotateY(' + (cx * max * 2).toFixed(2) + 'deg) rotateX(' + (-cy * max * 2).toFixed(2) + 'deg)';
        card.style.setProperty('--gx', ((cx + 0.5) * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', ((cy + 0.5) * 100).toFixed(1) + '%');
        chips.forEach(function (chip) {
          var d = parseFloat(chip.getAttribute('data-depth')) || 0;
          chip.style.translate = (cx * d).toFixed(1) + 'px ' + (cy * d).toFixed(1) + 'px';
        });
        if (cx !== tx || cy !== ty) { raf = requestAnimationFrame(frame); return; }
        lastT = 0;
        if (!hovering) {
          card.style.transform = '';
          chips.forEach(function (chip) { chip.style.translate = ''; });
          card.style.transition = '';
        }
      }
      function kick() { if (!raf) raf = requestAnimationFrame(frame); }
      card.addEventListener('pointerenter', function () {
        hovering = true; rectDirty = true;
        /* JS lerp owns the transform — stop the reveal/hover CSS transition fighting it */
        card.style.transition = 'border-color .4s';
      }, { passive: true });
      card.addEventListener('pointermove', function (e) {
        if (rectDirty || !rect) { rect = card.getBoundingClientRect(); rectDirty = false; }
        tx = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
        ty = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));
        kick();
      }, { passive: true });
      card.addEventListener('pointerleave', function () {
        hovering = false; tx = 0; ty = 0; kick();
      }, { passive: true });
      addEventListener('scroll', function () { rectDirty = true; }, { passive: true });
    });

    /* magnetic buttons — gentle pull, lerp-smoothed, smooth reset */
    document.querySelectorAll('.magnetic').forEach(function (el) {
      var centerX = 0, centerY = 0, rectDirty = true, hovering = false, raf = null, lastT = 0;
      var tx = 0, ty = 0, cx = 0, cy = 0;
      function frame(t) {
        raf = null;
        var dt = lastT ? Math.min(50, t - lastT) : 16.7; lastT = t;
        var a = 1 - Math.exp(-dt / 80);
        cx += (tx - cx) * a; cy += (ty - cy) * a;
        if (Math.abs(tx - cx) < 0.05 && Math.abs(ty - cy) < 0.05) { cx = tx; cy = ty; }
        el.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0)';
        if (cx !== tx || cy !== ty) { raf = requestAnimationFrame(frame); return; }
        lastT = 0;
        if (!hovering) { el.style.transform = ''; el.style.transition = ''; }
      }
      function kick() { if (!raf) raf = requestAnimationFrame(frame); }
      el.addEventListener('pointerenter', function () {
        hovering = true; rectDirty = true;
        el.style.transition = 'box-shadow .3s,filter .3s,border-color .3s,color .3s,background .3s';
      }, { passive: true });
      el.addEventListener('pointermove', function (e) {
        if (rectDirty) {
          var r = el.getBoundingClientRect();
          centerX = r.left + r.width / 2 - cx;
          centerY = r.top + r.height / 2 - cy;
          rectDirty = false;
        }
        tx = Math.max(-16, Math.min(16, (e.clientX - centerX) * 0.16));
        ty = Math.max(-10, Math.min(10, (e.clientY - centerY) * 0.22));
        kick();
      }, { passive: true });
      el.addEventListener('pointerleave', function () {
        hovering = false; tx = 0; ty = 0; kick();
      }, { passive: true });
      addEventListener('scroll', function () { rectDirty = true; }, { passive: true });
    });
  }

  /* scroll progress + active nav + timeline draw */
  var progress = document.getElementById('progress');
  var timeline = document.getElementById('timeline');
  var draw = document.getElementById('timelineDraw');
  var navAnchors = [];
  var sections = [];
  var ticking = false;
  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0) + ')';
    if (timeline && draw) {
      var r = timeline.getBoundingClientRect();
      var p = (window.innerHeight * 0.72 - r.top) / r.height;
      p = Math.max(0, Math.min(1, p));
      draw.style.height = (p * (r.height - 16)) + 'px';
    }
    var current = null;
    sections.forEach(function (sec) {
      if (sec.getBoundingClientRect().top <= window.innerHeight * 0.4) current = sec.id;
    });
    navAnchors.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* FAQ accordion */
  var faqItems = document.querySelectorAll('.faq-item');
  function setFaq(item, open) {
    var panel = item.querySelector('.faq-a');
    var q = item.querySelector('.faq-q');
    item.classList.toggle('open', open);
    q.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.style.maxHeight = open ? panel.scrollHeight + 'px' : '0px';
  }
  faqItems.forEach(function (item, i) {
    var q = item.querySelector('.faq-q');
    if (i === 0) { setFaq(item, true); }
    q.addEventListener('click', function () {
      var isOpen = item.classList.contains('open');
      faqItems.forEach(function (other) { if (other !== item) setFaq(other, false); });
      setFaq(item, !isOpen);
    });
  });
  window.addEventListener('resize', function () {
    faqItems.forEach(function (item) {
      if (item.classList.contains('open')) {
        var panel = item.querySelector('.faq-a');
        panel.style.maxHeight = panel.scrollHeight + 'px';
      }
    });
  });

  /* hero particle constellation */
  var canvas = document.getElementById('stars');
  if (canvas && !reduced) {
    var ctx = canvas.getContext('2d');
    var pts = [], W = 0, H = 0, running = true, mouse = { x: -9999, y: -9999 };
    function resize() {
      var hero = canvas.parentElement;
      if (!hero.offsetWidth) return;
      W = canvas.width = hero.offsetWidth;
      H = canvas.height = hero.offsetHeight;
      var count = Math.min(42, Math.floor(W * H / 52000));
      pts = [];
      for (var i = 0; i < count; i++) {
        pts.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 1.7 + 0.6
        });
      }
    }
    var lastT = 0;
    function frame(t) {
      if (!running) return;
      if (t && t - lastT < 33) { requestAnimationFrame(frame); return; }
      lastT = t || 0;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(201,241,107,0.75)';
        ctx.fill();
        for (var j = i + 1; j < pts.length; j++) {
          var q = pts[j];
          var dx = p.x - q.x, dy = p.y - q.y;
          var dist = dx * dx + dy * dy;
          if (dist < 16900) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = 'rgba(94,234,212,' + (0.16 * (1 - dist / 16900)).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
        var mdx = p.x - mouse.x, mdy = p.y - mouse.y;
        var mdist = mdx * mdx + mdy * mdy;
        if (mdist < 32400) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.strokeStyle = 'rgba(201,241,107,' + (0.35 * (1 - mdist / 32400)).toFixed(3) + ')';
          ctx.stroke();
        }
      }
      requestAnimationFrame(frame);
    }
    resize();
    frame();
    window.addEventListener('resize', resize);
    canvas.parentElement.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    canvas.parentElement.addEventListener('pointerleave', function () { mouse.x = -9999; mouse.y = -9999; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        var visible = entries[0].isIntersecting;
        if (visible && !running) { running = true; frame(); }
        if (!visible) running = false;
      }).observe(canvas);
    }
  }
})();

(function(){
  /* work filters */
  var filterBtns = document.querySelectorAll('.filter-btn[data-filter]');
  var workCards = document.querySelectorAll('.work[data-cat]');
  var filterGroups = document.querySelectorAll('[data-filter-group]');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.getAttribute('data-filter');
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      var vis = 0;
      workCards.forEach(function (card) {
        var showCard = (f === 'all' || card.getAttribute('data-cat') === f);
        card.classList.toggle('is-hidden', !showCard);
        card.classList.remove('pop');
        if (showCard) {
          card.style.animationDelay = (vis++ * 0.06) + 's';
          void card.offsetWidth; card.classList.add('pop'); card.classList.add('in');
        }
      });
      filterGroups.forEach(function (g) {
        var grp = g.getAttribute('data-filter-group');
        g.style.display = (f === 'all' || grp === f) ? '' : 'none';
      });
    });
  });
})();


/* ===== CREATIVE LAYER v8 ===== */
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* second marquee loop */
  var t2 = document.getElementById('marqueeTrack2');
  if (t2) t2.innerHTML += t2.innerHTML;

  /* rotating role words */
  var rot = document.getElementById('rotator');
  if (rot) {
    var words = rot.children, wi = 0;
    var fitRot = function () { rot.style.width = words[wi].scrollWidth + 'px'; };
    fitRot();
    addEventListener('resize', fitRot);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitRot);
    if (!reduced) setInterval(function () {
      var cur = words[wi];
      wi = (wi + 1) % words.length;
      var nxt = words[wi];
      fitRot();
      cur.classList.remove('on'); cur.classList.add('out');
      nxt.classList.remove('out'); nxt.classList.add('on');
      setTimeout(function () { cur.classList.remove('out'); }, 600);
    }, 2600);
  }

  /* custom cursor — dot is 1:1 with the pointer, ring trails with a fast lerp */
  if (fine && !reduced) {
    var dot = document.querySelector('.cursor-dot');
    var ring = document.querySelector('.cursor-ring');
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, shown = false;
    var scale = 1, targetScale = 1, raf = null, lastT = 0;
    function frame(t) {
      raf = null;
      var dt = lastT ? Math.min(50, t - lastT) : 16.7; lastT = t;
      var a = 1 - Math.exp(-dt / 42); /* ~0.33 per frame at 60Hz — close behind, never delayed */
      rx += (mx - rx) * a; ry += (my - ry) * a;
      scale += (targetScale - scale) * a;
      if (Math.abs(mx - rx) < 0.05 && Math.abs(my - ry) < 0.05 && Math.abs(targetScale - scale) < 0.001) {
        rx = mx; ry = my; scale = targetScale;
      }
      ring.style.transform = 'translate3d(' + (rx - 19).toFixed(2) + 'px,' + (ry - 19).toFixed(2) + 'px,0) scale(' + scale.toFixed(3) + ')';
      if (rx !== mx || ry !== my || scale !== targetScale) { raf = requestAnimationFrame(frame); }
      else { lastT = 0; }
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    addEventListener('pointermove', function (e) {
      var ev = e;
      if (e.getCoalescedEvents) {
        var coalesced = e.getCoalescedEvents();
        if (coalesced.length) ev = coalesced[coalesced.length - 1];
      }
      mx = ev.clientX; my = ev.clientY;
      if (!shown) {
        shown = true; rx = mx; ry = my;
        ring.style.transform = 'translate3d(' + (rx - 19) + 'px,' + (ry - 19) + 'px,0) scale(' + scale + ')';
        document.body.classList.add('cursor-on');
      }
      /* dot updates synchronously in the event — zero lag, control never feels lost */
      dot.style.transform = 'translate3d(' + (mx - 3.5) + 'px,' + (my - 3.5) + 'px,0)';
      kick();
    }, { passive: true });
    document.addEventListener('pointerover', function (e) {
      if (!e.target.closest) return;
      var label = e.target.closest('.preview-card,.work,.svc-row,.gallery figure,.hero-collage figure');
      var grow = e.target.closest('a,button,.filter-btn');
      ring.classList.toggle('label', !!label);
      ring.classList.toggle('grow', !!grow && !label);
      targetScale = label ? 2.16 : (grow ? 1.68 : 1); /* 82px / 64px / 38px, via transform only */
      kick();
    }, { passive: true });
    function hideCursor() { shown = false; document.body.classList.remove('cursor-on'); }
    document.documentElement.addEventListener('pointerleave', hideCursor);
    addEventListener('blur', hideCursor);
  }

  /* word-mask reveal for display headings */
  function splitWords(el) {
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          var m = document.createElement('span'); m.className = 'w-mask';
          var s = document.createElement('span'); s.textContent = part;
          m.appendChild(s); frag.appendChild(m);
        });
        el.replaceChild(frag, node);
      } else if (node.nodeType === 1 && (node.classList.contains('grad') || node.classList.contains('ghost'))) {
        var m2 = document.createElement('span'); m2.className = 'w-mask';
        var s2 = document.createElement('span');
        el.replaceChild(m2, node); s2.appendChild(node); m2.appendChild(s2);
      } else if (node.nodeType === 1 && !node.classList.contains('idx')) {
        splitWords(node);
      }
    });
    el.querySelectorAll('.w-mask > span').forEach(function (s, i) {
      s.style.transitionDelay = (i * 0.07) + 's';
    });
  }
  var heads = document.querySelectorAll('.page-title, section h2, .sub-head h3');
  if (!reduced && 'IntersectionObserver' in window) {
    heads.forEach(splitWords);
    var hio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('w-in'); hio.unobserve(en.target); }
      });
    }, { threshold: 0.35 });
    heads.forEach(function (h) { hio.observe(h); });
    /* headings on hidden pages: reveal when their page opens */
    addEventListener('hashchange', function () {
      setTimeout(function () {
        heads.forEach(function (h) {
          if (h.offsetParent !== null) h.classList.add('w-in');
        });
      }, 750);
    });
  } else {
    heads.forEach(function (h) { h.classList.add('w-in'); });
  }

  /* ghost words + hero ghost parallax on scroll */
  var ghosts = document.querySelectorAll('.ghost-word, .hero-ghost');
  if (!reduced && ghosts.length) {
    var ticking = false;
    function drift() {
      ghosts.forEach(function (g) {
        var r = g.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        var p = (innerHeight - r.top) / (innerHeight + r.height);
        var x = (p - 0.5) * -90;
        g.style.transform = g.classList.contains('hero-ghost')
          ? 'translateX(calc(-50% + ' + x.toFixed(1) + 'px))'
          : 'translateX(' + x.toFixed(1) + 'px)';
      });
      ticking = false;
    }
    addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(drift); }
    }, { passive: true });
    drift();
  }

  /* hero mouse parallax layers — lerp-smoothed */
  var hero = document.querySelector('.hero');
  if (hero && fine && !reduced) {
    var layers = [
      { el: hero.querySelector('.ring'), f: -12 },
      { el: hero.querySelector('.badge-rot'), f: 22 }
    ].filter(function (l) { return l.el; });
    var htx = 0, hty = 0, hcx = 0, hcy = 0, hRaf = null, hLastT = 0, hInside = false;
    function hFrame(t) {
      hRaf = null;
      var dt = hLastT ? Math.min(50, t - hLastT) : 16.7; hLastT = t;
      var a = 1 - Math.exp(-dt / 90);
      hcx += (htx - hcx) * a; hcy += (hty - hcy) * a;
      if (Math.abs(htx - hcx) < 0.0004 && Math.abs(hty - hcy) < 0.0004) { hcx = htx; hcy = hty; }
      layers.forEach(function (l) {
        l.el.style.translate = (hcx * l.f).toFixed(2) + 'px ' + (hcy * l.f).toFixed(2) + 'px';
      });
      if (hcx !== htx || hcy !== hty) { hRaf = requestAnimationFrame(hFrame); return; }
      hLastT = 0;
      if (!hInside) layers.forEach(function (l) { l.el.style.translate = ''; });
    }
    function hKick() { if (!hRaf) hRaf = requestAnimationFrame(hFrame); }
    hero.addEventListener('pointermove', function (e) {
      hInside = true;
      htx = e.clientX / innerWidth - 0.5;
      hty = e.clientY / innerHeight - 0.5;
      hKick();
    }, { passive: true });
    hero.addEventListener('pointerleave', function () {
      hInside = false; htx = 0; hty = 0; hKick();
    }, { passive: true });
  }
})();


/* ===== CREATIVE LAYER v9 ===== */
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* spotlight glow following cursor — transform only, rect cached */
  if (fine && !reduced) {
    var scrollV = 0;
    addEventListener('scroll', function () { scrollV++; }, { passive: true });
    document.querySelectorAll('.glass-card,.tile,.svc-row,.profile,.exp,.edu li,.preview-card').forEach(function (el) {
      el.classList.add('spot');
      var clip = document.createElement('span'); clip.className = 'spot-clip'; clip.setAttribute('aria-hidden', 'true');
      var g = document.createElement('span'); g.className = 'spot-glow'; g.setAttribute('aria-hidden', 'true');
      clip.appendChild(g); el.appendChild(clip);
      var rect = null, seenV = -1, raf = null, px = 0, py = 0;
      el.addEventListener('pointerenter', function () { seenV = -1; }, { passive: true });
      el.addEventListener('pointermove', function (e) {
        if (!rect || seenV !== scrollV) { rect = el.getBoundingClientRect(); seenV = scrollV; }
        px = e.clientX - rect.left; py = e.clientY - rect.top;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = null;
          g.style.transform = 'translate3d(' + (px - 210).toFixed(1) + 'px,' + (py - 210).toFixed(1) + 'px,0)';
        });
      }, { passive: true });
    });
  }

  /* vertical side labels from section headings */
  document.querySelectorAll('section.wrap').forEach(function (sec) {
    var h = sec.querySelector('h2');
    if (!h || sec.querySelector('.side-label')) return;
    var lab = document.createElement('span'); lab.className = 'side-label'; lab.setAttribute('aria-hidden','true');
    var inner = document.createElement('span'); inner.textContent = h.textContent.trim();
    lab.appendChild(inner); sec.appendChild(lab);
  });

  /* featured rail: hint + drag to scroll */
  var railGrid = document.querySelector('.rail-sec .preview-grid');
  if (railGrid) {
    var hint = document.createElement('p'); hint.className = 'rail-hint'; hint.setAttribute('aria-hidden','true');
    hint.textContent = 'Drag / scroll →';
    railGrid.parentElement.insertBefore(hint, railGrid);
    if (fine && !reduced) {
      var down = false, startX = 0, startL = 0, moved = false;
      railGrid.addEventListener('pointerdown', function (e) {
        down = true; moved = false; startX = e.clientX; startL = railGrid.scrollLeft;
        railGrid.classList.add('dragging');
      });
      addEventListener('pointermove', function (e) {
        if (!down) return;
        var dx = e.clientX - startX;
        if (Math.abs(dx) > 6) moved = true;
        railGrid.scrollLeft = startL - dx;
      }, { passive: true });
      addEventListener('pointerup', function () { down = false; railGrid.classList.remove('dragging'); });
      railGrid.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
    }
  }

  /* statement word-by-word fill on scroll */
  var st = document.getElementById('statement');
  var stWords = [];
  if (st) {
    (function wrap(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w'; w.textContent = part;
            frag.appendChild(w); stWords.push(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) { wrap(n); }
      });
    })(st);
    if (reduced) stWords.forEach(function (w) { w.classList.add('lit'); });
  }

  /* progress rail label per page */
  var railLabel = document.querySelector('.rail-label');
  var NAMES = { home:'Home', about:'About', work:'Work', services:'Services', contact:'Contact' };
  function railName() {
    var h = (location.hash || '').replace(/^#\/?/, '').split(/[?/]/)[0].toLowerCase();
    if (railLabel) railLabel.textContent = NAMES[h] || 'Home';
  }
  addEventListener('hashchange', railName); railName();

  /* scroll-driven: hero portrait, statement fill, rail, image parallax */
  var hero = document.querySelector('.hero');
  var railFill = document.querySelector('.rail-fill');
  var railPct = document.querySelector('.rail-pct');
  var parallaxImgs = Array.prototype.slice.call(document.querySelectorAll('.tile-photo img,.hero-collage img,.about-photo img'));
  var ticking = false;
  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - innerHeight;
    var p = max > 0 ? Math.max(0, Math.min(1, scrollY / max)) : 0;
    if (railFill) railFill.style.transform = 'scaleY(' + p + ')';
    if (railPct) { var pct = Math.round(p * 100) + '%'; if (railPct.textContent !== pct) railPct.textContent = pct; }
    if (!reduced) {
      if (hero && hero.offsetParent !== null) {
        var hp = Math.max(0, Math.min(1, scrollY / Math.max(1, hero.offsetHeight * 0.85)));
        hero.style.setProperty('--heroP', hp.toFixed(3));
      }
      if (st && st.offsetParent !== null && stWords.length) {
        var r = st.getBoundingClientRect();
        var sp = (innerHeight * 0.88 - r.top) / (innerHeight * 0.62);
        sp = Math.max(0, Math.min(1, sp));
        var lit = Math.round(sp * stWords.length);
        stWords.forEach(function (w, i) { w.classList.toggle('lit', i < lit); });
      }
      parallaxImgs.forEach(function (img) {
        if (img.offsetParent === null && img.getBoundingClientRect().height === 0) return;
        var r2 = img.parentElement.getBoundingClientRect();
        if (r2.bottom < 0 || r2.top > innerHeight) return;
        var pp = (innerHeight - r2.top) / (innerHeight + r2.height) - 0.5;
        img.style.translate = '0 ' + (pp * -34).toFixed(1) + 'px';
      });
    }
    ticking = false;
  }
  addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  addEventListener('hashchange', function () { setTimeout(onScroll, 60); });
  onScroll();
})();


/* ===== HERO v10 — pointer parallax + portrait tilt (desktop only) ===== */
(function () {
  var hero = document.querySelector('.hero');
  if (!hero) return;
  var rot = document.getElementById('rotator');
  if (rot) {
    var fitRot = function () {
      var on = rot.querySelector('.on') || rot.children[0];
      if (!on) return;
      var range = document.createRange();
      range.selectNodeContents(on);
      var w = range.getBoundingClientRect().width;
      if (w > 0) rot.style.width = Math.ceil(w) + 'px';
    };
    fitRot();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitRot);
    window.addEventListener('resize', fitRot);
    if ('MutationObserver' in window) {
      new MutationObserver(fitRot).observe(rot, { attributes: true, subtree: true, attributeFilter: ['class'] });
    }
  }
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || reduced) return;
  var tilt = hero.querySelector('.hx-tilt');
  var fig = hero.querySelector('.hx-portrait');
  var tx = 0, ty = 0, cx = 0, cy = 0, raf = null, lastT = 0, inside = false, figRect = null;
  function frame(t) {
    raf = null;
    var dt = lastT ? Math.min(50, t - lastT) : 16.7; lastT = t;
    var a = 1 - Math.exp(-dt / 75);
    cx += (tx - cx) * a; cy += (ty - cy) * a;
    if (Math.abs(tx - cx) < 0.0004 && Math.abs(ty - cy) < 0.0004) { cx = tx; cy = ty; }
    hero.style.setProperty('--hxPx', (cx * 16).toFixed(2) + 'px');
    hero.style.setProperty('--hxPy', (cy * 12).toFixed(2) + 'px');
    if (tilt) {
      tilt.style.transform =
        'translate3d(' + (cx * -10).toFixed(2) + 'px,' + (cy * -8).toFixed(2) + 'px,0)' +
        ' rotateY(' + (cx * 5).toFixed(2) + 'deg) rotateX(' + (-cy * 4).toFixed(2) + 'deg)';
    }
    if (fig && figRect) {
      fig.style.setProperty('--gx', ((((cx + 0.5) * window.innerWidth - figRect.left) / figRect.width) * 100).toFixed(1) + '%');
      fig.style.setProperty('--gy', ((((cy + 0.5) * window.innerHeight - figRect.top) / figRect.height) * 100).toFixed(1) + '%');
    }
    if (cx !== tx || cy !== ty) { raf = requestAnimationFrame(frame); return; }
    lastT = 0;
    if (!inside) {
      hero.style.setProperty('--hxPx', '0px');
      hero.style.setProperty('--hxPy', '0px');
      if (tilt) tilt.style.transform = '';
    }
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  hero.addEventListener('pointerenter', function () {
    if (fig) figRect = fig.getBoundingClientRect();
  }, { passive: true });
  hero.addEventListener('pointermove', function (e) {
    inside = true;
    tx = e.clientX / window.innerWidth - 0.5;
    ty = e.clientY / window.innerHeight - 0.5;
    kick();
  }, { passive: true });
  hero.addEventListener('pointerleave', function () {
    inside = false; tx = 0; ty = 0; kick();
  }, { passive: true });
})();


/* ===== PAGES v11 — category tags, header parallax, spotlight ===== */
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* work category tags */
  var CAT = { ai: 'AI & SaaS', platforms: 'Platform', client: 'Client site' };
  document.querySelectorAll('.work[data-cat] .meta').forEach(function (meta) {
    var card = meta.closest('.work');
    var label = CAT[card.getAttribute('data-cat')];
    if (!label || meta.querySelector('.cat-tag')) return;
    var tag = document.createElement('span');
    tag.className = 'cat-tag';
    tag.textContent = label;
    meta.insertBefore(tag, meta.firstChild);
  });

  /* spotlight glow on the new tiles — transform only, rect cached */
  if (fine && !reduced) {
    var scrollV = 0;
    addEventListener('scroll', function () { scrollV++; }, { passive: true });
    document.querySelectorAll('.quickfacts div,.dnode,.ph-stat,.next-page').forEach(function (el) {
      if (el.classList.contains('spot')) return;
      el.classList.add('spot');
      var clip = document.createElement('span'); clip.className = 'spot-clip'; clip.setAttribute('aria-hidden', 'true');
      var g = document.createElement('span'); g.className = 'spot-glow'; g.setAttribute('aria-hidden', 'true');
      clip.appendChild(g); el.appendChild(clip);
      var rect = null, seenV = -1, raf = null, px = 0, py = 0;
      el.addEventListener('pointerenter', function () { seenV = -1; }, { passive: true });
      el.addEventListener('pointermove', function (e) {
        if (!rect || seenV !== scrollV) { rect = el.getBoundingClientRect(); seenV = scrollV; }
        px = e.clientX - rect.left; py = e.clientY - rect.top;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = null;
          g.style.transform = 'translate3d(' + (px - 210).toFixed(1) + 'px,' + (py - 210).toFixed(1) + 'px,0)';
        });
      }, { passive: true });
    });

    /* page-header pointer parallax (chips + collage layers) — lerp-smoothed */
    document.querySelectorAll('.page-hero').forEach(function (heroEl) {
      var tx = 0, ty = 0, cx = 0, cy = 0, raf = null, lastT = 0, inside = false;
      function frame(t) {
        raf = null;
        var dt = lastT ? Math.min(50, t - lastT) : 16.7; lastT = t;
        var a = 1 - Math.exp(-dt / 90);
        cx += (tx - cx) * a; cy += (ty - cy) * a;
        if (Math.abs(tx - cx) < 0.0004 && Math.abs(ty - cy) < 0.0004) { cx = tx; cy = ty; }
        heroEl.style.setProperty('--ppx', (cx * 15).toFixed(2) + 'px');
        heroEl.style.setProperty('--ppy', (cy * 11).toFixed(2) + 'px');
        if (cx !== tx || cy !== ty) { raf = requestAnimationFrame(frame); return; }
        lastT = 0;
        if (!inside) {
          heroEl.style.setProperty('--ppx', '0px');
          heroEl.style.setProperty('--ppy', '0px');
        }
      }
      function kick() { if (!raf) raf = requestAnimationFrame(frame); }
      heroEl.addEventListener('pointermove', function (e) {
        inside = true;
        tx = e.clientX / window.innerWidth - 0.5;
        ty = e.clientY / window.innerHeight - 0.5;
        kick();
      }, { passive: true });
      heroEl.addEventListener('pointerleave', function () {
        inside = false; tx = 0; ty = 0; kick();
      }, { passive: true });
    });
  }
})();


/* ===== PERF — pause CSS animations in sections that are off-screen ===== */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      en.target.classList.toggle('anim-off', !en.isIntersecting);
    });
  }, { rootMargin: '120px 0px' });
  document.querySelectorAll('.hero,.page-hero,section,.marquee,.marquee-wrap,.tile-marquee').forEach(function (el) {
    io.observe(el);
  });
})();
/* safety: never leave reveal-animated content hidden if IO/animation stalls */
setTimeout(function(){
  document.querySelectorAll('.rv:not(.in)').forEach(function(el){
    var r=el.getBoundingClientRect();
    if(r.top<window.innerHeight*1.2)el.classList.add('in');
  });
  document.querySelectorAll('.page-title,.hero h1').forEach(function(el){el.classList.add('w-in');});
},1800);
