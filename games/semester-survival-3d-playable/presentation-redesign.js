/* Semester Survival presentation enhancement.
   This module only upgrades DOM presentation and navigation affordances.
   It deliberately does not import or mutate the runner simulation. */
const icon = (name) => {
 const paths = {
  home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  route:'<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h3a3 3 0 0 0 3-3V9a3 3 0 0 1 3-3h1"/>',
  play:'<path d="m8 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
  user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/>',
  record:'<path d="M12 3 14.7 8.5l6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'
 };
 return '<svg viewBox="0 0 24 24" aria-hidden="true">'+(paths[name]||paths.home)+'</svg>';
};
const navItems = [
 ['home','HOME','home'],['journey','JOURNEY','route'],['run','RUN','play'],['locker','JAY','user'],['stats','RECORD','record']
];
const setup = () => {
 const nav = document.querySelector('nav');
 if(nav){
  const byPage = new Map([...nav.querySelectorAll('[data-page]')].map(el=>[el.dataset.page,el]));
  const run = document.querySelector('#nav-play');
  navItems.forEach(([page,label,glyph])=>{
   const button = page==='run'?run:byPage.get(page);
   if(!button)return;
   button.innerHTML=icon(glyph)+'<small>'+label+'</small>';
   button.setAttribute('aria-label',label==='RUN'?'Start a run':label.toLowerCase());
   if(page==='run')button.title='Start a run';
  });
  nav.querySelectorAll('button[data-page="shop"],button[data-page="upgrades"]').forEach(el=>el.remove());
 }
 const home=document.querySelector('#home');
 const hero=home?.querySelector('.hero');
 if(home&&hero&&!home.querySelector('.ss-home-quicklinks')){
  const quick=document.createElement('div');
  quick.className='ss-home-quicklinks';
  quick.setAttribute('aria-label','More game areas');
  quick.innerHTML='<button type="button" data-ss-go="shop"><span>＋</span> CAMPUS STORE</button><button type="button" data-ss-go="upgrades"><span>↗</span> RUN UPGRADES</button><button type="button" data-ss-go="settings"><span>⚙</span> SETTINGS</button>';
  hero.insertAdjacentElement('afterend',quick);
  quick.querySelectorAll('[data-ss-go]').forEach(button=>{
   button.addEventListener('click',()=>document.querySelector('[data-page="'+button.dataset.ssGo+'"]')?.click());
  });
 }
 const art=document.querySelector('.hero-art');
 if(art){
  art.setAttribute('role','img');
  art.setAttribute('aria-label','Jay stands at Chiromo Campus, ready for the semester run');
 }
 const game=document.querySelector('#game');
 if(game){
  game.setAttribute('aria-label','Semester Survival 3D active run');
  const world=document.querySelector('#three-world');
  world?.setAttribute('role','img');
 }
 document.querySelectorAll('.page').forEach(page=>{
  page.addEventListener('animationend',()=>page.classList.remove('ss-page-entering'),{passive:true});
 });
 document.documentElement.dataset.ssPresentation='v3';
};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});
else setup();
