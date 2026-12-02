export const PLAY_GAMES=[['shape-choice','Shape Spotter'],['shape-typed','Postal Pro'],['sprint','State Sprint'],['mapquest','Map Quest'],['capitals','Capital Cities'],['population','Population Showdown'],['area','Size Showdown'],['timeline','Statehood Timeline'],['neighbors-one','One of my Neighbors'],['neighbors-all','All my Neighbors']];
export const FAVORITES_KEY='statequest.playFavorites.v1';
export function readFavorites(storage){try{const raw=JSON.parse(storage?.getItem(FAVORITES_KEY));return new Set(Array.isArray(raw)?raw.filter(key=>PLAY_GAMES.some(([id])=>id===key)):[]);}catch{return new Set();}}
export function createPlayMenu({storage,document,onChoose}){
 const favorites=readFavorites(storage),$=id=>document.getElementById(id),dialog=$('favoriteDialog');
 let pending,invoker,disconnect=()=>{};
 const nameFor=key=>PLAY_GAMES.find(([id])=>id===key)?.[1];
 function save(){try{storage.setItem(FAVORITES_KEY,JSON.stringify([...favorites]));$('favoriteStatus').textContent='Favorites saved on this browser.';}catch{$('favoriteStatus').textContent='Favorites work for this visit; browser storage is unavailable.';}}
 function update(key){const b=document.querySelector(`[data-favorite="${key}"]`);if(!b)return;const selected=favorites.has(key);b.textContent=selected?'★':'☆';b.setAttribute('aria-pressed',String(selected));b.setAttribute('aria-label',`${selected?'Remove':'Add'} ${nameFor(key)} ${selected?'from':'to'} favorites`);}
 function close(){pending=undefined;dialog.close();invoker?.focus({preventScroll:true});}
 $('keepFavorite').onclick=close;
 $('removeFavorite').onclick=()=>{if(pending){favorites.delete(pending);update(pending);save();}close();};
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 function toggle(key,source){if(!nameFor(key))return;if(favorites.has(key)){pending=key;invoker=source;$('favoriteTitle').textContent=`Remove ${nameFor(key)} from favorites?`;dialog.showModal();$('keepFavorite').focus();}else{favorites.add(key);update(key);save();}}
 return {render(){return `<section class="play-menu" aria-label="Play"><div class="play-menu-content"><div class="play-game-list">${PLAY_GAMES.map(([key,name])=>`<div class="play-game-row" data-play-entry="${key}"><button class="secondary play-game-button" data-play-game="${key}">${name}</button><button class="secondary favorite-star" data-favorite="${key}" aria-label="${favorites.has(key)?'Remove':'Add'} ${name} ${favorites.has(key)?'from':'to'} favorites" aria-pressed="${favorites.has(key)}">${favorites.has(key)?'★':'☆'}</button></div>`).join('')}</div><p class="play-availability">Postal Pro and Capital Cities’ Type the Postal Code mode require a keyboard.</p><p class="favorite-help">Select a star to mark a game as a favorite.</p><p id="favoriteStatus" class="favorite-status" role="status" aria-live="polite"></p></div></section><p id="playScrollHint" class="play-scroll-hint" hidden>↓ More games and notes below</p>`;},disconnect(){disconnect();},bind(){disconnect();document.querySelectorAll('[data-play-game]').forEach(b=>b.onclick=()=>{disconnect();onChoose(b.dataset.playGame);});document.querySelectorAll('[data-favorite]').forEach(b=>b.onclick=()=>toggle(b.dataset.favorite,b));const pane=document.querySelector('.play-menu'),hint=$('playScrollHint');if(pane&&hint)disconnect=watchPlayScroll(pane,hint,document.defaultView);}};
}

// Observe the actual reading pane, including resizing and notes/status changes.
export function watchPlayScroll(pane,hint,window={}){
 let stopped=false;
 const update=()=>{if(!stopped)hint.hidden=pane.clientHeight<=0||pane.scrollHeight-pane.scrollTop-pane.clientHeight<=4;};
 pane.addEventListener('scroll',update,{passive:true});window.addEventListener?.('resize',update);
 const observer=window.ResizeObserver?new window.ResizeObserver(update):null;
 observer?.observe(pane);const content=pane.querySelector('.play-menu-content');if(content)observer?.observe(content);
 update();window.requestAnimationFrame?.(update);
 return ()=>{stopped=true;observer?.disconnect();pane.removeEventListener('scroll',update);window.removeEventListener?.('resize',update);};
}
