/* ============================================================
   КОЧЕРГА — interactions
   GSAP + ScrollTrigger (+ Lenis, опционально)
   ============================================================ */

(function () {
  'use strict';

  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* если GSAP не подгрузился — сайт остаётся статичным, но полностью рабочим */
  if (reduce || !window.gsap || !window.ScrollTrigger) {
    root.classList.remove('js');
    document.getElementById('loader')?.remove();
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out' });

  /* ------------------------------------------------------------
     1. Плавный скролл
     ------------------------------------------------------------ */
  let lenis = null;
  if (window.Lenis && !reduce) {
    try {
      lenis = new Lenis({
        duration: 1.1,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.5
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } catch (err) {
      lenis = null;
    }
  }

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { duration: 1.3 });
      else target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ------------------------------------------------------------
     2. Навигация: светлая на герое, «стеклянная» дальше
     ------------------------------------------------------------ */
  const nav = document.querySelector('.nav');
  if (nav) {
    ScrollTrigger.create({
      trigger: '.hero',
      start: 'bottom top+=70',
      onEnter: () => nav.classList.add('is-solid'),
      onLeaveBack: () => nav.classList.remove('is-solid')
    });
  }

  /* ------------------------------------------------------------
     3. Загрузка + появление hero
     ------------------------------------------------------------ */
  const heroLines = gsap.utils.toArray('.hero .line__inner');
  const heroFade = '.hero__eyebrow, .hero__sub, .hero__cta, .hero__meta li';
  const video = document.querySelector('.hero__video');

  gsap.set(heroLines, { yPercent: 0 });
  gsap.set(heroFade, { opacity: 1, y: 0 });
  gsap.set('.hero__media', { scale: 1 });

  /* зацикливаем видео мягко: перезапуск без резкого старта */
  if (video) {
    const play = video.play();
    if (play && play.catch) play.catch(() => {});
  }

  gsap.set(heroLines, { yPercent: 0 });
  gsap.set(heroFade, { opacity: 1, y: 0 });
  gsap.set('.hero__media', { scale: 1 });

  /* ------------------------------------------------------------
     4. МАНИФЕСТ: пословная заливка, акцент, капсулы
     ------------------------------------------------------------ */
  const mfText = document.querySelector('.manifesto__text');
  if (mfText) {
    const items = gsap.utils.toArray('[data-mf]', mfText);
    const accent = mfText.querySelector('.mf--accent');
    const accentIndex = accent ? items.indexOf(accent) : -1;
    const step = 0.42;

    if (reduce) {
      gsap.set(items, { opacity: 1, scale: 1 });
      if (accent) accent.style.color = '#E80427';
    } else {
      gsap.set(items, { opacity: 0.15 });
      gsap.set('.mf-cap', { scale: 0.86, opacity: 0 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: '.manifesto',
          start: 'top 70%',
          end: 'bottom 40%',
          scrub: true
        }
      });

      items.forEach((el, i) => {
        tl.to(el, { opacity: 1, duration: 1, ease: 'none' }, i * step);
        if (el.classList.contains('mf-cap')) {
          tl.to(el, { scale: 1, duration: 1, ease: 'none' }, i * step);
        }
      });

      if (accent) {
        tl.to(accent, { color: '#E80427', duration: 1, ease: 'none' }, accentIndex * step);
      }
    }
  }

  /* ------------------------------------------------------------
     5. ГОРИЗОНТАЛЬНАЯ ГАЛЕРЕЯ
        десктоп: pin + translate, мобильные: свайп
     ------------------------------------------------------------ */
  const rail = document.querySelector('.rail');
  const track = document.querySelector('.rail__track');
  const viewport = document.querySelector('.rail__viewport');
  const cards = gsap.utils.toArray('.rail-card');
  const railImgs = gsap.utils.toArray('.rail-card__img');
  const railFill = document.querySelector('.rail__fill');
  const railCur = document.querySelector('.rail__cur');
  const railTotal = document.querySelector('.rail__total');

  if (railTotal) railTotal.textContent = String(cards.length).padStart(2, '0');

  function pad(n) { return String(n).padStart(2, '0'); }

  function setRailProgress(p) {
    const progress = Math.min(1, Math.max(0, p || 0));
    if (railFill) railFill.style.transform = 'scaleX(' + progress + ')';
    if (railCur) {
      const idx = Math.min(cards.length, Math.floor(progress * cards.length) + 1);
      const label = pad(idx);
      if (railCur.textContent !== label) railCur.textContent = label;
    }
  }

  if (rail && track && viewport) {
    const mm = gsap.matchMedia();

    /* — десктоп: закрепляем секцию и везём ряд влево — */
    mm.add('(min-width: 900px)', () => {
      const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

      if (distance() < 20) {
        setRailProgress(0);
        return () => {};
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: rail,
          start: 'top top',
          end: () => '+=' + distance(),
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => setRailProgress(self.progress)
        }
      });

      /* ряд едет влево на всю разницу ширин */
      tl.to(track, { x: () => -distance(), duration: 1, ease: 'none' }, 0);

      /* лёгкий параллакс внутри карточек: фото смещается против движения */
      if (railImgs.length) {
        tl.fromTo(railImgs, { xPercent: -5 }, { xPercent: 5, duration: 1, ease: 'none' }, 0);
      }

      return () => {
        gsap.set(track, { clearProps: 'transform' });
        gsap.set(railImgs, { clearProps: 'transform' });
      };
    });

    /* — мобильные: обычный свайп, прогресс считаем по scrollLeft — */
    mm.add('(max-width: 899px)', () => {
      const onScroll = () => {
        const max = viewport.scrollWidth - viewport.clientWidth;
        setRailProgress(max > 0 ? viewport.scrollLeft / max : 0);
      };
      viewport.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
      return () => viewport.removeEventListener('scroll', onScroll);
    });

    /* инициализация счётчика до первого скролла */
    setRailProgress(0);
  }

  /* ------------------------------------------------------------
     6. Появление блоков и параллакс фото
     ------------------------------------------------------------ */
  if (!reduce) {
    gsap.utils.toArray('[data-reveal]').forEach((el) => {
      const delay = parseFloat(el.dataset.delay || 0);
      gsap.fromTo(el,
        { opacity: 0, y: 32 },
        {
          opacity: 1,
          y: 0,
          duration: 1.1,
          delay: delay,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true }
        }
      );
    });

    gsap.utils.toArray('[data-parallax]').forEach((img) => {
      const amt = parseFloat(img.dataset.parallax) || 8;
      const wrap = img.closest('[data-parallax-wrap]') || img;
      gsap.fromTo(img,
        { yPercent: -amt / 2 },
        {
          yPercent: amt / 2,
          ease: 'none',
          scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: true }
        }
      );
    });

    /* лёгкий подъём заголовка из маски в футере */
    
  }

  /* ------------------------------------------------------------
     7. Пересчёт после загрузки медиа
     ------------------------------------------------------------ */
  window.addEventListener('load', () => ScrollTrigger.refresh());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => ScrollTrigger.refresh());
  }

  /* пауза видео, когда оно ушло из вида — экономим батарею */
  if (video && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const p = video.play();
          if (p && p.catch) p.catch(() => {});
        } else {
          video.pause();
        }
      });
    }, { threshold: 0.05 }).observe(video);
  }
})();

