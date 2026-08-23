// ============================================================================
// Simulation Lab
// Each algorithm pre-computes an array of "steps" ({ render, explain, result? })
// and hands it to a small Player that drives Prev / Play / Next / Reset.
// ============================================================================

class Player {
  constructor(ids, speed = 850) {
    this.prevBtn = document.getElementById(ids.prev);
    this.nextBtn = document.getElementById(ids.next);
    this.playBtn = document.getElementById(ids.play);
    this.resetBtn = document.getElementById(ids.reset);
    this.counterEl = document.getElementById(ids.counter);
    this.explainEl = document.getElementById(ids.explain);
    this.resultEl = document.getElementById(ids.result);
    this.speed = speed;
    this.steps = [];
    this.idx = 0;
    this.playing = false;
    this.timer = null;

    this.prevBtn.addEventListener('click', () => { this.pause(); this.prev(); });
    this.nextBtn.addEventListener('click', () => { this.pause(); this.next(); });
    this.resetBtn.addEventListener('click', () => { this.pause(); this.idx = 0; this.renderCurrent(); });
    this.playBtn.addEventListener('click', () => { this.playing ? this.pause() : this.play(); });
  }

  setSteps(steps) {
    this.pause();
    this.steps = steps;
    this.idx = 0;
    this.renderCurrent();
  }

  renderCurrent() {
    const s = this.steps[this.idx];
    if (!s) {
      this.counterEl.textContent = 'Step 0 / 0';
      this.explainEl.textContent = 'Set your inputs above, then generate steps.';
      this.resultEl.classList.remove('show');
      return;
    }
    s.render();
    this.explainEl.textContent = s.explain || '';
    this.counterEl.textContent = `Step ${this.idx + 1} / ${this.steps.length}`;
    this.prevBtn.disabled = this.idx === 0;
    this.nextBtn.disabled = this.idx === this.steps.length - 1;
    if (s.result) {
      this.resultEl.innerHTML = s.result.html;
      this.resultEl.className = 'sim-result show ' + (s.result.type || '');
    } else {
      this.resultEl.classList.remove('show');
    }
  }

  next() {
    if (this.idx < this.steps.length - 1) { this.idx++; this.renderCurrent(); }
    else this.pause();
  }
  prev() { if (this.idx > 0) { this.idx--; this.renderCurrent(); } }

  play() {
    if (this.playing || this.steps.length === 0) return;
    this.playing = true;
    this.playBtn.textContent = '⏸';
    this.timer = setInterval(() => {
      if (this.idx >= this.steps.length - 1) { this.pause(); return; }
      this.next();
    }, this.speed);
  }
  pause() {
    this.playing = false;
    clearInterval(this.timer);
    this.playBtn.textContent = '▶';
  }
}

// ---------------------------------------------------------------------------
// shared render helpers
// ---------------------------------------------------------------------------

function renderArray(containerId, arr, classFn) {
  const el = document.getElementById(containerId);
  el.innerHTML = arr.map((v, i) => {
    const cls = classFn(i) || '';
    return `<div class="array-cell ${cls}">${v}<span class="idx">${i}</span></div>`;
  }).join('');
}

function parseNumberList(str) {
  return str.split(',').map(s => s.trim()).filter(s => s.length > 0).map(Number).filter(n => !Number.isNaN(n));
}

// ---------------------------------------------------------------------------
// Binary Search
// ---------------------------------------------------------------------------

