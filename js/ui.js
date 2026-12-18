const full=document.getElementById('full');
if(!document.documentElement.requestFullscreen) full.hidden=true;
full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){console.warn('Fullscreen:',e)}};
document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement?'Выйти из полноэкранного режима':'Полный экран');
Promise.all(window.gameImageRegistry).then(()=>{window.gameReady=true;document.getElementById('loading').hidden=true}).catch(e=>{console.error(e);document.getElementById('loading').textContent='Не удалось загрузить ресурсы игры. Обновите страницу.'});
document.getElementById("restartGame").onclick=()=>{if(confirm("Начать игру с первой заставки?"))location.reload()};