;(()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)], dishes=all('.dish'), dialog=$('dialog');
 const categories={meat:['grill'],poultry:['poultry'],fish:['fish'],vegan:['vegan'],popular:['popular'],kids:['kids']};
 all('[data-collection]').forEach(card=>card.addEventListener('click',()=>{
  const key=card.dataset.collection, tags=categories[key]||[];
  dishes.forEach(d=>d.hidden=!tags.some(tag=>d.dataset.tags.split(' ').includes(tag)));
  all('.filters button').forEach(b=>b.setAttribute('aria-pressed','false'));
  $('.more[data-filter]').style.display='none';
  $('#catalog').scrollIntoView({behavior:'smooth',block:'start'});
  requestAnimationFrame(()=>window.ScrollTrigger?.refresh());
 }));
 all('[data-filter]').forEach(btn=>btn.onclick=()=>{
  const tag=btn.dataset.filter, expand=btn.matches('.more');
  all('.filters button').forEach(b=>b.setAttribute('aria-pressed',b===btn));
  dishes.forEach(d=>d.hidden=tag!=='all'&&!d.dataset.tags.split(' ').includes(tag));
  $('.more[data-filter]').style.display=expand?'none':'';
  if(expand) $('#catalog').scrollIntoView();
  window.ScrollTrigger?.refresh();
 });
 let bag={};try{bag=JSON.parse(localStorage.getItem('kocherga-bag'))||{}}catch{}
 function render(){let count=0,sum=0;$('#items').replaceChildren();
 for(const d of dishes){const id=d.dataset.id,n=Number(bag[id]);if(!Number.isInteger(n)||n<1)continue;
 count+=n;sum+=parseInt(d.querySelector('b').textContent)*n;
 const row=document.createElement('div');row.innerHTML='<span></span><button aria-label="Уменьшить">−</button>'+n+'<button aria-label="Увеличить">+</button>';
 row.firstChild.textContent=d.querySelector('h3').textContent+' · '+d.querySelector('.cost').textContent;
 row.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{bag[id]=n+(i?1:-1);render()});$('#items').append(row)}
 $('#count').textContent=count;$('#sum').textContent=count?'Предварительно: '+sum+' ₽':'Корзина пока пуста';try{localStorage.setItem('kocherga-bag',JSON.stringify(bag))}catch{}}
 render();$('.bag').onclick=()=>dialog.showModal();dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()};
 dishes.forEach(d=>d.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=d.dataset.id;bag[k]=(Number(bag[k])||0)+1;render();if(b.matches('.buy'))dialog.showModal();else{const html=b.innerHTML;if(html!=='✓'){b.textContent='✓';setTimeout(()=>b.innerHTML=html,950)}}}));
 const points=[[44.613628,33.518456],[44.590366,33.459231],[44.562605,33.527186],[44.545315,33.526046]];
 const mapLinks=[
  'https://2gis.ru/crimea/geo/20407571502792036',
  'https://2gis.ru/sevastopol/geo/20407571502786809',
  'https://2gis.ru/sevastopol/geo/20407571502778899',
  'https://2gis.ru/sevastopol/geo/70030076601207684'
 ];
 const map=L.map('map',{scrollWheelZoom:false,zoomControl:false,zoomSnap:.25});L.control.zoom({position:'topright'}).addTo(map);
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
 const buttons=all('[data-point]');function bounds(){const w=map.getSize().x,h=map.getSize().y;return w>1100?[[w*.52,54],[75,54]]:[[40,44],[45,48]]}
 function reset(){const [a,b]=bounds();map.closePopup();buttons.forEach(x=>x.classList.remove('active'));map.fitBounds(points,{paddingTopLeft:a,paddingBottomRight:b,animate:false})}
 reset();$('.overview').onclick=reset;map.on('resize',reset);
 buttons.forEach((btn,i)=>{const pt=points[i],address=btn.nextElementSibling.firstChild.textContent;
 const m=L.marker(pt,{title:btn.textContent,icon:L.divIcon({className:'pin',html:'0'+(i+1),iconSize:[36,36]})}).addTo(map).bindPopup(`<strong>${btn.textContent.slice(5,-2)}</strong><br>${address}<br><a style="color:#ce0025" href="${mapLinks[i]}" target="_blank" rel="noopener">Открыть в 2ГИС ↗</a>`,{autoPan:false,maxWidth:210});
 function select(){buttons.forEach(x=>x.classList.toggle('active',x===btn));const size=map.getSize(),target=size.x>1100?[size.x*.74,size.y*.61]:[size.x*.5,size.y*.65];map.setView(map.unproject(map.project(pt,15).subtract(L.point(target).subtract(size.divideBy(2))),15),15,{animate:false});m.openPopup()}
 m.on('click',select);btn.onclick=()=>{select();$('#map').scrollIntoView({block:'center',behavior:'instant'})};});
})();