function generateBinarySearchSteps(rawArr, target) {
  const arr = [...rawArr].sort((a, b) => a - b);
  const steps = [];
  let low = 0, high = arr.length - 1;

  steps.push({
    render: () => renderArray('bs-viz', arr, () => ''),
    explain: `Array sorted ascending: [${arr.join(', ')}]. Searching for ${target}.`
  });

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const l = low, h = high;
    steps.push({
      render: () => renderArray('bs-viz', arr, i => {
        if (i < l || i > h) return 'excluded';
        if (i === mid) return 'compare';
        return '';
      }),
      explain: `Range [${l}, ${h}] → middle index ${mid}, value ${arr[mid]}. Comparing to target ${target}.`
    });

    if (arr[mid] === target) {
      steps.push({
        render: () => renderArray('bs-viz', arr, i => (i === mid ? 'found' : (i < l || i > h ? 'excluded' : ''))),
        explain: `Match — ${target} found at index ${mid}.`,
        result: { type: 'success', html: `✓ Found <b>${target}</b> at index <b>${mid}</b>.` }
      });
      return steps;
    } else if (arr[mid] < target) {
      steps.push({
        render: () => renderArray('bs-viz', arr, i => (i <= mid || i < l || i > h ? 'excluded' : '')),
        explain: `${arr[mid]} < ${target} → discard the left half, search [${mid + 1}, ${h}].`
      });
      low = mid + 1;
    } else {
      steps.push({
        render: () => renderArray('bs-viz', arr, i => (i >= mid || i < l || i > h ? 'excluded' : '')),
        explain: `${arr[mid]} > ${target} → discard the right half, search [${l}, ${mid - 1}].`
      });
      high = mid - 1;
    }
  }

  steps.push({
    render: () => renderArray('bs-viz', arr, () => 'excluded'),
    explain: `Search range is empty — ${target} is not in the array.`,
    result: { type: 'fail', html: `✗ <b>${target}</b> was not found in the array.` }
  });
  return steps;
}

// ---------------------------------------------------------------------------
// Quick Sort
// ---------------------------------------------------------------------------

function generateQuickSortSteps(rawArr) {
  const a = [...rawArr];
  const steps = [];
  const sortedSet = new Set();

  const pushFrame = (explain, pivot, compare) => {
    const frameArr = a.slice();
    const frameSorted = new Set(sortedSet);
    const frameCompare = compare ? compare.slice() : [];
    steps.push({
      render: () => renderArray('qs-viz', frameArr, i => {
        if (frameSorted.has(i)) return 'sorted';
        if (i === pivot) return 'pivot';
        if (frameCompare.includes(i)) return 'compare';
        return '';
      }),
      explain
    });
  };

  pushFrame(`Starting array: [${a.join(', ')}].`, null, []);

  function partition(low, high) {
    const pivotVal = a[high];
    pushFrame(`Choose pivot = ${pivotVal} (last element of range [${low}, ${high}]).`, high, []);
    let i = low - 1;
    for (let j = low; j < high; j++) {
      pushFrame(`Compare a[${j}] = ${a[j]} with pivot ${pivotVal}.`, high, [j]);
      if (a[j] < pivotVal) {
        i++;
        [a[i], a[j]] = [a[j], a[i]];
        pushFrame(`${a[i]} < pivot → swap into position ${i}.`, high, [i, j]);
      }
    }
    [a[i + 1], a[high]] = [a[high], a[i + 1]];
    sortedSet.add(i + 1);
    pushFrame(`Pivot ${pivotVal} placed at its final sorted position ${i + 1}.`, null, []);
    return i + 1;
  }

  function quickSort(low, high) {
    if (low < high) {
      const p = partition(low, high);
      quickSort(low, p - 1);
      quickSort(p + 1, high);
    } else if (low === high) {
      sortedSet.add(low);
    }
  }
  quickSort(0, a.length - 1);

  for (let k = 0; k < a.length; k++) sortedSet.add(k);
  const finalArr = a.slice();
  steps.push({
    render: () => renderArray('qs-viz', finalArr, () => 'sorted'),
    explain: `Array fully sorted.`,
    result: { type: 'success', html: `✓ Sorted array: [${finalArr.join(', ')}]` }
  });
  return steps;
}

// ---------------------------------------------------------------------------
// KMP Pattern Matching
// ---------------------------------------------------------------------------

function buildLPS(pattern) {
  const m = pattern.length;
  const lps = new Array(m).fill(0);
  let len = 0, i = 1;
  while (i < m) {
    if (pattern[i] === pattern[len]) {
      len++; lps[i] = len; i++;
    } else if (len > 0) {
      len = lps[len - 1];
    } else {
      lps[i] = 0; i++;
    }
  }
  return lps;
}

