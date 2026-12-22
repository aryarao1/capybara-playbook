(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const pages = window.BOOK_PAGES;
  const book = byId('book');
  const previous = byId('previous');
  const next = byId('next');
  const picker = byId('page-picker');
  const tabs = byId('page-tabs');
  const grid = byId('page-grid');
  const close = byId('close-book');
  const sound = byId('sound');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const shortNames = ['', 'Bedroom', 'Closet', 'Lake', 'Coloring', 'Salon', 'Game board', 'Toca', 'Gacha'];
  const back = pages.length - 1;
  const pageName = i => shortNames[i] || pages[i].title;
  let current = -1, animation, locked = false, firstPage = parsePage() || 1;
  const cinema = window.CapyCinema;
  const frame = book.closest('.book-frame');
  function lock(value) {
    locked = value;
    byId('browse').disabled = value;
    tabs.inert = book.parentNode.querySelector('.page-foot').inert = value;
  }
  function reveal(stage, originalRect, cover) {
    lock(true);
    stage.parentNode.inert = true;
    document.body.classList.add('opening');
    if (!reducedMotion.matches && frame.animate) {
      const dest = stage.getBoundingClientRect();
      const width = frame.clientWidth;
      const size = Math.min(1,originalRect.height/dest.height);
      const startInset = Math.max(0,(width - originalRect.width/size)/2);
      frame.style.setProperty('--seam', startInset+'px');
      const dx = originalRect.left + originalRect.width/2 - dest.left - dest.width/2;
      const dy = originalRect.top + originalRect.height/2 - dest.top - dest.height/2;
      frame.style.transformOrigin = 'center '+dest.height/2+'px';
      animation = frame.animate([
        {transform:`translate(${dx}px,${dy}px) rotate(-3deg) scale(${size})`,clipPath:`inset(0 ${startInset}px round 16px)`},
        {transform:'translate(0,0) rotate(0deg)',clipPath:'inset(0 0% round 9px)'}
      ],{duration:2280,easing:'cubic-bezier(.4,0,.2,1)'});
    }
    // Turn the actual backdrop left after the walk, without reloading the portrait.
    const leaf = cover.querySelector('.pink-set');
    if (!reducedMotion.matches && leaf?.naturalWidth) {
      leaf.className = 'cover-leaf';
      stage.parentNode.append(leaf);
    }
    window.CapyPlay.opening(stage,()=>{
      leaf?.remove();
      stage.parentNode.inert=false;
      document.body.classList.remove('opening');
      lock(false);
      byId('announcement').textContent='Ready to play. Drag the capybara or move the blanket.';
    });
  }

  function turnPage(outgoing, incoming, forward) {
    // Keep the old page and its drawing intact until the new sheet is visible.
    outgoing.inert = true;
    outgoing.setAttribute('aria-hidden', 'true');
    outgoing.classList.add('turning');
    incoming.parentNode.append(outgoing);
    const leaf = forward ? outgoing : incoming;
    incoming.style.zIndex = forward ? '' : '76';
    const frames = [
      { transform: 'perspective(1450px) rotateY(0deg)', filter: 'brightness(1)' },
      { transform: 'perspective(1450px) rotateY(-45deg)', filter: 'brightness(.91)', boxShadow: '14px 10px 24px #4d2c1e4d' },
      { transform: 'perspective(1450px) rotateY(-90deg)', filter: 'brightness(.72)' }
    ];
    animation = leaf.animate(frames, {
      direction: forward ? 'normal' : 'reverse',
      duration: 440,
      easing: 'cubic-bezier(.32,.05,.23,1)'
    });
    animation.oncancel = animation.onfinish = () => {
      outgoing.remove();
      incoming.style.zIndex = '';
    };
  }

  function parsePage() {
    const match = location.hash.match(/^#page=(\d+)$/);
    return match ? Math.max(0, Math.min(back, Number(match[1]) - 1)) : 0;
  }

  pages.forEach((page, i) => {
    const inside = i > 0 && i < back;
    if (inside) {
      const tab = document.createElement('button');
      tab.className = 'page-tab';
      tab.dataset.page = i;
      tab.setAttribute('aria-label', `${pageName(i)}, page ${i}`);
      tab.textContent = pageName(i);
      tab.addEventListener('click', () => go(i));
      tabs.append(tab);
    }
    const thumbnail = document.createElement('button');
    thumbnail.className = 'thumbnail';
    thumbnail.dataset.page = i;
    const image = document.createElement('img');
    image.src = `${page.src}?v=${page.sha256.slice(0, 12)}`;
    image.alt = '';
    image.loading = 'lazy';
    image.width = page.width;
    image.height = page.height;
    thumbnail.append(image, inside ? `${String(i).padStart(2, '0')} · ${pageName(i)}` : page.title);
    thumbnail.addEventListener('click', () => {
      picker.close();
      go(i);
    });
    grid.append(thumbnail);
  });

  function bindCover(stage, toolbar, front) {
    const open = () => {
      if (locked) return;
      go(front ? firstPage : back - 1);
      firstPage = 1;
    };
    stage.setAttribute('role', 'button');
    stage.setAttribute('aria-label', front ? 'Open Capybara book' : 'Open book from back cover');
    stage.tabIndex = 0;
    stage.addEventListener('click', open);
    stage.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
    const button = document.createElement('button');
    button.className = 'open-book';
    button.textContent = front ? 'Open my book' : 'Back to your book';
    button.setAttribute('aria-label', button.textContent);
    button.addEventListener('click', open);
    toolbar.append(button);
    if (front && cinema) {
      lock(true);
      button.disabled=true;
      button.textContent='Sipping boba…';
      button.setAttribute('aria-label',button.textContent);
      stage.setAttribute('aria-disabled','true');
      cinema.cover(stage,button,()=>lock(false));
    }
  }

  function show(index) {
    if (index === current || (locked && index!==0)) return;
    const starting = current === 0 && index === 1 && cinema;
    const originalRect = starting && book.querySelector('.scene').getBoundingClientRect();
    if (current===1) {
      document.body.classList.remove('opening');
      lock(false);
    }
    const forward = index > current;
    const outgoing = book.querySelector('.scene:not(.turning)');
    current = index;
    animation?.cancel();
    window.CapyPlay.unmount();
    const cover = index === 0 || index === back;
    document.body.classList.toggle('book-closed', cover);
    close.hidden = tabs.hidden = cover;

    const title = pages[index].title;
    const shell = document.createElement('section');
    shell.className = 'page-shell';
    shell.setAttribute('aria-label', title);
    const stage = document.createElement('div');
    stage.className = 'scene';
    stage.setAttribute('aria-label', `${title} activity`);
    const toolbar = document.createElement('div');
    toolbar.className = 'activity-tools';
    toolbar.setAttribute('aria-label', `${title} tools`);
    shell.append(stage, toolbar);
    book.replaceChildren(shell);
    window.CapyPlay.mount(stage, toolbar, index);
    if (cover) bindCover(stage, toolbar, index === 0);

    byId('page-title').textContent = pageName(index);
    byId('counter').textContent = cover ? '' : `${index} / ${back - 1}`;
    byId('announcement').textContent = cover ? title : `${title}, page ${index} of ${back - 1}`;
    previous.disabled = index === 0;
    next.disabled = index === back;
    for (const button of [...tabs.children, ...grid.children]) {
      if (Number(button.dataset.page) === index) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    }
    frame.style.setProperty('--scenery', `url("${stage.querySelector('.scene-background').src}")`);
    if (starting) reveal(stage,originalRect,outgoing);
    else if (!cover && outgoing && outgoing.dataset.page!=='0' && !reducedMotion.matches && stage.animate) {
      turnPage(outgoing, stage, forward);
    }
  }

  function go(index) {
    if(locked && index!==0)return;
    const n = Math.max(0, Math.min(back, index));
    history.replaceState(null, '', `#page=${n + 1}`);
    show(n);
  }

  previous.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  close.addEventListener('click', () => go(0));
  byId('browse').addEventListener('click', () => picker.showModal());
  byId('close-picker').addEventListener('click', () => picker.close());
  picker.addEventListener('click', event => {
    if (event.target !== picker) return;
    const r = picker.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) picker.close();
  });
  window.addEventListener('hashchange', () => {
    if(locked && parsePage()!==0)history.replaceState(null,'','#page='+(current+1));
    else show(parsePage());
  });
  document.addEventListener('keydown', event => {
    if (picker.open || event.altKey || event.ctrlKey || event.metaKey ||
        event.target.closest('input,textarea,select,.play-piece,canvas')) return;
    const turns = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: back };
    if (Object.hasOwn(turns, event.key)) {
      event.preventDefault();
      go(turns[event.key]);
    }
  });

  function soundLabel() {
    sound.textContent = window.CapySound.muted ? '🔇 Sound off' : '🔊 Sound on';
    sound.setAttribute('aria-pressed', String(!window.CapySound.muted));
  }
  sound.addEventListener('click', () => {
    window.CapySound.toggle();
    soundLabel();
  });
  soundLabel();
  // Honor a direct page link when the viewer opens the book after the film.
  if (cinema) go(0);
  else show(parsePage());
})();
