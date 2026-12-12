(() => {
 const cells=[...document.querySelectorAll('.cell')], statusText=document.getElementById('statusText');
 const xScore=document.getElementById('xScore'),oScore=document.getElementById('oScore'),drawScore=document.getElementById('drawScore');
 const difficulty=document.getElementById('difficulty'),oLabel=document.getElementById('oLabel'),toast=document.getElementById('toast');
 const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 let board=Array(9).fill(''),turn='X',mode='cpu',level='medium',over=false,scores={X:0,O:0,D:0};
 try{scores=JSON.parse(localStorage.getItem('xoScores'))||scores}catch(e){}
 const paintScores=()=>{xScore.textContent=scores.X;oScore.textContent=scores.O;drawScore.textContent=scores.D};
 const save=()=>{localStorage.setItem('xoScores',JSON.stringify(scores));paintScores()};
 const winner=b=>{for(const line of wins){const [a,c,d]=line;if(b[a]&&b[a]===b[c]&&b[a]===b[d])return {player:b[a],line}}return null};
 const announce=t=>statusText.textContent=t;
 function toastMsg(t){toast.textContent=t;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),1500)}
 function render(){cells.forEach((el,i)=>{el.textContent=board[i];el.className='cell'+(board[i]?' '+board[i].toLowerCase():'');el.disabled=!!board[i]||over||(mode==='cpu'&&turn==='O');el.setAttribute('aria-label',`Cell ${i+1}${board[i]?', '+board[i]:', empty'}`)})}
 function finish(){const w=winner(board);if(w){over=true;scores[w.player]++;save();w.line.forEach(i=>cells[i].classList.add('winner'));announce(w.player==='X'?'🎉 You win!':mode==='cpu'?'Computer wins this round':'O wins this round');toastMsg(w.player==='X'?'Brilliant move!':'Round complete');}
 else if(board.every(Boolean)){over=true;scores.D++;save();announce("It's a draw!");toastMsg('Well played — draw!')}render()}
 function place(i){if(over||board[i]|| (mode==='cpu'&&turn==='O'))return;board[i]=turn;const w=winner(board);if(w){render();finish();return}if(board.every(Boolean)){render();finish();return}turn=turn==='X'?'O':'X';render();announce(mode==='cpu'?(turn==='X'?'Your turn — X':'Computer is thinking…'):`Player ${turn}'s turn`);if(mode==='cpu'&&turn==='O')setTimeout(computerMove,420)}
 function minimax(b,isMax){const w=winner(b);if(w)return w.player==='O'?10:-10;if(b.every(Boolean))return 0;let best=isMax?-Infinity:Infinity;for(let i=0;i<9;i++)if(!b[i]){b[i]='O';const s=minimax(b,!isMax);b[i]='';best=isMax?Math.max(best,s):Math.min(best,s)}return best}
 function computerMove(){if(over||mode!=='cpu')return;let available=board.map((v,i)=>v?null:i).filter(v=>v!==null),choice;
 if(level==='easy'){choice=available[Math.floor(Math.random()*available.length)]}
 else if(level==='medium'&&Math.random()<.45){choice=available[Math.floor(Math.random()*available.length)]}
 else{let best=-Infinity;for(const i of available){board[i]='O';const score=minimax(board,false);board[i]='';if(score>best){best=score;choice=i}}}
 if(choice!==undefined)place(choice)}
 function resetRound(){board=Array(9).fill('');turn='X';over=false;render();announce(mode==='cpu'?'Your turn — X':"Player X's turn")}
 function newGame(){scores={X:0,O:0,D:0};save();resetRound();toastMsg('New game started')}
 cells.forEach((el,i)=>el.addEventListener('click',()=>place(i)));
 document.getElementById('resetBtn').addEventListener('click',resetRound);
 document.getElementById('newGameBtn').addEventListener('click',newGame);
 document.querySelectorAll('.mode').forEach(btn=>btn.addEventListener('click',()=>{mode=btn.dataset.mode;document.querySelectorAll('.mode').forEach(b=>b.classList.toggle('active',b===btn));difficulty.hidden=mode==='friend';oLabel.textContent=mode==='cpu'?'COMPUTER O':'PLAYER O';newGame()}));
 document.querySelectorAll('[data-level]').forEach(btn=>btn.addEventListener('click',()=>{level=btn.dataset.level;document.querySelectorAll('[data-level]').forEach(b=>b.classList.toggle('selected',b===btn));resetRound()}));
 document.getElementById('themeBtn').addEventListener('click',()=>document.body.classList.toggle('light'));
 paintScores();render();announce('Your turn — X');
 if('serviceWorker' in navigator && location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();