function renderKMPFrame(text, pattern, i, j, status, matches) {
  const el = document.getElementById('kmp-viz');
  const offset = i - j;
  const matchedIdxSet = new Set();
  matches.forEach(startIdx => {
    for (let k = 0; k < pattern.length; k++) matchedIdxSet.add(startIdx + k);
  });

  const textRow = text.split('').map((ch, idx) => {
    let cls = 'dim';
    if (matchedIdxSet.has(idx)) cls = 'match';
    if (idx === i) cls = status === 'mismatch' ? 'mismatch' : (status === 'match' || status === 'found' ? 'match' : 'compare');
    else if (idx >= offset && idx < i) cls = 'match';
    return `<span class="seq-char ${cls}">${ch}</span>`;
  }).join('');

  const patternRow = pattern.split('').map((ch, idx) => {
    let cls = 'dim';
    if (idx < j) cls = 'match';
    if (idx === j) cls = status === 'mismatch' ? 'mismatch' : (status === 'match' || status === 'found' ? 'match' : 'compare');
    return `<span class="seq-char ${cls}">${ch}</span>`;
  }).join('');

  const marginPx = Math.max(offset, 0) * 32;
  el.innerHTML = `
    <div class="seq-row"><span class="row-label">text</span><div>${textRow}</div></div>
    <div class="seq-row"><span class="row-label">pattern</span><div style="margin-left:${marginPx}px;">${patternRow}</div></div>
  `;
}

function generateKMPSteps(text, pattern) {
  const steps = [];
  const lps = buildLPS(pattern);
  const n = text.length, m = pattern.length;
  const matches = [];

  steps.push({
    render: () => renderKMPFrame(text, pattern, 0, 0, 'idle', []),
    explain: `LPS (failure) table for "${pattern}" built: [${lps.join(', ')}]. This tells KMP how far to fall back on a mismatch instead of restarting.`
  });

  let i = 0, j = 0;
  while (i < n) {
    if (text[i] === pattern[j]) {
      const curI = i, curJ = j;
      steps.push({
        render: () => renderKMPFrame(text, pattern, curI, curJ, 'match', matches.slice()),
        explain: `text[${curI}] = pattern[${curJ}] = '${text[curI]}' — match, advance both pointers.`
      });
      i++; j++;
      if (j === m) {
        const startIdx = i - j;
        matches.push(startIdx);
        const snapMatches = matches.slice();
        steps.push({
          render: () => renderKMPFrame(text, pattern, i - 1, j - 1, 'found', snapMatches),
          explain: `Full pattern matched — occurrence found starting at index ${startIdx}.`
        });
        j = lps[j - 1];
      }
    } else {
      const curI = i, curJ = j;
      steps.push({
        render: () => renderKMPFrame(text, pattern, curI, curJ, 'mismatch', matches.slice()),
        explain: j > 0
          ? `Mismatch at text[${curI}] vs pattern[${curJ}] — fall back using LPS: pattern index → ${lps[curJ - 1]} (no re-scan of text).`
          : `Mismatch at text[${curI}] vs pattern[${curJ}], and pattern index is already 0 — advance text pointer.`
      });
      if (j > 0) j = lps[j - 1];
      else i++;
    }
  }

  const summaryHtml = matches.length
    ? `✓ Found ${matches.length} occurrence(s) at index: ${matches.join(', ')}`
    : `✗ Pattern "${pattern}" not found in the text.`;
  steps.push({
    render: () => renderKMPFrame(text, pattern, n, j, 'idle', matches.slice()),
    explain: `Scan complete.`,
    result: { type: matches.length ? 'success' : 'fail', html: summaryHtml }
  });
  return steps;
}

// ---------------------------------------------------------------------------
// Needleman–Wunsch (global alignment)
// ---------------------------------------------------------------------------

