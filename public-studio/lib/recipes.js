import {markedFineness,additions} from './gold-alloys.js';
export const goldKarats = [9, 10, 14, 18, 22];
export {markedFineness};
export const sources = {
  gold: 'https://www.gold.org/about-gold/about-gold-jewellery',
  rose: 'https://orchid.ganoksin.com/t/making-my-own-18k-alloy/28637/6',
  red: 'https://pierre-vanherck.com/wp-content/uploads/2021/02/General-Conditions-Jewels.pdf#page=3',
  white: 'https://legor.pl/wp-content/uploads/2021/08/TDS_NF508_585_ENG.pdf#page=1',
  whiteLow: 'https://www.argor-heraeus.com/en/products-and-services/products/luxury-solutions/master-alloys/ma-ps-detail/H-310C/',
  silver: 'https://juxtamorph.com/silver-solder/',
  solder: 'https://www.ganoksin.com/article/carat-gold-solders-jewellery-making/'
};

// Weight percentages. Silver grades follow Rowe/Knuth. Gold grades use
// the cadmium-free rows from Ganoksin's Carat Gold Solders tables.
export const solders = {
  silver: {
    easy: {Silver:65, Copper:20, Zinc:15},
    medium: {Silver:70, Copper:20, Zinc:10},
    hard: {Silver:75, Copper:22, Zinc:3}
  },
  '10k': {
    easy: {Gold:41.67, Silver:27.1, Copper:20.9, Zinc:5.33, Tin:2.5, Indium:2.5},
    medium: {Gold:41.67, Silver:29.4, Copper:22.18, Zinc:4.25, Tin:2.5},
    hard: {Gold:41.67, Silver:33.25, Copper:23.85, Zinc:1.23}
  },
  '14k': {
    easy: {Gold:58.33, Silver:14.42, Copper:13, Zinc:11.75, Indium:2.5},
    medium: {Gold:58.33, Silver:17.5, Copper:15.67, Zinc:6, Tin:2.5},
    hard: {Gold:58.33, Silver:20, Copper:18.17, Zinc:3.5}
  },
  '18k': {
    easy: {Gold:75, Silver:5, Copper:9.3, Zinc:6.7, Indium:4},
    medium: {Gold:75, Silver:6, Copper:10, Zinc:7, Indium:2},
    hard: {Gold:75, Silver:6, Copper:11, Zinc:8}
  }
};

function decimal(value, places, message) {
  const input = String(value ?? '').trim().replace(',', '.');
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(input) || (input.split('.')[1] || '').length > places) {
    throw new Error(message);
  }
  return Number(input);
}

export function weightInMicrograms(value, unit) {
  if (unit !== 'g' && unit !== 'mg') throw new Error('Choose g or mg.');
  const places = unit === 'g' ? 6 : 3;
  const amount = decimal(value, places, 'Enter a weight in ' + unit + ' with up to ' + places + ' decimal places.');
  const weight = Math.round(amount * 10 ** places);
  if (weight < 1000 || weight > 1e10) throw new Error('Enter a weight from 1 mg to 10,000 g.');
  return weight;
}

export function convertUnit(value, from, to) {
  if (from === to || value === '') return value;
  return String(weightInMicrograms(value, from) / (to === 'g' ? 1e6 : 1000));
}

function percent(value) {
  const n = decimal(value, 3, 'Enter each share as a percentage from 0 to 100.');
  if (n > 100) throw new Error('Each share must be between 0 and 100%.');
  return n;
}

// Apportion the last micrograms by largest remainder so both columns total exactly.
function portions(total, parts) {
  const entries = Object.entries(parts).filter(([, part]) => part > 0);
  const sum = entries.reduce((n, [, part]) => n + part, 0);
  const rows = entries.map(([name, part]) => {
    const exact = total * part / sum;
    return {name, weight:Math.floor(exact), remainder:exact - Math.floor(exact)};
  });
  const left = total - rows.reduce((n, row) => n + row.weight, 0);
  const byRemainder = [...rows].sort((a,b) => b.remainder - a.remainder);
  for (let i = 0; i < left; i++) byRemainder[i].weight++;
  if (rows.some(row => !row.weight)) throw new Error('Increase the batch size to measure every ingredient.');
  return rows.map(({name, weight}) => ({name, weight}));
}

export function goldBlendNote(colour, karat) {
  const k = Number(karat);
  if (colour === 'white') {
    if (k === 22) return 'White gold is available at 9K, 10K, 14K or 18K in this calculator.';
    return 'Use a gold-free white master alloy specified for '+k+'K. Check the supplier’s composition, nickel content and intended use.';
  }
  if (k === 22 && (colour === 'red' || colour === 'rose')) {
    return 'At 22K the rose and red examples both use copper for the entire non-gold portion.';
  }
  if (colour === 'red') return 'In this example, copper makes up the entire non-gold portion. Confirm the shade and working properties with your jeweller.';
  if (colour === 'master') return 'Use a gold-free master alloy specified for the chosen karat.';
  return 'The colour mix scales the remaining metals by ratio. The finished shade can vary.';
}

export function calculateGold({amount, unit, basis, karat, colour, marked, silverShare}) {
  const input = weightInMicrograms(amount, unit);
  const k = Number(karat);
  if (!goldKarats.includes(k)) throw new Error('Choose the target karat.');
  if (!['batch','fine'].includes(basis)) throw new Error('Choose a starting weight.');
  const purity = marked ? markedFineness[k] / 1000 : k / 24;
  const gold = basis === 'fine' ? input : Math.round(input * purity);
  const total = basis === 'fine' ? Math.round(input / purity) : input;
  let parts = additions[colour]?.[k];
  // Binary red is a weight model. The white blend is a separate, supplied
  // alloy with no gold. Its constituent metals vary by product and karat.
  if (colour === 'red') parts = {Copper:1};
  if (colour === 'white') {
    if (k === 22) throw new Error(goldBlendNote(colour, k));
    parts = {'White master alloy':1};
  }
  if (colour === 'master') parts = {'Master alloy':1};
  if (colour === 'custom') {
    const silver = percent(silverShare);
    parts = {Silver:silver, Copper:100-silver};
  }
  if (!parts) throw new Error('Choose an alloy blend.');
  const rows = [{name:'Fine gold', weight:gold}, ...portions(total - gold, parts)];
  return {total, rows, purity, addition:total - gold};
}

export function calculateSolder({amount, unit, metal, grade, silver, copper, zinc}) {
  const total = weightInMicrograms(amount, unit);
  let parts = solders[metal]?.[grade];
  if (metal === 'custom') parts = {Silver:percent(silver), Copper:percent(copper), Zinc:percent(zinc)};
  if (!parts || typeof parts !== 'object') throw new Error('Choose a solder and grade.');
  if (Math.abs(Object.values(parts).reduce((n,p) => n + p, 0) - 100) > 1e-8) {
    throw new Error('The silver, copper and zinc percentages must add up to 100%.');
  }
  if (metal === 'custom' && (!parts.Silver || parts.Silver === 100)) {
    throw new Error('Include silver and at least one other metal.');
  }
  return {total, rows:portions(total, parts)};
}
