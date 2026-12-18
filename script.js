/* AI-assisted development and debugging: DFS traversal, validation, and embedded navigation. */
/* DFS & Topological Sort - interactive presentation engine.
   All animations execute the real algorithm and replay computed state snapshots. */
(function (root) {
  'use strict';

  const COURSES = {
    A: 'Intro to Programming',
    B: 'Discrete Mathematics',
    C: 'Linear Algebra',
    D: 'Data Structures',
    E: 'Algorithms',
    F: 'Probability and Statistics',
    G: 'Machine Learning'
  };

  const BASE = {
    A: ['D'],
    B: ['D', 'F'],
    C: ['G'],
    D: ['E'],
    E: ['G'],
    F: ['G'],
    G: []
  };

  const POS = { A:[105,75], B:[105,235], C:[105,395], D:[365,75], E:[625,75], F:[365,315], G:[760,315] };

  const nm = v => (COURSES[v] ? COURSES[v] : v);
  const LONG = v => (COURSES[v] ? v + ' (' + COURSES[v] + ')' : v);

  function vertices(g) {
    const s = new Set(Object.keys(g));
    Object.values(g).forEach(arr => arr.forEach(v => s.add(v)));
    return [...s];
  }

  function run(graph) {
    const order = vertices(graph);
    const st = {};
    const stack = [];
    const fin = [];
    const tree = [];
    const snaps = [];

    order.forEach(v => { st[v] = 'W'; });

    const snap = o => snaps.push(Object.assign({
      step: snaps.length,
      cur: null,
      edge: null,
      line: 0,
      text: '',
      cycle: null,
      cycleEdge: null,
      result: null,
      stack: stack.slice(),
      state: Object.assign({}, st),
      fin: fin.slice(),
      tree: tree.map(e => e.slice())
    }, o));

    let found = null;
    snap({
      action: 'Initialise',
      line: 1,
      text: 'Every course starts WHITE (unvisited). The finishing list is empty.'
    });

    function visit(u) {
      st[u] = 'G';
      stack.push(u);
      snap({
        cur: u,
        action: 'Enter vertex, mark GRAY, push call',
        line: 7,
        text: 'DFS enters ' + nm(u) + ' and marks it GRAY (active). A recursive call is pushed onto the stack.'
      });

      for (const v of (graph[u] || [])) {
        snap({
          cur: u,
          edge: [u, v],
          action: 'Examine edge ' + u + ' \u2192 ' + v,
          line: 8,
          text: 'DFS examines prerequisite edge ' + u + ' \u2192 ' + v + ' (' + nm(u) + ' before ' + nm(v) + ').'
        });

        if (st[v] === 'G') {
          const cyc = stack.slice(stack.indexOf(v)).concat(v);
          found = { cycle: cyc, edge: [u, v] };
          snap({
            cur: u,
            edge: [u, v],
            action: 'GRAY neighbour: cycle found',
            line: 9,
            cycle: cyc,
            cycleEdge: [u, v],
            text: 'Cycle Detected! ' + nm(v) + ' is already GRAY (still on the active path). Cycle: ' + cyc.join(' \u2192 ') + '.'
          });
          return true;
        }

        if (st[v] === 'W') {
          tree.push([u, v]);
          snap({
            cur: u,
            edge: [u, v],
            action: 'Enter unvisited neighbour',
            line: 10,
            text: nm(v) + ' is WHITE (unvisited), so DFS goes deeper into ' + v + '.'
          });
          if (visit(v)) return true;
          snap({
            cur: u,
            action: 'Backtrack to ' + u,
            line: 10,
            text: 'Backtracked to ' + nm(u) + '. DFS checks any remaining outgoing neighbours.'
          });
        } else {
          snap({
            cur: u,
            edge: [u, v],
            action: 'BLACK neighbour: skip',
            line: 10,
            text: nm(v) + ' is already BLACK (finished). DFS skips it (shared dependency, not a cycle).'
          });
        }
      }

      snap({
        cur: u,
        action: 'No unexplored neighbours',
        line: 11,
        text: nm(u) + ' has no remaining unexplored neighbours. DFS is ready to finish ' + u + '.'
      });

      stack.pop();
      st[u] = 'B';
      snap({
        cur: u,
        action: 'Mark BLACK, pop call',
        line: 11,
        text: nm(u) + ' is marked BLACK (completed) and its call is popped from the stack.'
      });

      fin.push(u);
      snap({
        cur: u,
        action: 'Append to finishing list',
        line: 12,
        text: nm(u) + ' is appended to the finishing list after all courses reachable from it have finished.'
      });
      return false;
    }

    for (const v of order) {
      if (st[v] === 'W') {
        snap({
          cur: v,
          action: 'Start new DFS tree',
          line: 4,
          text: 'Next unvisited course in input order: ' + nm(v) + '. DFS starts a new tree here.'
        });
        if (visit(v)) break;
      }
    }

    if (found) return { snaps, cycle: found, order: null, vertices: order };

    const result = fin.slice().reverse();
    snap({
      action: 'Reverse the finishing list',
      line: 5,
      text: 'Reversing the finishing list puts every prerequisite before the courses that depend on it.',
      result
    });

    const ok = verify(result, graph);
    snap({
      action: 'Validate ordering',
      line: 5,
      result,
      text: ok.ok
        ? 'Validation passed: every course appears once and every prerequisite comes before its course.'
        : 'Validation FAILED: ' + ok.why
    });

    return { snaps, cycle: null, order: result, vertices: order };
  }

  function verify(order, g) {
    const vs = vertices(g);
    if (order.length !== vs.length) {
      return { ok: false, why: 'Expected ' + vs.length + ' courses, got ' + order.length + '.' };
    }
    const chosen = new Set(order);
    if (chosen.size !== vs.length || !vs.every(v => chosen.has(v))) {
      return { ok: false, why: 'Order must contain each course exactly once.' };
    }
    const pos = {};
    order.forEach((v, i) => { pos[v] = i; });
    for (const u in g) {
      for (const v of g[u]) {
        if (!(pos[u] < pos[v])) {
          return {
            ok: false,
            why: u + ' \u2192 ' + v + ' violated (' + nm(u) + ' must come before ' + nm(v) + ').',
            badEdge: [u, v]
          };
        }
      }
    }
    return { ok: true };
  }

  const API = { run, verify, vertices, BASE, COURSES };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.DFSTopo = API;
  if (typeof document === 'undefined') return;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, a, p) => {
    const e = document.createElementNS(NS, t);
    for (const k in a || {}) e.setAttribute(k, a[k]);
    if (p) p.appendChild(e);
    return e;
  };
  const CARD_W = 166, CARD_H = 82;
  const R = 26;
  const GLYPH = { W: '\u25CB', G: '\u25D0', B: '\u25CF' };
  const WORD = { W: 'WHITE', G: 'GRAY', B: 'BLACK' };

  function edgePath(posMap, u, v, curved, cardW=CARD_W, cardH=CARD_H) {
    const [x1,y1]=posMap[u], [x2,y2]=posMap[v], dx=x2-x1, dy=y2-y1, d=Math.hypot(dx,dy)||1;
    const ux=dx/d, uy=dy/d;
    const start=Math.min((cardW/2)/Math.max(Math.abs(ux),.001),(cardH/2)/Math.max(Math.abs(uy),.001))+5;
    const end=start+8, sx=x1+ux*start, sy=y1+uy*start, ex=x2-ux*end, ey=y2-uy*end;
    if(curved){const cx=(x1+x2)/2+40, cy=Math.min(y1,y2)-145; return 'M'+sx+','+sy+' Q'+cx+','+cy+' '+ex+','+ey;}
    return 'M'+sx+','+sy+' L'+ex+','+ey;
  }

  function drawGraph(svg, g, opt) {
    opt=opt||{}; const posMap=opt.pos||POS, cardW=opt.cardW||CARD_W, cardH=opt.cardH||CARD_H;
    svg.textContent=''; const defs=el('defs',{},svg);
    [['n','#64748B'],['a','#FBBF24'],['t','#34D399'],['e','#F87171']].forEach(([id,c])=>{
      const m=el('marker',{id:(opt.pfx||'')+'ar'+id,viewBox:'0 0 10 10',refX:9,refY:5,markerUnits:'userSpaceOnUse',markerWidth:13,markerHeight:13,orient:'auto'},defs);
      el('path',{d:'M0,0 L10,5 L0,10 z',fill:c},m);
    });
    const es={};
    for(const u in g) g[u].forEach(v=>{
      es[u+v]=el('path',{d:edgePath(posMap,u,v,u==='G'&&v==='D',cardW,cardH),class:'edge',fill:'none','marker-end':'url(#'+(opt.pfx||'')+'arn)'},svg);
      es[u+v].dataset.u=u; es[u+v].dataset.v=v;
    });
    const ns={};
    vertices(g).forEach(v=>{
      const [x,y]=posMap[v], grp=el('g',{class:'node W',transform:'translate('+x+','+y+')'},svg);
      el('rect',{class:'card',x:-cardW/2,y:-cardH/2,width:cardW,height:cardH,rx:13},grp);
      el('text',{class:'nid',x:-cardW/2+22,y:-cardH/2+25},grp).textContent=v;
      const words=nm(v).split(' '), lines=[]; let line='';
      words.forEach(w=>{if((line+' '+w).trim().length>20&&line){lines.push(line);line=w;}else line=(line+' '+w).trim();}); if(line)lines.push(line);
      const label=el('text',{class:'ncourse',x:0,y:lines.length>1?-2:4},grp);
      lines.slice(0,2).forEach((part,i)=>el('tspan',{x:0,dy:i===0?0:14},label).textContent=part);
      el('text',{class:'nstate',x:0,y:cardH/2-8},grp).textContent=GLYPH.W+' WHITE'; ns[v]=grp;
    });
    return {es,ns,pfx:opt.pfx||''};
  }

  function paint(h, s) {
    for (const v in h.ns) {
      const st = s ? s.state[v] : 'W';
      h.ns[v].setAttribute('class',
        'node ' + st + (s && s.cur === v ? ' cur' : '') + (s && s.cycle && s.cycle.includes(v) ? ' cyc' : ''));
      $('.nstate', h.ns[v]).textContent = GLYPH[st] + ' ' + WORD[st];
    }
    for (const k in h.es) {
      const e = h.es[k], u = e.dataset.u, v = e.dataset.v;
      let c = 'edge', m = 'n';
      if (s && s.tree.some(t => t[0] === u && t[1] === v)) { c += ' tree'; m = 't'; }
      if (s && s.edge && s.edge[0] === u && s.edge[1] === v) { c += ' act'; m = 'a'; }
      if (s && s.cycle) {
        for (let i = 0; i < s.cycle.length - 1; i++) {
          if (s.cycle[i] === u && s.cycle[i + 1] === v) { c += ' bad'; m = 'e'; }
        }
      }
      e.setAttribute('class', c);
      e.setAttribute('marker-end', 'url(#' + h.pfx + 'ar' + m + ')');
    }
  }

  function stackFrames(arr) {
    if(!arr||!arr.length) return '<div class="stack-empty">Stack is empty</div>';
    return '<div class="stack-visual">'+arr.slice().reverse().map((v,i)=>'<div class="stack-frame"><span class="frame-name">'+v+' · '+nm(v)+'</span><span class="frame-meta">'+(i===0?'TOP':'FRAME')+'</span></div>').join('')+'</div>';
  }

  function chips(arr, cls) {
    return arr.length
      ? arr.map(v => '<span class="chip ' + (cls || '') + '" title="' + nm(v) + '">' + v + '</span>').join('')
      : '<span class="muted">empty</span>';
  }

  function mini(svgId, g, pfx) {
    const s = $(svgId);
    if (s) {
      const h = drawGraph(s, g, { pfx });
      paint(h, null);
      return h;
    }
  }
  const CYC = Object.assign({}, BASE, { G: ['D'] });
  const hero=mini('#hero-graph', BASE, 'h');
  const frames=run(BASE).snaps.filter(s=>/^Enter vertex|^Append to finishing|^Reverse/.test(s.action));
  Object.values(hero.ns).forEach(g=>{
    $('.ncourse',g).remove();$('.nstate',g).style.display='none';
    const id=$('.nid',g);id.setAttribute('x',0);id.setAttribute('y',11);
    el('title',{},g).textContent=nm(id.textContent);
  });
  let frame=0, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  function showHero(){
    const s=frames[frame];paint(hero,s);
    $('#trace').textContent=s.result?'Study order  '+s.result.join(' → '):s.stack.length?'Active path  '+s.stack.join(' → '):'Finished  '+s.fin.join(' · ');
    $('#toggle-live').textContent=playing?'Pause':'Play';
  }
  showHero();
  $('#toggle-live').onclick=()=>{playing=!playing;showHero()};
  setInterval(()=>{if(playing&&!document.hidden&&!$('#s-title').hidden){frame=(frame+1)%frames.length;showHero()}},1550);
  $$('.slide').forEach((section,i)=>{
    if(!i)return;
    const tag=document.createElement('div');tag.className='eyebrow';
    tag.textContent=String(i+1).padStart(2,'0')+'  /  '+section.dataset.title;
    section.prepend(tag);
  });
  mini('#g-fund', BASE, 'f');
  mini('#g-dag', BASE, 'd');
  const hc = mini('#g-cyc', CYC, 'c');
  if (hc) paint(hc, run(CYC).snaps.slice(-1)[0]);

  /* Section 05: Mini DFS Demo */
  const MINI_G = { A: ['D'], B: ['D'], D: ['E'], E: ['G'], G: [] };
  const MINI_POS = { A:[100,90], B:[100,235], D:[290,160], E:[475,160], G:[660,160] };
  const miniRun = run(MINI_G);
  const miniState = { idx: -1, timer: null, h: null };
  const mSvg = $('#dfs-mini-svg');
  if (mSvg) {
    miniState.h = drawGraph(mSvg, MINI_G, { pfx: 'm', pos: MINI_POS, r: 22 });
    const renderMini = () => {
      const s = miniRun.snaps[miniState.idx] || null;
      paint(miniState.h, s);
      const disc = [];
      for (let i = 0; i <= miniState.idx; i++) {
        const sn = miniRun.snaps[i];
        if (/^Enter vertex/.test(sn.action)) disc.push(sn.cur);
      }
      $('#m-disc').innerHTML = chips(disc);
      $('#m-fin').innerHTML = chips(s ? s.fin : [], 'b');
      $('#m-msg').textContent = s ? s.text : 'Press Step to watch DFS plunge deep before finishing.';
    };
    const stopMini = () => {
      if (miniState.timer) { clearInterval(miniState.timer); miniState.timer = null; }
      $('#m-play').textContent = 'Play';
    };
    const stepMini = () => {
      if (miniState.idx < miniRun.snaps.length - 1) { miniState.idx++; renderMini(); }
      else stopMini();
    };
    $('#m-step').onclick = () => { stopMini(); stepMini(); };
    $('#m-reset').onclick = () => { stopMini(); miniState.idx = -1; renderMini(); };
    $('#m-play').onclick = () => {
      if (miniState.timer) { stopMini(); return; }
      if (miniState.idx >= miniRun.snaps.length - 1) miniState.idx = -1;
      $('#m-play').textContent = 'Pause';
      stepMini();
      miniState.timer = setInterval(stepMini, 650);
    };
    renderMini();
  }

  /* Section 06: Synchronized Stack Demo */
  const baseRun = run(BASE);
  const branchEnd = baseRun.snaps.findIndex(s => s.fin.includes('A'));
  const stackBranchSnaps = baseRun.snaps.slice(1, branchEnd + 1);
  const stackDemo = { idx: -1, timer: null };
  const renderStackDemo = () => {
    const s = stackDemo.idx >= 0 ? stackBranchSnaps[stackDemo.idx] : null;
    $('#st-demo-op').textContent = s ? s.action : 'Ready';
    $('#st-demo-cur').textContent = s && s.cur ? LONG(s.cur) : '\u2013';
    $('#st-demo-stack').innerHTML = stackFrames(s ? s.stack : []);
    $('#st-demo-fin').innerHTML = s ? chips(s.fin, 'b') : '<span class="muted">empty</span>';
    $('#st-demo-msg').textContent = s ? s.text : 'Step through the first branch (A \u2192 D \u2192 E \u2192 G) to watch the stack grow and shrink.';
  };
  const stopStackDemo = () => {
    if (stackDemo.timer) { clearInterval(stackDemo.timer); stackDemo.timer = null; }
    $('#st-play-btn').textContent = 'Play Branch';
  };
  const stepStackDemo = () => {
    if (stackDemo.idx < stackBranchSnaps.length - 1) { stackDemo.idx++; renderStackDemo(); }
    else stopStackDemo();
  };
  if ($('#st-step-btn')) {
    $('#st-step-btn').onclick = () => { stopStackDemo(); stepStackDemo(); };
    $('#st-reset-btn').onclick = () => { stopStackDemo(); stackDemo.idx = -1; renderStackDemo(); };
    $('#st-play-btn').onclick = () => {
      if (stackDemo.timer) { stopStackDemo(); return; }
      if (stackDemo.idx >= stackBranchSnaps.length - 1) stackDemo.idx = -1;
      $('#st-play-btn').textContent = 'Pause';
      stepStackDemo();
      stackDemo.timer = setInterval(stepStackDemo, 750);
    };
    renderStackDemo();
  }

  /* Section 07: Interactive Cycle Comparison */
  let cycCompareMode = false;
  const renderCycCompare = () => {
    const svg = $('#cyc-comp-svg');
    if (!svg) return;
    const g = cycCompareMode ? CYC : BASE;
    const h = drawGraph(svg, g, { pfx: 'cc' });
    const snaps = run(g).snaps;
    const snap = cycCompareMode
      ? snaps[snaps.length - 1]
      : snaps.find(s => s.edge && s.edge[0] === 'F' && s.edge[1] === 'G') || snaps[snaps.length - 1];
    paint(h, snap);
    $('#cyc-toggle').textContent = cycCompareMode
      ? 'Show Acyclic Case (F \u2192 G BLACK)'
      : 'Show Cyclic Case (G \u2192 D GRAY)';
    $('#cyc-comp-text').innerHTML = cycCompareMode
      ? '<b>Cyclic case:</b> Edge <code>G &rarr; D</code> meets GRAY vertex <code>D</code> on the active path, closing cycle <code>D &rarr; E &rarr; G &rarr; D</code>.'
      : '<b>Acyclic case:</b> Edge <code>F &rarr; G</code> meets BLACK vertex <code>G</code> (already finished), so DFS safely skips it.';
  };
  if ($('#cyc-toggle')) {
    $('#cyc-toggle').onclick = () => { cycCompareMode = !cycCompareMode; renderCycCompare(); };
    renderCycCompare();
  }

  /* Section 08 & 09: Transformation chain + Worked Example Log */
  const lastBase = baseRun.snaps[baseRun.snaps.length - 1];
  const discOrder = [];
  baseRun.snaps.forEach(s => { if (/^Enter vertex/.test(s.action)) discOrder.push(s.cur); });
  if ($('#chain')) {
    $('#chain').innerHTML =
      '<div><b>Discovery order</b>' + chips(discOrder) + '</div>' +
      '<div><b>Finishing list</b>' + chips(lastBase.fin, 'b') + '</div>' +
      '<div><b>Reversed = study order</b>' + chips(lastBase.result, 'ok') + '</div>';
  }
  const logRowsHtml = snaps => snaps.map(s =>
    '<tr><td>' + (s.step + 1) + '</td><td>' + (s.cur || '\u2013') + '</td><td>' +
    (s.edge ? s.edge[0] + '\u2192' + s.edge[1] : '\u2013') + '</td><td>' + s.action + '</td><td>' +
    (s.stack.join(' ') || '\u2013') + '</td><td>' +
    Object.keys(s.state).map(v => v + ':' + s.state[v]).join(' ') + '</td><td>' +
    (s.fin.join(' ') || '\u2013') + '</td></tr>'
  ).join('');
  if ($('#worked-log tbody')) {
    $('#worked-log tbody').innerHTML = logRowsHtml(baseRun.snaps);
  }

  /* Section 10: Interactive Algorithm Laboratory */
  const lab = { cyc: false, snaps: [], idx: -1, timer: null, h: null, res: null };
  const graphNow = () => (lab.cyc ? CYC : BASE);
  const PSEUDO = [
    'TOPO-SORT(G):',
    '  state[v] = WHITE for all v; finished = []',
    '  ',
    '  for v in V:',
    '    if state[v] == WHITE: VISIT(v)',
    '  return reverse(finished)',
    'VISIT(u):',
    '  state[u] = GRAY; push u',
    '  for v in adj[u]: examine u\u2192v',
    '    if state[v] == GRAY: CYCLE, stop',
    '    if state[v] == WHITE: VISIT(v)  (else skip)',
    '  state[u] = BLACK; pop u',
    '  finished.append(u)'
  ];
  const LINEMAP = { 1: 1, 4: 4, 5: 5, 7: 7, 8: 8, 9: 9, 10: 10, 11: 11, 12: 12 };

  function stopTimer() {
    if (lab.timer) { clearInterval(lab.timer); lab.timer = null; }
    $('#b-play').textContent = 'Play';
  }

  function rebuild() {
    stopTimer();
    lab.res = run(graphNow());
    lab.snaps = lab.res.snaps;
    lab.idx = -1;
    lab.h = drawGraph($('#lab-svg'), graphNow(), { pfx: 'l' });
    $('#log tbody').innerHTML = logRowsHtml(lab.snaps);
    show();
  }

  function show() {
    const s = lab.snaps[lab.idx] || null;
    const n = lab.snaps.length;
    paint(lab.h, s);
    $('#st-step').textContent = (s ? s.step + 1 : 0) + ' / ' + n;
    $('#st-cur').textContent = s && s.cur ? LONG(s.cur) : '\u2013';
    $('#st-op').textContent = s ? s.action : 'Press Start';
    $('#st-stack').innerHTML = stackFrames(s ? s.stack : []);
    const all = lab.res.vertices, S = s ? s.state : null;
    $('#st-white').innerHTML = chips(all.filter(v => !S || S[v] === 'W'));
    $('#st-gray').innerHTML = chips(all.filter(v => S && S[v] === 'G'), 'g');
    $('#st-black').innerHTML = chips(all.filter(v => S && S[v] === 'B'), 'b');
    $('#st-fin').innerHTML = chips(s ? s.fin : [], 'b');
    $('#st-final').innerHTML = s && s.result ? chips(s.result, 'ok') : '<span class="muted">not yet</span>';
    $('#explain').textContent = s ? s.text : 'Press Start (or Next Step) to run DFS on the prerequisite graph. Every step is computed by the real algorithm.';

    $$('#pseudo li').forEach((li, i) =>
      li.classList.toggle('on', !!s && LINEMAP[s.line] !== undefined && i === LINEMAP[s.line])
    );

    const msg = $('#lab-msg');
    msg.className = 'msg';
    if (s && s.cycle) {
      msg.classList.add('bad');
      msg.innerHTML = '<strong>\u2716 Cycle Detected!</strong> Path: ' + s.cycle.join(' \u2192 ') +
        '. The edge ' + s.cycleEdge[0] + ' \u2192 ' + s.cycleEdge[1] +
        ' leads to a GRAY vertex. A valid study order is impossible because these courses depend on each other in a cycle. No order is shown.';
    } else if (s && s.result && /passed/.test(s.text)) {
      msg.classList.add('good');
      msg.innerHTML = '<strong>\u2714 Valid study order.</strong> All prerequisite constraints are satisfied. Other valid orders also exist (for example, A before B, or C placed later).';
    } else {
      msg.textContent = '';
    }

    $$('#log tbody tr').forEach((tr, i) => tr.classList.toggle('on', s && i === s.step));
    $('#b-prev').disabled = lab.idx <= 0;
    $('#b-next').disabled = lab.idx >= n - 1;
    $('#b-cyc').textContent = lab.cyc ? 'Remove Cycle' : 'Add Cycle (G \u2192 D)';
  }

  const next = () => { if (lab.idx < lab.snaps.length - 1) { lab.idx++; show(); } else stopTimer(); };
  const prev = () => { if (lab.idx > 0) { lab.idx--; show(); } };
  const speed = () => 1600 - 150 * +$('#speed').value;

  function play() {
    if (lab.timer) { stopTimer(); return; }
    if (lab.idx >= lab.snaps.length - 1) lab.idx = -1;
    $('#b-play').textContent = 'Pause';
    next();
    lab.timer = setInterval(() => { if (lab.idx >= lab.snaps.length - 1) stopTimer(); else next(); }, speed());
  }

  $('#b-start').onclick = () => { stopTimer(); lab.idx = 0; show(); };
  $('#b-next').onclick = () => { stopTimer(); next(); };
  $('#b-prev').onclick = () => { stopTimer(); prev(); };
  $('#b-play').onclick = play;
  $('#b-reset').onclick = () => { stopTimer(); lab.idx = -1; show(); };
  $('#b-cyc').onclick = () => { lab.cyc = !lab.cyc; rebuild(); renderValidator(); };
  $('#speed').oninput = () => {
    if (lab.timer) {
      clearInterval(lab.timer);
      lab.timer = null;
      $('#b-play').textContent = 'Play';
      play();
    }
  };
  $('#pseudo').innerHTML = PSEUDO.map(l => '<li>' + l.replace(/ /g, '&nbsp;') + '</li>').join('');
  rebuild();

  /* Interactive Study-Order Validator */
  let valOrder = [];
  function renderValidator() {
    const pool = $('#val-pool');
    if (!pool) return;
    const all = vertices(BASE);
    pool.innerHTML = '';
    all.forEach(v => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 's';
      b.textContent = v + ' \u2014 ' + nm(v);
      b.disabled = valOrder.includes(v);
      b.onclick = () => { valOrder.push(v); renderValidator(); };
      pool.appendChild(b);
    });
    $('#val-seq').innerHTML = valOrder.length
      ? chips(valOrder, 'g')
      : '<span class="muted">click courses above to build a 7-course sequence</span>';
    $('#val-msg').className = 'msg';
    $('#val-msg').textContent = '';
  }

  if ($('#val-check')) {
    $('#val-check').onclick = () => {
      const msg = $('#val-msg');
      msg.className = 'msg';
      if (lab.cyc) {
        msg.classList.add('bad');
        msg.innerHTML = '<strong>\u2716 Impossible!</strong> Cycle mode is active (<code>G &rarr; D</code>), so no valid study order exists.';
        return;
      }
      const res = verify(valOrder, BASE);
      if (res.ok) {
        msg.classList.add('good');
        msg.innerHTML = '<strong>\u2714 Valid Study Order!</strong> Every prerequisite edge <code>u &rarr; v</code> has <code>u</code> before <code>v</code>.';
      } else {
        msg.classList.add('bad');
        msg.innerHTML = '<strong>\u2716 Invalid Order:</strong> ' + res.why;
      }
    };
    $('#val-undo').onclick = () => { valOrder.pop(); renderValidator(); };
    $('#val-clear').onclick = () => { valOrder = []; renderValidator(); };
    $('#val-try-disc').onclick = () => { valOrder = ['A', 'D', 'E', 'G', 'B', 'F', 'C']; renderValidator(); $('#val-check').click(); };
    $('#val-try-alt').onclick = () => { valOrder = ['A', 'B', 'C', 'D', 'F', 'E', 'G']; renderValidator(); $('#val-check').click(); };
    renderValidator();
  }

  /* Python syntax highlighting */
  const py = $('#py-code');
  if (py) {
    py.innerHTML = py.textContent
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/(#.*$)/gm, '<i class="c">$1</i>')
      .replace(/\b(def|return|for|in|if|elif|else|raise|class|try|except|pass|as|from|import|and|not|while)\b(?![^<]*<\/i>)/g, '<b class="k">$1</b>');
  }

  /* Quiz */
  const QZ = [
    {
      q: 'What does depth-first search do after it enters a vertex?',
      o: [
        'Follows one unexplored branch as deep as it can before coming back',
        'Visits every neighbour level by level',
        'Always takes the cheapest edge',
        'Visits vertices in input order only'
      ],
      a: 0,
      e: 'DFS commits to one branch (using recursion or a stack) and returns only when that branch is exhausted. Visiting level by level is BFS [3].'
    },
    {
      q: 'A recursive DFS call finds no unexplored neighbours. What happens next?',
      o: [
        'The whole search stops',
        'The call returns and the previous call resumes with its next neighbour (backtracking)',
        'All vertices are reset to WHITE',
        'The vertex is added to the front of a queue'
      ],
      a: 1,
      e: 'Returning from the call pops its frame from the call stack and lets the caller continue exploring remaining branches (backtracking) [2].'
    },
    {
      q: 'Edges: A\u2192B, A\u2192C, B\u2192D, C\u2192D (u\u2192v means u first). Which order is a valid topological ordering?',
      o: ['D, A, B, C', 'B, A, C, D', 'A, B, D, C', 'A, B, C, D'],
      a: 3,
      e: 'Only A, B, C, D keeps A before B and C, and both B and C before D. D, A, B, C puts D first; B, A, C, D breaks A\u2192B; A, B, D, C breaks C\u2192D.'
    },
    {
      q: 'During DFS, the edge u\u2192v leads to a GRAY vertex v. What does this mean?',
      o: [
        'v is finished, so skip it',
        'v is in another DFS tree',
        'A directed cycle exists through v and u',
        'Nothing; GRAY edges are ignored'
      ],
      a: 2,
      e: 'GRAY means v is still on the current recursion path, so u is reachable from v and u\u2192v closes a directed cycle. A BLACK target is not a cycle.'
    },
    {
      q: 'Full DFS on a graph stored as adjacency lists with V vertices and E edges has time complexity:',
      o: ['\u0398(V \u00B7 E)', '\u0398(V + E)', '\u0398(V\u00B2) in every case', '\u0398(E log V)'],
      a: 1,
      e: 'No sorting is needed. In a full traversal, each vertex is entered once and each directed edge is examined once, giving \u0398(V + E) [1][3].'
    }
  ];
  let qi = 0, score = 0, answered = false;

  function quiz() {
    const b = $('#quiz');
    if (qi >= QZ.length) {
      b.innerHTML = '<h3>Score: ' + score + ' / ' + QZ.length + '</h3><p>' +
        (score === QZ.length ? 'Perfect!' : 'Review the explanations and try again.') +
        '</p><button type="button" class="btn" id="q-retry">Retry</button>';
      $('#q-retry').onclick = () => { qi = 0; score = 0; quiz(); };
      return;
    }
    const q = QZ[qi];
    answered = false;
    b.innerHTML = '<div class="qprog">Question ' + (qi + 1) + ' of ' + QZ.length + '</div><h3>' + q.q + '</h3>' +
      '<div class="opts">' + q.o.map((t, i) => '<button type="button" class="opt" data-i="' + i + '">' + t + '</button>').join('') + '</div>' +
      '<div id="qfb" class="qfb" aria-live="polite"></div>';
    $$('.opt', b).forEach(btn => {
      btn.onclick = () => {
        if (answered) return;
        answered = true;
        const i = +btn.dataset.i, ok = i === q.a;
        if (ok) score++;
        $$('.opt', b).forEach((x, k) => { x.disabled = true; if (k === q.a) x.classList.add('right'); });
        if (!ok) btn.classList.add('wrong');
        $('#qfb').innerHTML = '<strong>' + (ok ? '\u2714 Correct.' : '\u2716 Not quite.') + '</strong> ' + q.e +
          '<br><button type="button" class="btn" id="q-next">' + (qi === QZ.length - 1 ? 'See score' : 'Next question') + '</button>';
        $('#q-next').onclick = () => { qi++; quiz(); };
      };
    });
  }
  quiz();

  /* Presentation Navigation */
  const slides = $$('.slide');
  const nav = $('#side-list');
  let cur = 0;
  const LABIDX = slides.findIndex(s => s.id === 's-lab');
  slides.forEach((s,i)=>{
    const b=document.createElement('button'); b.type='button';
    b.innerHTML='<span class="num">'+String(i+1).padStart(2,'0')+'</span><span class="label">'+s.dataset.title+'</span>';
    b.title=s.dataset.title; b.setAttribute('aria-label','Go to '+s.dataset.title); b.onclick=()=>go(i); nav.appendChild(b);
  });
  function go(i) {
    cur=Math.max(0,Math.min(slides.length-1,i)); slides.forEach((s,k)=>{s.hidden=k!==cur;});
    $$('#side-list button').forEach((b,k)=>{b.classList.toggle('on',k===cur); if(k===cur)b.scrollIntoView({block:'nearest'});});
    $('#where').textContent = (cur + 1) + ' / ' + slides.length + ' \u2014 ' + slides[cur].dataset.title;
    $('#bar').style.width = ((cur + 1) / slides.length * 100) + '%';
    $('#main').scrollTop = 0;
    // Sandboxed course frames may block history updates.
    try {
      if (location.hash !== '#' + slides[cur].id) history.replaceState(null, '', '#' + slides[cur].id);
    } catch (error) {
      if (error.name !== 'SecurityError') throw error;
    }
    if (slides[cur].id !== 's-lab') stopTimer();
  }

  $$('[data-go]').forEach(btn => {
    btn.onclick = () => {
      const idx = slides.findIndex(s => s.id === btn.dataset.go);
      if (idx >= 0) go(idx);
    };
  });
  $$('[data-lab-cycle]').forEach(btn => {
    btn.onclick = () => {
      lab.cyc = btn.dataset.labCycle === '1';
      rebuild();
      renderValidator();
      go(LABIDX);
    };
  });

  $('#n-prev').onclick = () => go(cur - 1);
  $('#n-next').onclick = () => go(cur + 1);
  $('#n-home').onclick = () => go(0);
  $('#menu-toggle').onclick = () => document.body.classList.toggle('sidebar-collapsed');
  $('#theme-toggle').onclick = () => { const light=document.body.classList.toggle('light-mode'); $('#theme-toggle').textContent=light?'☾ Dark':'☀ Light'; };
  $('#n-full').onclick = () => {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    } catch (_) {}
  };

  document.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    const inLab = slides[cur].id === 's-lab';
    if (e.key === 'PageDown') { go(cur + 1); e.preventDefault(); }
    else if (e.key === 'PageUp') { go(cur - 1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { inLab ? (stopTimer(), next()) : go(cur + 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { inLab ? (stopTimer(), prev()) : go(cur - 1); e.preventDefault(); }
    else if (e.key === 'Home') { go(0); }
    else if (e.key === 'f' || e.key === 'F') { $('#n-full').click(); }
  });

  const h = slides.findIndex(s => '#' + s.id === location.hash);
  go(h >= 0 ? h : 0);
})(typeof window !== 'undefined' ? window : globalThis);
