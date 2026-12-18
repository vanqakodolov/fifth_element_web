window.gameReady=false;
window.gameImageRegistry=[];
window.loadGameImage=function(src){
 const i=new Image();
 window.gameImageRegistry.push(new Promise((resolve,reject)=>{
  i.onload=()=>resolve(i);
  i.onerror=()=>reject(new Error('Ошибка загрузки изображения: '+src.slice(0,100)));
  i.src=src;
 }));
 return i;
};
