const audio = document.getElementById('audio');
const fileInput = document.getElementById('fileInput');
const trackListEl = document.getElementById('trackList');
const emptyState = document.getElementById('emptyState');
const toast = document.getElementById('toast');
const tracks = [];
let currentIndex = -1, isShuffle = false, repeatMode = 0, toastTimer;

const $ = id => document.getElementById(id);
const icons = ['♫','✦','☾','♬'];
function showToast(message){toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2300)}
function formatTime(seconds){if(!Number.isFinite(seconds))return '0:00';const m=Math.floor(seconds/60),s=Math.floor(seconds%60);return `${m}:${String(s).padStart(2,'0')}`}
function safeName(name){return name.replace(/\.[^/.]+$/,'').replace(/[_-]+/g,' ').trim()||'Untitled track'}
function artistFromName(name){const clean=safeName(name);return clean.includes(' - ')?clean.split(' - ').slice(0,-1).join(' - '):'Local audio file'}
function renderTracks(){
  const query=$('searchInput').value.toLowerCase().trim();
  const view=document.querySelector('.nav-item.active')?.dataset.view||'home';
  let visible=tracks.map((t,i)=>({...t,index:i})).filter(t=>(t.title.toLowerCase().includes(query)||t.artist.toLowerCase().includes(query))&&(view!=='favorites'||t.liked));
  $('trackCount').textContent=`${visible.length} TRACK${visible.length===1?'':'S'}`;
  $('listTitle').textContent=view==='favorites'?'Liked songs':view==='library'?'Your library':'Recently added';
  if(!visible.length){trackListEl.innerHTML=`<div class="empty-state"><div class="empty-icon">${query?'⌕':'♫'}</div><h3>${query?'No matching tracks.':view==='favorites'?'No liked songs yet.':'Your playlist is waiting.'}</h3><p>${query?'Try another search term.':'Add audio files from your device to start listening.'}</p>${!query&&view!=='favorites'?'<button class="outline-button" id="emptyUploadAgain">Choose music files</button>':''}</div>`;const b=$('emptyUploadAgain');if(b)b.onclick=openPicker;return}
  trackListEl.innerHTML=visible.map((t,n)=>`<div class="track-row ${t.index===currentIndex?'playing':''}" data-index="${t.index}">
    <div class="row-number">${t.index===currentIndex&& !audio.paused?'♫':String(n+1).padStart(2,'0')}</div>
    <div class="track-title-cell"><button class="row-play" data-action="play" aria-label="Play ${escapeHtml(t.title)}">${t.index===currentIndex&&!audio.paused?'Ⅱ':'▶'}</button><div class="track-cover c${t.index%4+1}">${icons[t.index%4]}</div><div style="min-width:0"><b>${escapeHtml(t.title)}</b><small>${escapeHtml(t.artist)}</small></div></div>
    <div class="album-cell">${escapeHtml(t.fileName)}</div><div class="row-duration">${formatTime(t.duration)}</div>
    <button class="row-like ${t.liked?'liked':''}" data-action="like" aria-label="Like track">${t.liked?'♥':'♡'}</button>
  </div>`).join('');
}
function escapeHtml(str){return String(str).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function openPicker(){fileInput.click()}
function addFiles(files){
  const audioFiles=[...files].filter(f=>f.type.startsWith('audio/')||/\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(f.name));
  if(!audioFiles.length){showToast('Please choose supported audio files.');return}
  audioFiles.forEach(file=>{const url=URL.createObjectURL(file);tracks.unshift({fileName:file.name,title:safeName(file.name),artist:artistFromName(file.name),url,duration:0,liked:false});});
  renderTracks();showToast(`${audioFiles.length} track${audioFiles.length>1?'s':''} added to your library.`);
  if(currentIndex<0)playTrack(0);
}
function playTrack(index){
  if(index<0||index>=tracks.length)return;
  currentIndex=index;audio.src=tracks[index].url;audio.play().then(()=>{}).catch(()=>showToast('Tap play to start this track.'));
  updateNowPlaying();renderTracks();
}
function updateNowPlaying(){
  const t=tracks[currentIndex];if(!t)return;
  $('nowTitle').textContent=t.title;$('nowArtist').textContent=t.artist;
  $('nowCover').textContent=icons[currentIndex%4];$('likeNow').textContent=t.liked?'♥':'♡';$('likeNow').classList.toggle('liked',t.liked);
}
function togglePlay(){
  if(currentIndex<0){if(tracks.length)playTrack(0);else{openPicker();showToast('Add a track to get started.')}return}
  if(audio.paused)audio.play().catch(()=>{});else audio.pause();
}
function nextTrack(){
  if(!tracks.length)return;
  let next;if(isShuffle&&tracks.length>1){do{next=Math.floor(Math.random()*tracks.length)}while(next===currentIndex)}else next=(currentIndex+1)%tracks.length;
  playTrack(next);
}
function previousTrack(){if(audio.currentTime>3){audio.currentTime=0;return}if(!tracks.length)return;playTrack((currentIndex-1+tracks.length)%tracks.length)}
function toggleLike(index){if(!tracks[index])return;tracks[index].liked=!tracks[index].liked;if(index===currentIndex)updateNowPlaying();renderTracks()}
$('uploadTrigger').addEventListener('click',openPicker);$('heroUpload').addEventListener('click',openPicker);$('emptyUpload').addEventListener('click',openPicker);
fileInput.addEventListener('change',e=>{addFiles(e.target.files);fileInput.value=''});
$('searchInput').addEventListener('input',renderTracks);$('clearSearch').addEventListener('click',()=>{$('searchInput').value='';renderTracks()});
trackListEl.addEventListener('click',e=>{const button=e.target.closest('[data-action]');if(!button)return;const row=button.closest('[data-index]');const i=Number(row.dataset.index);if(button.dataset.action==='play'){if(i===currentIndex)togglePlay();else playTrack(i)}if(button.dataset.action==='like')toggleLike(i)});
$('playBtn').addEventListener('click',togglePlay);$('nextBtn').addEventListener('click',nextTrack);$('prevBtn').addEventListener('click',previousTrack);
$('shuffleBtn').addEventListener('click',()=>{isShuffle=!isShuffle;$('shuffleBtn').classList.toggle('enabled',isShuffle);showToast(isShuffle?'Shuffle on':'Shuffle off')});
$('repeatBtn').addEventListener('click',()=>{repeatMode=(repeatMode+1)%3;$('repeatBtn').classList.toggle('enabled',repeatMode>0);$('repeatBtn').textContent=repeatMode===2?'↻¹':'↻';showToast(['Repeat off','Repeat all','Repeat one'][repeatMode])});
$('likeNow').addEventListener('click',()=>{if(currentIndex>=0)toggleLike(currentIndex)});
$('volume').addEventListener('input',e=>{audio.volume=Number(e.target.value);$('muteBtn').textContent=audio.volume===0?'◌':'⌁'});
$('muteBtn').addEventListener('click',()=>{audio.muted=!audio.muted;$('muteBtn').textContent=audio.muted?'◌':'⌁'});
$('progress').addEventListener('input',e=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*Number(e.target.value)/100});
audio.addEventListener('loadedmetadata',()=>{if(tracks[currentIndex])tracks[currentIndex].duration=audio.duration;$('duration').textContent=formatTime(audio.duration);renderTracks()});
audio.addEventListener('timeupdate',()=>{$('currentTime').textContent=formatTime(audio.currentTime);$('progress').value=audio.duration?audio.currentTime/audio.duration*100:0});
audio.addEventListener('play',()=>{$('playBtn').textContent='Ⅱ';renderTracks()});audio.addEventListener('pause',()=>{$('playBtn').textContent='▶';renderTracks()});
audio.addEventListener('ended',()=>{if(repeatMode===2){audio.currentTime=0;audio.play()}else if(repeatMode===1||currentIndex<tracks.length-1||isShuffle)nextTrack();else{$('playBtn').textContent='▶'}});
document.querySelectorAll('.nav-item').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.nav-item').forEach(b=>b.classList.remove('active'));btn.classList.add('active');$('currentSection').textContent=btn.textContent.trim().toUpperCase();renderTracks()}));
document.querySelectorAll('.playlist-link').forEach(btn=>btn.addEventListener('click',()=>{const fav=btn.dataset.playlist==='favorites';document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===(fav?'favorites':'library')));$('currentSection').textContent=fav?'LIKED SONGS':'YOUR LIBRARY';renderTracks()}));
audio.volume=.8;
