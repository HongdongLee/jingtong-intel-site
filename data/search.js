
(function(){var q=document.getElementById('q'),list=document.getElementById('list'),cnt=document.getElementById('cnt');if(!q||!list)return;
var rows=[].slice.call(list.querySelectorAll('li'));var data=null;
function norm(s){return (s||'').toLowerCase();}
q.addEventListener('input',function(){var v=norm(q.value.trim());if(!v){rows.forEach(function(r){r.style.display='';});if(cnt)cnt.textContent='';return;}
var shown=0;rows.forEach(function(r){var hit=norm(r.textContent).indexOf(v)>=0;r.style.display=hit?'':'none';if(hit)shown++;});
if(cnt)cnt.textContent='命中 '+shown+' 条';});
})();
