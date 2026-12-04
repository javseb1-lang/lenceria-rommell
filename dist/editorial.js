const editions = [
  {title:'Horas', italic:'lentas', line:'PIJAMAS', category:'Pijamas', link:'Explorar pijamas', image:'campaign-suite', alt:'Pijama de satén marfil en un vestidor iluminado por la ventana'},
  {title:'Encaje', italic:'y satén', line:'LENCERÍA', category:'Lencería', link:'Descubrir lencería', image:'hero', alt:'Detalle de encaje negro y satén rosa'},
  {title:'Tras el', italic:'telón', line:'FANTASÍA', category:'Trajes de fantasía', link:'Explorar fantasía', image:'campaign-theatre', alt:'Corsé de atelier entre cortinas de teatro'}
];
const campaign = document.querySelector('.campaign');
for (const button of campaign.querySelectorAll('[data-edition]')) {
  button.addEventListener('click', () => {
    const edition = editions[Number(button.dataset.edition)];
    for (const tab of campaign.querySelectorAll('[data-edition]')) tab.setAttribute('aria-pressed', tab === button);
    const image = campaign.querySelector('img');
    image.src = 'assets/'+edition.image+'.webp';
    image.alt = edition.alt;
    campaign.dataset.scene=edition.image;
    campaign.querySelector('h1').replaceChildren(edition.title+' ',Object.assign(document.createElement('em'),{textContent:edition.italic}));
    campaign.querySelector('.campaign-label').textContent='ROMMELL / '+edition.line;
    const link=campaign.querySelector('.campaign-link');
    link.textContent=edition.link;
    link.dataset.cat=edition.category;
    campaign.querySelector(".look-pin").dataset.item=[2,0,3][Number(button.dataset.edition)];
  });
}
