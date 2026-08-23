// Bioinformatics Tools — small self-contained utilities, no simulation stepping.

function cleanSeq(str) {
  return str.trim().toUpperCase().replace(/[^A-Z]/g, '');
}

// --------------------------------- GC content ---------------------------------

document.getElementById('gc-run').addEventListener('click', () => {
  const seq = cleanSeq(document.getElementById('gc-input').value);
  const out = document.getElementById('gc-output');
  if (!seq) { out.textContent = 'Enter a sequence first.'; return; }
  const gc = (seq.match(/[GC]/g) || []).length;
  const pct = ((gc / seq.length) * 100).toFixed(2);
  out.textContent = `Length: ${seq.length} bases\nG+C count: ${gc}\nGC-content: ${pct}%`;
});

// ------------------------------ reverse complement ------------------------------

const COMPLEMENT = { A: 'T', T: 'A', G: 'C', C: 'G', U: 'A', N: 'N' };

document.getElementById('rc-run').addEventListener('click', () => {
  const seq = cleanSeq(document.getElementById('rc-input').value);
  const out = document.getElementById('rc-output');
  if (!seq) { out.textContent = 'Enter a sequence first.'; return; }
  const rc = seq.split('').reverse().map(b => COMPLEMENT[b] || b).join('');
  out.textContent = `5'-${seq}-3'  (original)\n3'-${seq.split('').map(b => COMPLEMENT[b] || b).join('')}-5'  (complement, same orientation)\n\nReverse complement (5'→3'):\n${rc}`;
});

// ------------------------------- Hamming distance -------------------------------

document.getElementById('hd-run').addEventListener('click', () => {
  const a = cleanSeq(document.getElementById('hd-a').value);
  const b = cleanSeq(document.getElementById('hd-b').value);
  const out = document.getElementById('hd-output');
  if (!a || !b) { out.textContent = 'Enter both sequences.'; return; }
  if (a.length !== b.length) {
    out.textContent = `Sequences must be the same length to compute Hamming distance.\nA is ${a.length} bases, B is ${b.length} bases.`;
    return;
  }
  let distance = 0;
  const positions = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) { distance++; positions.push(i); }
  }
  out.textContent = `Hamming distance: ${distance} / ${a.length}\nMismatch positions: ${positions.length ? positions.join(', ') : 'none'}`;
});

// ---------------------------------- ORF finder ----------------------------------

const STOP_CODONS = new Set(['TAA', 'TAG', 'TGA']);
const CODON_TABLE = {
  TTT:'F',TTC:'F',TTA:'L',TTG:'L',CTT:'L',CTC:'L',CTA:'L',CTG:'L',
  ATT:'I',ATC:'I',ATA:'I',ATG:'M',GTT:'V',GTC:'V',GTA:'V',GTG:'V',
  TCT:'S',TCC:'S',TCA:'S',TCG:'S',CCT:'P',CCC:'P',CCA:'P',CCG:'P',
  ACT:'T',ACC:'T',ACA:'T',ACG:'T',GCT:'A',GCC:'A',GCA:'A',GCG:'A',
  TAT:'Y',TAC:'Y',TAA:'*',TAG:'*',CAT:'H',CAC:'H',CAA:'Q',CAG:'Q',
  AAT:'N',AAC:'N',AAA:'K',AAG:'K',GAT:'D',GAC:'D',GAA:'E',GAG:'E',
  TGT:'C',TGC:'C',TGA:'*',TGG:'W',CGT:'R',CGC:'R',CGA:'R',CGG:'R',
  AGT:'S',AGC:'S',AGA:'R',AGG:'R',GGT:'G',GGC:'G',GGA:'G',GGG:'G'
};

function translate(seq) {
  let protein = '';
  for (let i = 0; i + 3 <= seq.length; i += 3) {
    protein += CODON_TABLE[seq.substr(i, 3)] || 'X';
  }
  return protein;
}

function findORFs(seq) {
  const orfs = [];
  for (let frame = 0; frame < 3; frame++) {
    let i = frame;
    while (i + 3 <= seq.length) {
      if (seq.substr(i, 3) === 'ATG') {
        let j = i + 3;
        let stopped = false;
        while (j + 3 <= seq.length) {
          const codon = seq.substr(j, 3);
          if (STOP_CODONS.has(codon)) {
            orfs.push({ frame: frame + 1, start: i, end: j + 3, nt: seq.slice(i, j + 3) });
            stopped = true;
            break;
          }
          j += 3;
        }
        i = stopped ? j + 3 : i + 3;
      } else {
        i += 3;
      }
    }
  }
  return orfs;
}

document.getElementById('orf-run').addEventListener('click', () => {
  const seq = cleanSeq(document.getElementById('orf-input').value);
  const out = document.getElementById('orf-output');
  if (!seq) { out.textContent = 'Enter a sequence first.'; return; }
  if (seq.length > 400) { out.textContent = 'Keep the sequence under 400 bases for this demo tool.'; return; }

  const orfs = findORFs(seq);
  if (orfs.length === 0) {
    out.textContent = 'No ORFs found in the forward reading frames (ATG … stop codon).';
    return;
  }
  const lines = orfs.map(o =>
    `Frame ${o.frame} | ${o.start}-${o.end - 1} (${o.end - o.start} nt) | protein: ${translate(o.nt)}`
  );
  out.textContent = `${orfs.length} ORF(s) found:\n\n` + lines.join('\n');
});