function renderNWTable(dp, a, b, n, m, curI, curJ, pathSet) {
  const table = document.getElementById('nw-table');
  let html = '<thead><tr><th></th><th></th>';
  for (let j = 0; j < m; j++) html += `<th>${b[j]}</th>`;
  html += '</tr></thead><tbody>';
  for (let i = 0; i <= n; i++) {
    html += `<tr><th class="rowhead">${i === 0 ? '' : a[i - 1]}</th>`;
    for (let j = 0; j <= m; j++) {
      let cls = '';
      if (curI === i && curJ === j) cls = 'current';
      else if (pathSet && pathSet.has(`${i},${j}`)) cls = 'path';
      html += `<td class="${cls}">${dp[i][j]}</td>`;
    }
    html += '</tr>';
  }
  html += '</tbody>';
  table.innerHTML = html;
}

function buildAlignmentHTML(alignA, alignB, score) {
  let mid = '';
  for (let k = 0; k < alignA.length; k++) {
    mid += (alignA[k] === alignB[k] && alignA[k] !== '-') ? '|' : ' ';
  }
  const wrap = s => s.split('').map(ch => `<span class="${ch === '-' ? 'gap' : ''}">${ch}</span>`).join('');
  return `
    <div>✓ Alignment complete — final score: <b>${score}</b></div>
    <div class="alignment-view">
      <div class="row">${wrap(alignA)}</div>
      <div class="row mid">${mid.split('').map(c => `<span>${c === '|' ? '|' : '&nbsp;'}</span>`).join('')}</div>
      <div class="row">${wrap(alignB)}</div>
    </div>`;
}

function generateNWSteps(a, b, matchScore, mismatchScore, gapScore) {
  const n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) dp[i][0] = i * gapScore;
  for (let j = 0; j <= m; j++) dp[0][j] = j * gapScore;

  const steps = [];
  steps.push({
    render: () => renderNWTable(dp, a, b, n, m, null, null, null),
    explain: `Initialize row 0 and column 0 with cumulative gap penalties (gap = ${gapScore}).`
  });

  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const s = a[i - 1] === b[j - 1] ? matchScore : mismatchScore;
      const diag = dp[i - 1][j - 1] + s;
      const up = dp[i - 1][j] + gapScore;
      const left = dp[i][j - 1] + gapScore;
      dp[i][j] = Math.max(diag, up, left);
      const ci = i, cj = j;
      steps.push({
        render: () => renderNWTable(dp, a, b, n, m, ci, cj, null),
        explain: `Cell (${i},${j}): ${a[i - 1]} vs ${b[j - 1]} (${a[i - 1] === b[j - 1] ? 'match' : 'mismatch'}) → diag ${diag}, up ${up}, left ${left} → max = ${dp[i][j]}.`
      });
    }
  }

  // traceback
  let i = n, j = m, alignA = '', alignB = '';
  const path = [`${i},${j}`];
  while (i > 0 || j > 0) {
    let dir;
    const s = (i > 0 && j > 0) ? (a[i - 1] === b[j - 1] ? matchScore : mismatchScore) : null;
    if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + s) dir = 'diag';
    else if (i > 0 && dp[i][j] === dp[i - 1][j] + gapScore) dir = 'up';
    else dir = 'left';

    if (dir === 'diag') { alignA = a[i - 1] + alignA; alignB = b[j - 1] + alignB; i--; j--; }
    else if (dir === 'up') { alignA = a[i - 1] + alignA; alignB = '-' + alignB; i--; }
    else { alignA = '-' + alignA; alignB = b[j - 1] + alignB; j--; }

    path.push(`${i},${j}`);
    const pathSetSnap = new Set(path);
    const dirLabel = dir === 'diag' ? 'diagonally (match/mismatch)' : dir === 'up' ? 'up (gap in sequence B)' : 'left (gap in sequence A)';
    steps.push({
      render: () => renderNWTable(dp, a, b, n, m, null, null, pathSetSnap),
      explain: `Traceback: move ${dirLabel}.`
    });
  }

  const finalPathSet = new Set(path);
  steps.push({
    render: () => renderNWTable(dp, a, b, n, m, null, null, finalPathSet),
    explain: `Traceback complete.`,
    result: { type: 'success', html: buildAlignmentHTML(alignA, alignB, dp[n][m]) }
  });
  return steps;
}

