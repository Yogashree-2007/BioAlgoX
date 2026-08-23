// Rule-based Algorithm Advisor
// Looks up "<dataType>|<task>" in RULES and renders a recommendation card.

const ALGORITHMS = {
  'binary-search': {
    name: 'Binary Search', category: 'Searching',
    why: 'Your data is sortable, and repeatedly halving the search range finds a target far faster than checking every element one by one.',
    time: 'O(log n)', space: 'O(1)', simKey: 'bs', hasSim: true
  },
  'linear-search': {
    name: 'Linear Search', category: 'Searching',
    why: 'The data has no natural order to exploit, so each element must be checked in turn until a match is found.',
    time: 'O(n)', space: 'O(1)', hasSim: false
  },
  'quick-sort': {
    name: 'Quick Sort', category: 'Sorting',
    why: 'Quick Sort partitions around a pivot and recurses, giving strong average-case performance for sorting numeric values such as gene-expression levels.',
    time: 'O(n log n) average', space: 'O(log n)', simKey: 'qs', hasSim: true
  },
  'kmp': {
    name: 'KMP Pattern Matching', category: 'Pattern Matching',
    why: 'KMP pre-computes how much of the pattern already matched, so it never re-scans letters of the sequence it has already looked at — ideal for finding a motif in DNA/RNA or protein.',
    time: 'O(n + m)', space: 'O(m)', simKey: 'kmp', hasSim: true
  },
  'needleman-wunsch': {
    name: 'Needleman–Wunsch', category: 'Global Sequence Alignment',
    why: 'It scores every possible alignment of the two full sequences in a dynamic-programming table, guaranteeing the best end-to-end alignment.',
    time: 'O(n · m)', space: 'O(n · m)', simKey: 'nw', hasSim: true
  },
  'smith-waterman': {
    name: 'Smith–Waterman', category: 'Local Sequence Alignment',
    why: 'By allowing scores to reset to zero, it finds the best-matching sub-region between two sequences instead of forcing a full end-to-end alignment.',
    time: 'O(n · m)', space: 'O(n · m)', hasSim: false
  },
  'bfs': {
    name: 'Breadth-First Search', category: 'Network Traversal',
    why: 'Biological networks (protein interaction, metabolic, regulatory) are graphs — BFS explores neighbour-by-neighbour, which is the standard way to search or measure distance in a graph.',
    time: 'O(V + E)', space: 'O(V)', hasSim: false
  }
};

// key = `${dataType}|${task}` → algorithm id, or null with a custom note
const RULES = {
  'dna|searching':   { algo: 'linear-search', note: 'A raw sequence has no numeric order, so a direct scan is the honest baseline here — pair it with the Pattern Finding task if you are actually looking for a motif.' },
  'dna|sorting':      { algo: 'quick-sort', note: 'Useful when sorting a set of sequences by a derived numeric property, e.g. length or GC-content.' },
  'dna|global':       { algo: 'needleman-wunsch' },
  'dna|local':        { algo: 'smith-waterman' },
  'dna|pattern':      { algo: 'kmp' },
  'dna|analysis':     { algo: null, note: 'For quick composition checks (GC-content, reverse complement, ORFs) head to the Bioinformatics Tools page rather than a general algorithm.' },

  'protein|searching': { algo: 'linear-search', note: 'Protein sequences aren\'t ordered, so an exact scan is the fair default; use Pattern Finding for motif search instead.' },
  'protein|sorting':   { algo: 'quick-sort', note: 'Applies when sorting proteins by a numeric property such as length or a computed score.' },
  'protein|global':    { algo: 'needleman-wunsch' },
  'protein|local':     { algo: 'smith-waterman' },
  'protein|pattern':   { algo: 'kmp' },
  'protein|analysis':  { algo: null, note: 'Composition-style checks live in Bioinformatics Tools.' },

  'numerical|searching': { algo: 'binary-search' },
  'numerical|sorting':   { algo: 'quick-sort' },
  'numerical|global':    { algo: null, note: 'Sequence alignment applies to sequence data (DNA/RNA/protein), not plain numerical values — try Searching or Sorting instead.' },
  'numerical|local':     { algo: null, note: 'Sequence alignment applies to sequence data (DNA/RNA/protein), not plain numerical values — try Searching or Sorting instead.' },
  'numerical|pattern':   { algo: null, note: 'Pattern finding is built for symbolic sequences. For numerical data, Searching or Sorting is the better fit.' },
  'numerical|analysis':  { algo: null, note: 'Numerical analysis is outside the current tool set — Searching or Sorting is likely what you need.' },

  'expression|searching': { algo: 'binary-search', note: 'Assumes the expression values have been sorted first — Quick Sort can do that for you.' },
  'expression|sorting':   { algo: 'quick-sort' },
  'expression|global':    { algo: null, note: 'Alignment doesn\'t apply to expression values directly — try Searching or Sorting.' },
  'expression|local':     { algo: null, note: 'Alignment doesn\'t apply to expression values directly — try Searching or Sorting.' },
  'expression|pattern':   { algo: null, note: 'Pattern finding is built for symbolic sequences, not expression values.' },
  'expression|analysis':  { algo: null, note: 'Try Searching or Sorting, or explore the value distribution manually.' },

  'network|searching': { algo: 'bfs' },
  'network|sorting':   { algo: null, note: 'Networks are graphs, not linear collections — sorting doesn\'t apply. Try Searching to traverse it instead.' },
  'network|global':    { algo: null, note: 'Sequence alignment doesn\'t apply to network/graph data.' },
  'network|local':     { algo: null, note: 'Sequence alignment doesn\'t apply to network/graph data.' },
  'network|pattern':   { algo: null, note: 'Pattern finding here would mean subgraph/motif search, which is on the future-scope roadmap.' },
  'network|analysis':  { algo: null, note: 'Graph-level analysis (centrality, clustering) is on the future-scope roadmap.' }
};

document.getElementById('recommendBtn').addEventListener('click', () => {
  const dataType = document.getElementById('dataType').value;
  const task = document.getElementById('task').value;
  const rule = RULES[`${dataType}|${task}`];
  const wrap = document.getElementById('recoWrap');

  if (!rule || !rule.algo) {
    wrap.innerHTML = `
      <div class="reco-card" style="border-color: var(--line-strong); background:none;">
        <span class="tag">no strong match</span>
        <h3 style="margin-top:10px;">This combination doesn't map to a core algorithm yet</h3>
        <p>${(rule && rule.note) || 'Try a different data type or task.'}</p>
      </div>`;
    return;
  }

  const algo = ALGORITHMS[rule.algo];
  const simButton = algo.hasSim
    ? `<a href="simulation.html?algo=${algo.simKey}" class="btn btn-primary" style="margin-top:20px;">Run it in the Simulation Lab →</a>`
    : `<div class="field-hint" style="margin-top:20px;">An interactive simulator for this algorithm is on the roadmap — see the Algorithm Library for a written explanation.</div>`;

  wrap.innerHTML = `
    <div class="reco-card">
      <span class="tag">recommended</span>
      <div class="algo-name">${algo.name}</div>
      <p style="margin-top:10px;">${rule.note ? rule.note + ' ' : ''}${algo.why}</p>
      <div class="reco-meta">
        <div><span class="k">Category</span>${algo.category}</div>
        <div><span class="k">Time complexity</span>${algo.time}</div>
        <div><span class="k">Space complexity</span>${algo.space}</div>
      </div>
      ${simButton}
    </div>`;
});
