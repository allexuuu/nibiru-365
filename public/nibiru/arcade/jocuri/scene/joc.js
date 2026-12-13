/* Din Scenă în Scenă: pune rama jocului în pagină, apoi aduce partea 3D (mare) și o pornește. */
import { h, pune } from '../../nucleu/dom.js';

export default async function (gazda) {
  const loc = h('div.sc-loc', h('div.sc-astept', h('b', 'Se încarcă festivalul…'))), titlu = gazda.loc.parentElement?.querySelector('.cap-joc h2'); let oprit = false, joc = null;
  if (titlu) { titlu.classList.remove('auriu'); pune(titlu, 'Din Scenă ', h('span.auriu', 'în Scenă')); }
  gazda.loc.closest('.v')?.classList.add('sc-pagina');
  pune(gazda.loc, loc, h('p.joc-ajutor', 'Cu săgețile conduci astronautul, cu A, D și W festivalierul. Pe telefon treci de la unul la altul din butonul din mijloc.'));
  function porneste() {
    import('./partida.js').then(m => { if (!oprit) joc = m.partida(gazda, loc); }).catch(e => {
      console.error(e); if (!oprit) pune(loc, h('div.sc-astept', h('b', 'Jocul nu s-a încărcat. Verifică internetul.'), h('button.b.aur', { onclick: () => location.reload() }, 'Încearcă din nou')));
    });
  }
  porneste();
  return { opreste() { oprit = true; joc?.opreste(); joc = null; } };
}
