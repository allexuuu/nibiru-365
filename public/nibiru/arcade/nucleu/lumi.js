/* Cele două lumi. Culorile lor stau în stil/baza.css; aici sunt textele și nisipul din intro. */
import { stare } from './stare.js';
export const LUMI = {
  nibiru: { nume: 'NIBIRU', scurt: 'Nibiru', sigla: ['NIBIRU'], roata: 'Roata Panoramică', bun: 'Înapoi în universul Nibiru. Roz, stele și ritm.', piese: 'pc-nibiru-', stelePana: 1,
    planeta: { cer: ['#030106', '#08030e'], lumina: ['rgba(255,60,170,.7)', 'rgba(200,16,111,.25)'], sfera: ['#120612', '#050207'], margine: 'rgba(255,47,168,.55)', sclipici: ['#ff2fa8', '#ff7cc8', '#ffd1ec', '#c8106f', '#ffffff', '#8a0a4c'] } },
  beach: { nume: 'BEACH, PLEASE!', scurt: 'Beach, Please!', sigla: ['BEACH,', 'PLEASE!'], roata: 'Roata de pe faleză', bun: 'Bun venit pe plajă! Aceleași jocuri, vibe de apus.', piese: 'pc-beach-', stelePana: .6,
    planeta: { cer: ['#1a0a2e', '#2a0c2a'], lumina: ['rgba(255,170,90,.75)', 'rgba(255,90,110,.25)'], sfera: ['#2a0f24', '#050207'], margine: 'rgba(255,140,90,.55)', sclipici: ['#ffb347', '#ff7a52', '#ffd36b', '#ff5a7a', '#fff1c8', '#c43a5a'] } },
};
export const lume = () => LUMI[stare.setari.lume];
export const aplicaLumea = () => { document.documentElement.dataset.lume = stare.setari.lume; };
