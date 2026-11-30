(() => {
  const projects = [
    {id:'code', title:'C.O.D.E', status:'RELEASED', platform:'PRIME VIDEO', distribution:'STREAMING IN 3 COUNTRIES', role:'DIRECTOR OF PHOTOGRAPHY', image:'assets/images/projects/code-original.jpeg', teaser:'OBk6c1FMH-I', description:'Watch the C.O.D.E teaser and explore the visual frames around the film.', gallery:[{image:'assets/images/gallery/code-poster-moment.webp',alt:'C.O.D.E poster photographed at an event'},{image:'assets/images/projects/code-original.jpeg',alt:'Original C.O.D.E artwork'}], art:'poster'},
    {id:'candids', title:'BETWEEN THE MOMENTS', status:'VISUAL ESSAY', platform:'CANDID PHOTOGRAPHY', distribution:'WEDDINGS & CELEBRATIONS', role:'WEDDING & CANDID PHOTOGRAPHY', image:'assets/images/gallery/candids/friends-laughing.webp', description:'Honest moments often happen between the formal portraits: a shared laugh, a quiet gesture, the way a family gathers. This visual study brings together candid frames from social and cultural events as a direction for wedding storytelling.', gallery:[{image:'assets/images/gallery/candids/friends-laughing.webp',alt:'Two friends share a spontaneous laugh in a garden'},{image:'assets/images/gallery/candids/the-greeting.webp',alt:'A warm greeting during a cultural celebration'},{image:'assets/images/gallery/candids/song-for-the-room.webp',alt:'A woman sings at a community gathering'}], art:'photo'}
  ];
  const projectList = document.querySelector('#project-list');
  const dialog = document.querySelector('#project-dialog');
  const dialogBody = dialog.querySelector('.dialog-content');
  const artMarkup = p => p.image ? `<img src="${p.image}" alt="${p.title} original artwork" loading="lazy">` : `<div class="placeholder-art"><span>11:11</span><small>ORIGINAL ARTWORK TO COME</small></div>`;
  projectList.innerHTML = projects.map((p,i)=>`<button class="project-card reveal" type="button" data-project="${p.id}" aria-label="View ${p.title} project details"><span class="project-art">${artMarkup(p)}</span><span class="project-overlay"><span class="project-meta">${String(i+1).padStart(2,'0')} / ${p.status}</span><span><h3>${p.title}</h3><p>${p.role}</p></span><span class="project-arrow">↗</span></span></button>`).join('');
  document.querySelectorAll('.service-item').forEach((el,i)=>el.style.setProperty('--delay',`${Math.min(i%4,3)*55}ms`));

  const header = document.querySelector('.site-header');
  const menuToggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('#primary-nav');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anchors = [...nav.querySelectorAll('a')];
  menuToggle.addEventListener('click',()=>{const open=menuToggle.getAttribute('aria-expanded')!=='true';menuToggle.setAttribute('aria-expanded',String(open));header.classList.toggle('menu-open',open)});
  anchors.forEach(a=>a.addEventListener('click',()=>{menuToggle.setAttribute('aria-expanded','false');header.classList.remove('menu-open')}));

  let scrollQueued=false;
  const updateScroll=()=>{scrollQueued=false;const y=window.scrollY;header.classList.toggle('scrolled',y>30);document.querySelector('.scroll-progress span').style.width=`${(y/(document.documentElement.scrollHeight-innerHeight))*100}%`;};
  addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(updateScroll)}},{passive:true});updateScroll();
  const sections=[...document.querySelectorAll('main section[id]')];
  const navObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){anchors.forEach(a=>{if(a.hash===`#${e.target.id}`)a.classList.add('active');else a.classList.remove('active')})}}),{rootMargin:'-40% 0px -55% 0px'});sections.forEach(s=>navObserver.observe(s));

  const revealObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-visible');revealObserver.unobserve(e.target)}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(el=>revealObserver.observe(el));

  // Five-frame scroll film. Its scene number follows natural scroll progress; no wheel interception.
  const art=document.querySelector('.art-section'), scenes=[...document.querySelectorAll('.story-scene')], storyFill=document.querySelector('.story-track span'), storyCount=document.querySelector('.story-count');
  let storyQueued=false;
  const updateStory=()=>{storyQueued=false;if(reduceMotion)return;const rect=art.getBoundingClientRect(), travel=art.offsetHeight-innerHeight, progress=Math.min(1,Math.max(0,-rect.top/travel));const index=Math.min(4,Math.floor(progress*5));scenes.forEach((s,i)=>s.classList.toggle('active',i===index));storyFill.style.width=`${progress*100}%`;storyCount.innerHTML=`0${index+1} <i>/ 05</i>`;};
  addEventListener('scroll',()=>{if(!storyQueued){storyQueued=true;requestAnimationFrame(updateStory)}},{passive:true});updateStory();

  projectList.addEventListener('click',e=>{
    const card=e.target.closest('[data-project]');if(!card)return;
    const p=projects.find(item=>item.id===card.dataset.project);if(!p)return;
    const teaser=p.teaser?`<section class="project-teaser" aria-label="C.O.D.E teaser"><p class="eyebrow">WATCH THE TEASER</p><div class="project-video"><iframe src="https://www.youtube-nocookie.com/embed/${p.teaser}?rel=0" title="C.O.D.E official teaser" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div><a class="text-link" href="https://youtu.be/${p.teaser}" target="_blank" rel="noopener noreferrer">OPEN TEASER ON YOUTUBE <span>↗</span></a></section>`:'';
    const gallery=(p.gallery||[]).map(item=>`<img src="${item.image}" alt="${item.alt}" loading="lazy">`).join('');
    dialogBody.innerHTML=`<p class="eyebrow">PROJECT / ${p.status}</p><div class="dialog-art">${artMarkup(p)}</div><p class="eyebrow">${p.role}</p><h2 id="dialog-title">${p.title}</h2><div class="dialog-data"><span>STATUS<b>${p.status}</b></span><span>PLATFORM<b>${p.platform}</b></span><span>DISTRIBUTION<b>${p.distribution}</b></span></div><p class="dialog-description">${p.description}</p>${teaser}${gallery?`<p class="eyebrow">IN THE FRAME</p><div class="dialog-gallery">${gallery}</div>`:''}`;
    dialog.showModal()
  });
  dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});

  const galleryGrid=document.querySelector('#gallery-grid'),filterRail=document.querySelector('.gallery-filters'),lightbox=document.querySelector('#lightbox'),lbImg=lightbox.querySelector('img'),lbCaption=lightbox.querySelector('figcaption');let gallery=[...galleryGrid.querySelectorAll('.gallery-item')],activeImage=0;
  const visibleGallery=()=>gallery.filter(item=>!item.hidden);
  const openImage=i=>{const visible=visibleGallery();if(!visible.length)return;activeImage=(i+visible.length)%visible.length;const item=visible[activeImage],im=item.querySelector('img');lbImg.src=im.src;lbImg.alt=im.alt;lbCaption.textContent=item.querySelector('span').textContent;lightbox.showModal()};
  lightbox.querySelector('.lightbox-close').addEventListener('click',()=>lightbox.close());lightbox.querySelector('.lightbox-prev').addEventListener('click',()=>openImage(activeImage-1));lightbox.querySelector('.lightbox-next').addEventListener('click',()=>openImage(activeImage+1));lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close()});
  lightbox.addEventListener('keydown',e=>{if(e.key==='ArrowRight')openImage(activeImage+1);if(e.key==='ArrowLeft')openImage(activeImage-1)});
  const filterIndicator=filterRail.querySelector('.filter-indicator');let filterButtons=[...filterRail.querySelectorAll('.gallery-filter')];
  const positionFilterIndicator=button=>{const railRect=filterRail.getBoundingClientRect(),buttonRect=button.getBoundingClientRect();filterIndicator.style.width=`${buttonRect.width}px`;filterIndicator.style.height=`${buttonRect.height}px`;filterIndicator.style.transform=`translate3d(${buttonRect.left-railRect.left+filterRail.scrollLeft}px,${buttonRect.top-railRect.top}px,0)`;};
  const activeFilter=()=>filterButtons.find(button=>button.classList.contains('active'));
  const applyFilter=filter=>{const selected=filterButtons.find(button=>button.dataset.filter===filter)||filterButtons[0];filterButtons.forEach(item=>{const active=item===selected;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active))});if(selected)positionFilterIndicator(selected);gallery.forEach(item=>{item.hidden=selected.dataset.filter!=='all'&&item.dataset.category!==selected.dataset.filter})};
  const bindGallery=()=>{gallery=[...galleryGrid.querySelectorAll('.gallery-item')];gallery.forEach((item,index)=>{item.dataset.index=String(index);item.addEventListener('click',()=>openImage(visibleGallery().indexOf(item)))})};
  const renderGallery=(data)=>{if(!data||!Array.isArray(data.items)||!Array.isArray(data.categories))return;galleryGrid.replaceChildren();data.items.forEach(item=>{const card=document.createElement('button');card.type='button';card.className=item.className||'gallery-item';card.dataset.category=item.category;card.setAttribute('aria-label',`Open ${item.caption||'photograph'}`);const img=document.createElement('img');img.src=item.image;img.alt=item.alt||'';img.loading='lazy';const caption=document.createElement('span');caption.textContent=item.caption||'';card.append(img,caption);galleryGrid.append(card)});filterRail.querySelectorAll('.gallery-filter:not([data-filter="all"])').forEach(button=>button.remove());data.categories.forEach(category=>{const button=document.createElement('button');button.type='button';button.className='gallery-filter';button.dataset.filter=category.id;button.setAttribute('aria-pressed','false');const count=data.items.filter(item=>item.category===category.id).length;button.append(document.createTextNode(category.label+' '));const badge=document.createElement('span');badge.textContent=String(count);button.append(badge);filterRail.append(button)});filterButtons=[...filterRail.querySelectorAll('.gallery-filter')];filterButtons.forEach(button=>button.addEventListener('click',()=>applyFilter(button.dataset.filter)));bindGallery();applyFilter('all');requestAnimationFrame(()=>positionFilterIndicator(activeFilter()))};
  filterButtons.forEach(button=>button.addEventListener('click',()=>applyFilter(button.dataset.filter)));
  requestAnimationFrame(()=>positionFilterIndicator(activeFilter()));
  if('ResizeObserver'in window)new ResizeObserver(()=>{const active=activeFilter();if(active)positionFilterIndicator(active)}).observe(filterRail);else addEventListener('resize',()=>{const active=activeFilter();if(active)positionFilterIndicator(active)},{passive:true});
  bindGallery();fetch('/api/gallery').then(response=>response.ok?response.json():null).then(renderGallery).catch(()=>{});
  const reelVideo=document.querySelector('#reel-video'), reelCaption=document.querySelector('.reel-caption');
  document.querySelectorAll('.reel-choice').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.reel-choice').forEach(item=>{const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active))});reelVideo.pause();reelVideo.src=button.dataset.video;reelVideo.poster=button.dataset.poster;reelVideo.load();reelCaption.textContent=button.dataset.caption}));
  document.querySelector('#contact-form').addEventListener('submit',e=>{e.preventDefault();const form=e.currentTarget;if(!form.reportValidity())return;const d=new FormData(form);const subject=encodeURIComponent(`Cinematography enquiry — ${d.get('projectType')}`);const body=encodeURIComponent(`Name: ${d.get('name')}\nEmail: ${d.get('email')}\nProject type: ${d.get('projectType')}\n\n${d.get('message')}`);location.href=`mailto:krpphotograpy@gmail.com?subject=${subject}&body=${body}`});
  document.querySelector('#year').textContent=new Date().getFullYear();
})();
