document.documentElement.classList.add('js');
const b=document.getElementById('menuBtn'),l=document.getElementById('navLinks');
if(b&&l){b.addEventListener('click',()=>{const o=l.classList.toggle('open');b.setAttribute('aria-expanded',o);b.textContent=o?'Close':'Menu';});
l.addEventListener('click',e=>{if(e.target.tagName==='A'){l.classList.remove('open');b.setAttribute('aria-expanded','false');b.textContent='Menu';}});}
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
// auto-reveal targets + stagger
const targets=document.querySelectorAll('.reveal,.card,.stat,.tl>div,.gal figure,details,section .kick,section h2');
targets.forEach(el=>{el.classList.add('reveal');
  const sib=[...el.parentElement.children].filter(c=>c.classList.contains('reveal'));
  el.style.setProperty('--d',Math.min(sib.indexOf(el),6)*0.09+'s');});
function count(el){const end=+el.dataset.count;if(reduced)return;let t0;
  const step=t=>{t0=t0||t;const p=Math.min((t-t0)/1100,1);el.textContent=Math.round(end*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(step);};
  requestAnimationFrame(step);}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');
  e.target.querySelectorAll('[data-count]').forEach(count);
  if(e.target.dataset&&e.target.dataset.count)count(e.target);
  io.unobserve(e.target);}}),{threshold:.12});
targets.forEach(el=>io.observe(el));
document.querySelectorAll('[data-count]').forEach(el=>io.observe(el));
// pause marquee + flow pulse offscreen
const mq=document.querySelector('.mq'),flow=document.getElementById('flow');
const io2=new IntersectionObserver(es=>es.forEach(e=>{
  if(e.target===mq)mq.classList.toggle('paused',!e.isIntersecting);
  if(e.target===flow)flow.classList.toggle('in',e.isIntersecting);}),{threshold:.05});
if(mq)io2.observe(mq);if(flow)io2.observe(flow);