// ---------------------------------------------------------------------------
// wire everything up
// ---------------------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  initTabs('#simTabs');

  const bsPlayer = new Player({ prev: 'bs-prev', next: 'bs-next', play: 'bs-play', reset: 'bs-reset', counter: 'bs-counter', explain: 'bs-explain', result: 'bs-result' });
  document.getElementById('bs-generate').addEventListener('click', () => {
    const arr = parseNumberList(document.getElementById('bs-array').value);
    const target = Number(document.getElementById('bs-target').value);
    if (arr.length === 0 || Number.isNaN(target)) { alert('Enter a valid array and target.'); return; }
    bsPlayer.setSteps(generateBinarySearchSteps(arr, target));
  });

  const qsPlayer = new Player({ prev: 'qs-prev', next: 'qs-next', play: 'qs-play', reset: 'qs-reset', counter: 'qs-counter', explain: 'qs-explain', result: 'qs-result' });
  document.getElementById('qs-generate').addEventListener('click', () => {
    const arr = parseNumberList(document.getElementById('qs-array').value);
    if (arr.length === 0) { alert('Enter a valid array.'); return; }
    if (arr.length > 14) { alert('Keep it to 14 numbers or fewer for a readable visualization.'); return; }
    qsPlayer.setSteps(generateQuickSortSteps(arr));
  });

  const kmpPlayer = new Player({ prev: 'kmp-prev', next: 'kmp-next', play: 'kmp-play', reset: 'kmp-reset', counter: 'kmp-counter', explain: 'kmp-explain', result: 'kmp-result' });
  document.getElementById('kmp-generate').addEventListener('click', () => {
    const text = document.getElementById('kmp-text').value.trim().toUpperCase();
    const pattern = document.getElementById('kmp-pattern').value.trim().toUpperCase();
    if (!text || !pattern) { alert('Enter both a sequence and a pattern.'); return; }
    if (pattern.length > text.length) { alert('Pattern cannot be longer than the sequence.'); return; }
    if (text.length > 45) { alert('Keep the sequence to 45 characters or fewer for a readable visualization.'); return; }
    kmpPlayer.setSteps(generateKMPSteps(text, pattern));
  });

  const nwPlayer = new Player({ prev: 'nw-prev', next: 'nw-next', play: 'nw-play', reset: 'nw-reset', counter: 'nw-counter', explain: 'nw-explain', result: 'nw-result' });
  document.getElementById('nw-generate').addEventListener('click', () => {
    const a = document.getElementById('nw-a').value.trim().toUpperCase();
    const b = document.getElementById('nw-b').value.trim().toUpperCase();
    const matchScore = Number(document.getElementById('nw-match').value);
    const mismatchScore = Number(document.getElementById('nw-mismatch').value);
    const gapScore = Number(document.getElementById('nw-gap').value);
    if (!a || !b) { alert('Enter both sequences.'); return; }
    if (a.length > 14 || b.length > 14) { alert('Keep each sequence to 14 characters or fewer so the table stays readable.'); return; }
    if ([matchScore, mismatchScore, gapScore].some(Number.isNaN)) { alert('Match/mismatch/gap scores must be numbers.'); return; }
    nwPlayer.setSteps(generateNWSteps(a, b, matchScore, mismatchScore, gapScore));
  });

  // deep-link support: simulation.html?algo=kmp etc.
  const tabMap = { bs: 'panel-bs', qs: 'panel-qs', kmp: 'panel-kmp', nw: 'panel-nw' };
  activateTabFromQuery('#simTabs', 'algo', tabMap);

  // auto-run the default (Binary Search) example so the lab isn't empty on load
  document.getElementById('bs-generate').click();
  document.getElementById('qs-generate').click();
  document.getElementById('kmp-generate').click();
  document.getElementById('nw-generate').click();
});
