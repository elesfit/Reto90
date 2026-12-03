import {artworkForPreview} from './monolito-awards.mjs';
const host=document.getElementById('monolito-gallery');
const element=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
try {
  const response=await fetch(new URL('../assets/awards/monolito/catalog.json',import.meta.url));
  if(!response.ok)throw new Error('Catálogo no disponible');
  const catalog=await response.json();
  for(const badge of catalog.badges){
    const article=element('article'),states=element('div');states.className='states';
    article.append(element('h2',badge.label));
    for(const [state,label] of [['earned','Desbloqueada (muestra)'],['locked','Bloqueada (muestra)']]){
      const src=artworkForPreview(badge.id,state);if(!src)continue;
      const figure=element('figure'),img=element('img');img.src=src;img.alt='';img.width=128;img.height=128;img.loading='lazy';
      figure.append(img,element('figcaption',label));states.append(figure);
    }
    article.append(states);host.append(article);
  }
}catch{host.replaceChildren(element('p','Catálogo no disponible.'));}
