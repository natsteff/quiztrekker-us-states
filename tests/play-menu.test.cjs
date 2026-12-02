const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createPlayMenu,readFavorites,FAVORITES_KEY,PLAY_GAMES,watchPlayScroll}=vm.runInNewContext(fs.readFileSync('dist/play-menu.js','utf8').replaceAll('export ','')+';({createPlayMenu,readFavorites,FAVORITES_KEY,PLAY_GAMES,watchPlayScroll})');
function fixture({value,blocked=false}={}){
 const saved={},stars={},games={},ids={};let chosen;
 for(const [id] of PLAY_GAMES){stars[id]={dataset:{favorite:id},attrs:{},setAttribute(k,v){this.attrs[k]=v;},focus(){this.focused=true;}};games[id]={dataset:{playGame:id}};}
 for(const id of ['favoriteTitle','keepFavorite','removeFavorite','favoriteStatus'])ids[id]={focus(){this.focused=true;}};
 ids.favoriteDialog={open:false,addEventListener(type,fn){this[type]=fn;},showModal(){this.open=true;},close(){this.open=false;}};
 const storage={getItem:()=>{if(blocked)throw Error('blocked');return value;},setItem:(k,v)=>{if(blocked)throw Error('blocked');saved[k]=v;}};
 const document={getElementById:id=>ids[id],querySelector:s=>s.startsWith('[data-favorite=')?stars[s.match(/"([^"]+)"/)[1]]:null,querySelectorAll:s=>s==='[data-play-game]'?Object.values(games):Object.values(stars)};
 const menu=createPlayMenu({storage,document,onChoose:k=>chosen=k});menu.bind();return {menu,ids,stars,games,saved,chosen:()=>chosen};
}
let f=fixture();assert.equal((f.menu.render().match(/data-play-game=/g)||[]).length,10);assert(f.menu.render().includes('Select a star to mark a game as a favorite.'));f.games.capitals.onclick();assert.equal(f.chosen(),'capitals');assert.equal(f.saved[FAVORITES_KEY],undefined);
f.stars.capitals.onclick();assert.equal(f.stars.capitals.textContent,'★');assert(!f.ids.favoriteDialog.open);assert.equal(JSON.parse(f.saved[FAVORITES_KEY]).join(','),'capitals');
f.stars.capitals.onclick();assert(f.ids.favoriteDialog.open);assert.equal(f.ids.favoriteTitle.textContent,'Remove Capital Cities from favorites?');assert(f.ids.keepFavorite.focused);f.ids.keepFavorite.onclick();assert(!f.ids.favoriteDialog.open);assert.equal(f.stars.capitals.textContent,'★');assert(f.stars.capitals.focused);
f.stars.capitals.onclick();let prevented=false;f.ids.favoriteDialog.cancel({preventDefault(){prevented=true;}});assert(prevented);assert.equal(f.stars.capitals.textContent,'★');
f.stars.capitals.onclick();f.ids.removeFavorite.onclick();assert.equal(f.stars.capitals.textContent,'☆');assert.equal(JSON.parse(f.saved[FAVORITES_KEY]).length,0);
f=fixture({value:'["shape-choice","unknown","shape-choice"]'});assert(f.menu.render().includes('aria-pressed="true">★'));assert.equal(readFavorites({getItem:()=>f.saved[FAVORITES_KEY]}).size,0);assert.equal(readFavorites({getItem:()=>'["shape-choice","shape-choice","bad"]'}).size,1);
for(const value of ['null','{}','broken'])assert.equal(readFavorites({getItem:()=>value}).size,0);
f=fixture({blocked:true});assert.doesNotThrow(()=>f.stars.sprint.onclick());assert(f.ids.favoriteStatus.textContent.includes('this visit'));
const c=vm.runInNewContext(fs.readFileSync('dist/core.js','utf8').replaceAll('export ','')+';({clean,trackPlay,exportProgress,importProgress})');
const states=JSON.parse(fs.readFileSync('dist/states.js','utf8').replace('export const states = ','').trim().replace(/;$/,''));let p=c.clean();
for(const key of ['shape-choice','capitals','capitals-reverse','capitals-typed','sprint-quiz','sprint-challenge'])c.trackPlay(p,key);
c.trackPlay(p,'shape-choice');c.trackPlay(p,'bad');assert.equal(p.playCounts['shape-choice'],2);assert.equal(p.playCounts.bad,undefined);
const restored=c.importProgress(c.exportProgress(p),states);assert.equal(JSON.stringify(restored.playCounts),JSON.stringify(p.playCounts));
const legacy={...p};delete legacy.playCounts;legacy.sprintStats=[{mode:'quiz',pool:states.map(s=>s.abbr),runs:4,bestCorrect:0,bestPoints:0,bestStreak:0,fastestMs:null,perfectMs:null}];const old=c.clean(legacy);assert.equal(old.playCounts['sprint-quiz'],4);assert.equal(old.playCounts['shape-choice'],undefined);assert.equal(c.clean(old).playCounts['sprint-quiz'],4);
for(const counts of [null,[],{'bad':1},{'shape-choice':-1},{'shape-choice':1.5}]){const bad=JSON.parse(c.exportProgress(p));bad.progress.playCounts=counts;assert.throws(()=>c.importProgress(JSON.stringify(bad),states));}
const ui=vm.runInNewContext(fs.readFileSync('dist/progress-ui.js','utf8').replaceAll('export ','')+';({progressResults})');const html=ui.progressResults(p);assert(html.includes('Times played: 2'));assert(html.includes('Times played: 3'));assert(html.includes('Earlier untimed plays were not recorded'));
console.log('Play list, favorites add/confirm/keep/cancel/remove/storage, per-mode play counts, backup validation and legacy Sprint recovery passed');

// The overflow cue follows scrolling, resize, dynamic notes and unmount cleanup.
let callback,observed=[],events={},windowEvents={},disconnected=false;const hint={hidden:true},content={},pane={clientHeight:400,scrollHeight:700,scrollTop:0,querySelector:()=>content,addEventListener:(name,fn)=>events[name]=fn,removeEventListener:name=>delete events[name]};
const stopCue=watchPlayScroll(pane,hint,{addEventListener:(name,fn)=>windowEvents[name]=fn,removeEventListener:name=>delete windowEvents[name],ResizeObserver:class{constructor(fn){callback=fn;}observe(node){observed.push(node);}disconnect(){disconnected=true;}},requestAnimationFrame:fn=>fn()});
assert(!hint.hidden);assert.equal(observed.length,2);pane.scrollTop=300;events.scroll();assert(hint.hidden);pane.scrollTop=100;events.scroll();assert(!hint.hidden);pane.clientHeight=800;windowEvents.resize();assert(hint.hidden);pane.scrollHeight=1000;callback();assert(!hint.hidden);pane.clientHeight=0;callback();assert(hint.hidden);stopCue();assert(disconnected);assert(!events.scroll);assert(!windowEvents.resize);
console.log('Play overflow cue: top/middle/bottom, resize, changing content, hidden pane and cleanup passed');
