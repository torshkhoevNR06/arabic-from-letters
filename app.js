const STORE = 'arabic-from-letters-v1';
const app = document.querySelector('#app');
const state = readState();
let view = 'home';
let cardIndex = 0;
let cardFlipped = false;
let lessonIndex = 0;
let lessonCard = 0;
let wordIndex = 0;
let wordRevealed = false;
let exercise = null;

function freshState() {
  return {lessons: Array(7).fill(false), stats: LETTERS.map(() => ({errors:0,correct:0,streak:0})), dates:[], session:null};
}
function readState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE));
    if (!raw || !Array.isArray(raw.lessons) || raw.lessons.length !== 7 || !Array.isArray(raw.stats) || raw.stats.length !== 28) return freshState();
    const safe = freshState();
    safe.lessons = raw.lessons.map(v => v === true);
    safe.stats = raw.stats.map(s => ({errors: count(s?.errors),correct: count(s?.correct),streak: Math.min(3,count(s?.streak))}));
    safe.dates = Array.isArray(raw.dates) ? [...new Set(raw.dates.filter(v => /^\d{4}-\d{2}-\d{2}$/.test(v)))].sort().slice(-366) : [];
    if (validSession(raw.session)) safe.session = raw.session;
    return safe;
  } catch { return freshState(); }
}
function count(value) { return Number.isSafeInteger(value) && value >= 0 ? value : 0; }
function validSession(s) {
  return s && Number.isInteger(s.lesson) && s.lesson >= 0 && s.lesson < 7 &&
    Array.isArray(s.queue) && s.queue.length >= 12 && s.queue.length < 200 &&
    s.queue.every(q => Number.isInteger(q.id) && q.id >= 0 && q.id < 28 && (q.mode === 0 || q.mode === 1) && typeof q.base === 'boolean') &&
    Number.isInteger(s.index) && s.index >= 0 && s.index <= s.queue.length &&
    Number.isInteger(s.baseAnswered) && s.baseAnswered >= 0 && s.baseAnswered <= 12 &&
    Number.isInteger(s.score) && s.score >= 0 && s.score <= 12 &&
    (s.phase === 'ask' || s.phase === 'feedback' || s.phase === 'result') &&
    Number.isInteger(s.optionOffset) && s.optionOffset >= 0 && s.optionOffset < 4;
}
function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} }
function today() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function activeDay() { const d = today(); if (!state.dates.includes(d)) { state.dates.push(d); state.dates.sort(); state.dates = state.dates.slice(-366); } }
function streakDays() {
  const set = new Set(state.dates), date = new Date();
  if (!set.has(today())) date.setDate(date.getDate()-1);
  let total = 0;
  for (let i=0;i<366;i++) { const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; if (!set.has(key)) break; total++; date.setDate(date.getDate()-1); }
  return total;
}
function hardIds() { return LETTERS.filter(l => state.stats[l.id].errors > 0 && state.stats[l.id].streak < 3).map(l => l.id); }
function unlocked(i) { return i === 0 || state.lessons[i-1]; }
function wordsUnlocked() { return state.lessons[6]; }
function ar(text, extra='') { return `<span class="arabic ${extra}" lang="ar" dir="rtl">${text}</span>`; }
function button(label, action, secondary=false, disabled=false) { return `<button class="${secondary?'button secondary':'button'}" data-action="${action}" ${disabled?'disabled':''}>${label}</button>`; }
function cardForms(letter) { return `<div class="forms"><div class="form-cell"><small>В начале</small>${ar(letter.initial)}</div><div class="form-cell"><small>В середине</small>${ar(letter.medial)}</div><div class="form-cell"><small>В конце</small>${ar(letter.final)}</div></div>`; }
function updateNav() { document.querySelectorAll('.bottom-nav button').forEach(b => b.classList.toggle('active', b.dataset.view === (view==='lesson'||view==='test'?'lessons':view))); }
function render() {
  updateNav();
  if (view === 'home') renderHome();
  else if (view === 'cards') renderCards();
  else if (view === 'lessons') renderLessons();
  else if (view === 'lesson') renderLesson();
  else if (view === 'test') renderTest();
  else if (view === 'review') renderReview();
  else if (view === 'words') renderWords();
  else if (view === 'exercise') renderExercise();
  else if (view === 'progress') renderProgress();
  app.querySelectorAll('.eyebrow').forEach(el=>el.remove());
}
function renderHome() {
  const completed = state.lessons.filter(Boolean).length;
  const next = state.lessons.findIndex(v => !v);
  app.innerHTML = `<p class="eyebrow">НАЧНИ С ОДНОЙ БУКВЫ</p><h1 class="page-title">Читать начинается<br>с малого.</h1><p class="lead">Спокойный путь от алфавита к первым десяти словам. Учитесь в своём темпе.</p>
    <section class="hero"><div class="hero-letter" lang="ar" dir="rtl">${LETTERS[Math.max(0,next)*4+1].char}</div><span class="lesson-meta">Пройдено ${completed} из 7 уроков</span><h2>${completed===7?'Все уроки пройдены':'Урок '+(next+1)+' ждёт вас'}</h2><p>${completed===7?'Попробуйте прочитать первые слова и повторить трудные буквы.':'Четыре буквы, короткие карточки и тест без спешки.'}</p>${button(completed===7?'Открыть слова':'Продолжить урок',completed===7?'words':`lesson:${next}`)}</section>
    <div class="grid-2"><button class="tile" data-view="cards"><span class="tile-icon">▤</span><strong>Все карточки</strong><small>28 букв и их формы</small></button><button class="tile" data-view="review"><span class="tile-icon">↺</span><strong>Повторить трудные</strong><small>${hardIds().length} букв для тренировки</small></button></div>
    <p class="section-label">ПОСЛЕ СЕДЬМОГО УРОКА</p><div class="grid-2"><button class="tile" data-view="words" ${wordsUnlocked()?'':'disabled'}><span class="tile-icon">◇</span><strong>Первые слова</strong><small>10 слов с переводом</small></button><button class="tile" data-view="exercise" ${wordsUnlocked()?'':'disabled'}><span class="tile-icon">⌕</span><strong>Найди букву</strong><small>Наше упражнение</small></button></div>`;
}
function renderCards() {
  const l = LETTERS[cardIndex];
  app.innerHTML = `<p class="eyebrow">АЛФАВИТ · 28 БУКВ</p><h1 class="page-title">Карточки</h1><p class="lead">Нажмите на карточку, чтобы увидеть название и формы буквы.</p>
    <button class="card flashcard" data-action="flip" aria-label="Перевернуть карточку">${cardFlipped?`${ar(l.char,'big-letter')}<div class="name">${l.name}</div>${cardForms(l)}`:`${ar(l.char,'big-letter')}<span class="hint">Нажмите, чтобы перевернуть</span>`}</button>
    <div class="card-controls"><button class="small-button secondary" data-action="card-prev" ${cardIndex===0?'disabled':''}>← Назад</button><span class="counter">${cardIndex+1} / 28</span><button class="small-button" data-action="card-next" ${cardIndex===27?'disabled':''}>Дальше →</button></div>`;
}
function renderLessons() {
  app.innerHTML = `<p class="eyebrow">7 УРОКОВ · ПО 4 БУКВЫ</p><h1 class="page-title">Уроки</h1><p class="lead">Следующий урок открывается после 10 верных ответов из 12.</p><div class="lesson-list">${Array.from({length:7},(_,i)=>`<button class="lesson-item" data-action="lesson:${i}" ${unlocked(i)?'':'disabled'}><span class="lesson-num">${state.lessons[i]?'✓':i+1}</span><span class="lesson-text"><strong>Урок ${i+1}</strong><small>${state.lessons[i]?'Пройден · можно повторить':unlocked(i)?'Открыт':'Откроется после прошлого теста'}</small></span><span class="lesson-chars arabic" lang="ar" dir="rtl">${LETTERS.slice(i*4,i*4+4).map(l=>l.char).join(' ')}</span></button>`).join('')}</div>`;
}
function renderLesson() {
  if (!unlocked(lessonIndex)) {view='lessons';render();return;}
  const l = LETTERS[lessonIndex*4+lessonCard];
  app.innerHTML = `<p class="eyebrow">УРОК ${lessonIndex+1} · КАРТОЧКИ</p><h1 class="page-title">Знакомство с буквами</h1><p class="lead">Посмотрите на форму буквы в разных местах слова.</p><div class="lesson-step">Буква ${lessonCard+1} из 4</div><div class="card lesson-card"><div class="big-letter arabic" lang="ar" dir="rtl">${l.char}</div><div class="name">${l.name}</div>${cardForms(l)}</div><div class="actions">${button('← Назад','lesson-prev',true,lessonCard===0)}${button(lessonCard===3?'Начать тест':'Следующая буква →','lesson-next')}</div>`;
}
function shuffle(items) { for (let i=items.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [items[i],items[j]]=[items[j],items[i]]; } return items; }
function startTest() {
  const ids = LETTERS.slice(lessonIndex*4,lessonIndex*4+4).map(l=>l.id);
  const queue = shuffle([...ids,...ids,...ids]).map((id,i)=>({id,mode:i<6?0:1,base:true}));
  state.session = {lesson:lessonIndex,queue,index:0,baseAnswered:0,score:0,phase:'ask',optionOffset:0,selected:-1,feedback:'',review:false};
  save(); view='test'; render();
}
function similarOptions(id) {
  const letter = LETTERS[id];
  const group = SIMILAR.find(g=>g.includes(letter.char)) || [];
  const near = group.filter(c=>c!==letter.char).map(c=>LETTERS.find(l=>l.char===c).id);
  const others = LETTERS.map(l=>l.id).filter(n=>n!==id && !near.includes(n));
  return [id,...near,...others].slice(0,4);
}
function currentQuestion() { return state.session.queue[state.session.index]; }
function scheduleReturn(s,q,mode) {
  const distance=2+Math.floor(Math.random()*3);
  const remaining=s.queue.length-s.index-1;
  const fillerIds=LETTERS.slice(s.lesson*4,s.lesson*4+4).map(l=>l.id).filter(id=>id!==q.id);
  for(let i=remaining;i<distance;i++) s.queue.push({id:fillerIds[(i-remaining)%fillerIds.length],mode:(mode+i)%2,base:false,filler:true});
  s.queue.splice(s.index+1+distance,0,{id:q.id,mode,base:false});
}
function optionsFor(q,offset) {
  const ids = similarOptions(q.id);
  const correct = ids.shift();
  ids.splice(offset,0,correct);
  return ids;
}
function renderTest() {
  const s = state.session;
  if (!s || s.lesson!==lessonIndex) {view='lessons';render();return;}
  if (s.phase==='result' || s.index>=s.queue.length) { renderResult();return; }
  const q = currentQuestion(), l=LETTERS[q.id], options=optionsFor(q,s.optionOffset);
  const answered = s.phase==='feedback';
  app.innerHTML = `<p class="eyebrow">УРОК ${lessonIndex+1} · ТЕСТ</p><h1 class="page-title">${q.mode===0?'Как называется буква?':'Найдите букву'}</h1><p class="lead">${s.baseAnswered} из 12 основных вопросов · ${s.score} верно${q.base?'':' · повторение'}</p><div class="card">${q.mode===0?`<div class="question-symbol arabic" lang="ar" dir="rtl">${l.char}</div>`:`<div class="question-name">${l.name}</div>`}<div class="choices">${options.map((id,i)=>`<button class="choice ${q.mode===1?'arabic':''} ${answered?(id===q.id?'correct':i===s.selected?'wrong':''):''}" data-action="answer:${i}" ${answered?'disabled':''} ${q.mode===1?'lang="ar" dir="rtl"':''}>${q.mode===0?LETTERS[id].name:LETTERS[id].char}</button>`).join('')}</div>${answered?`<div class="feedback ${s.selected===s.optionOffset?'':'error'}">${s.feedback}</div>`:''}</div>${answered?`<div class="actions">${button('Продолжить →','test-next')}</div>`:''}`;
}
function answer(index) {
  const s=state.session;
  if (!s || s.phase!=='ask' || index<0 || index>3) return;
  const q=currentQuestion(), correct=index===s.optionOffset, stat=state.stats[q.id];
  if (q.base) {s.baseAnswered++; if(correct)s.score++;}
  if (correct) {stat.correct++; stat.streak=Math.min(3,stat.streak+1);}
  else {stat.errors++; stat.streak=0; scheduleReturn(s,q,q.mode);}
  activeDay(); s.selected=index; s.feedback=correct?'Верно. Можно идти дальше.':`Правильный ответ: ${LETTERS[q.id].name} ${ar(LETTERS[q.id].char)}. Посмотрите на него перед продолжением.`; s.phase='feedback'; save();render();
}
function nextQuestion() {
  const s=state.session; if (!s || s.phase!=='feedback') return;
  s.index++; s.optionOffset=(s.optionOffset+1)%4;
  if (s.index>=s.queue.length) { s.phase='result'; if(s.score>=10) state.lessons[s.lesson]=true; }
  else s.phase='ask';
  save();render();
}
function renderResult() {
  const s=state.session;
  app.innerHTML=`<p class="eyebrow">УРОК ${lessonIndex+1} · РЕЗУЛЬТАТ</p><h1 class="page-title">${s.score>=10?'Урок пройден':'Можно попробовать ещё'}</h1><div class="card"><div class="result-score">${s.score}<small style="font-size:25px;color:#8b948b"> / 12</small></div><p class="muted">${s.score>=10?'Следующий урок открыт. Ошибки вернутся на экране повторения, пока вы не ответите верно три раза подряд.':'Для следующего урока нужно 10 верных ответов. Карточки и тест можно пройти снова.'}</p><div class="actions">${button(s.score>=10?'К урокам':'Повторить урок',s.score>=10?'lessons':`lesson:${lessonIndex}`)}${button('Трудные буквы','review',true)}</div></div>`;
}
function renderReview() {
  const ids=hardIds();
  if (!ids.length && !state.session?.review) {app.innerHTML=`<p class="eyebrow">УМНОЕ ПОВТОРЕНИЕ</p><h1 class="page-title">Трудных букв пока нет</h1><p class="lead">Буквы, в которых вы ошибётесь в тестах, появятся здесь.</p>${button('К урокам','lessons')}`;return;}
  if (!state.session || !state.session.review || state.session.phase==='result') {
    app.innerHTML=`<p class="eyebrow">УМНОЕ ПОВТОРЕНИЕ</p><h1 class="page-title">Повторить трудные</h1><p class="lead">${ids.length} букв. Отвечайте верно три раза подряд, чтобы убрать букву из списка.</p><div class="hard-list">${ids.map(id=>`<span class="hard-pill arabic" lang="ar" dir="rtl">${LETTERS[id].char}</span>`).join('')}</div><div class="actions">${button('Начать повторение','review-start')}</div>`;return;
  }
  const s=state.session,q=s.queue[s.index],l=LETTERS[q.id],options=optionsFor(q,s.optionOffset),answered=s.phase==='feedback';
  app.innerHTML=`<p class="eyebrow">УМНОЕ ПОВТОРЕНИЕ</p><h1 class="page-title">${q.mode===0?'Как называется буква?':'Найдите букву'}</h1><p class="lead">Осталось трудных: ${ids.length}</p><div class="card">${q.mode===0?`<div class="question-symbol arabic" lang="ar" dir="rtl">${l.char}</div>`:`<div class="question-name">${l.name}</div>`}<div class="choices">${options.map((id,i)=>`<button class="choice ${q.mode===1?'arabic':''} ${answered?(id===q.id?'correct':i===s.selected?'wrong':''):''}" data-action="review-answer:${i}" ${answered?'disabled':''} ${q.mode===1?'lang="ar" dir="rtl"':''}>${q.mode===0?LETTERS[id].name:LETTERS[id].char}</button>`).join('')}</div>${answered?`<div class="feedback ${s.selected===s.optionOffset?'':'error'}">${s.feedback}</div>`:''}</div>${answered?`<div class="actions">${button('Продолжить →','review-next')}</div>`:''}`;
}
function startReview() {
  const queue=hardIds().map((id,i)=>({id,mode:i%2,base:false}));
  state.session={lesson:0,queue,index:0,baseAnswered:0,score:0,phase:'ask',optionOffset:0,selected:-1,feedback:'',review:true};
  save();render();
}
function answerReview(index) {
  const s=state.session;if(!s?.review || s.phase!=='ask')return;
  const q=s.queue[s.index],stat=state.stats[q.id],correct=index===s.optionOffset;
  if(correct){stat.correct++;stat.streak=Math.min(3,stat.streak+1);}
  else{stat.errors++;stat.streak=0;}
  if(stat.streak<3 && (!q.filler || !correct)) scheduleReturn(s,q,1-q.mode);
  activeDay();s.selected=index;s.feedback=correct?`Верно. ${stat.streak} из 3 подряд.`:`Правильный ответ: ${LETTERS[q.id].name} ${ar(LETTERS[q.id].char)}.`;s.phase='feedback';save();render();
}
function nextReview() {
  const s=state.session;if(!s?.review || s.phase!=='feedback')return;
  s.index++;s.optionOffset=(s.optionOffset+1)%4;
  if(s.index>=s.queue.length){s.phase='result';state.session=null;}else s.phase='ask';
  save();render();
}
function renderWords() {
  if(!wordsUnlocked()){view='home';render();return;}
  const w=WORDS[wordIndex];
  app.innerHTML=`<p class="eyebrow">ПЕРВЫЕ 10 СЛОВ</p><h1 class="page-title">Читаем слово</h1><p class="lead">Слово читается справа налево. Нажмите, чтобы увидеть перевод.</p><button class="card flashcard" data-action="word-flip"><span class="word-display arabic" lang="ar" dir="rtl">${w.arabic}</span><span class="word-parts" lang="ar" dir="rtl">${w.parts.map(p=>`<span class="word-part arabic" lang="ar" dir="rtl">${p}</span>`).join('')}</span>${wordRevealed?`<span class="translation">${w.translation}</span>`:`<span class="hint">Нажмите для перевода</span>`}</button><div class="card-controls"><button class="small-button secondary" data-action="word-prev" ${wordIndex===0?'disabled':''}>← Назад</button><span class="counter">${wordIndex+1} / 10</span><button class="small-button" data-action="word-next" ${wordIndex===9?'disabled':''}>Дальше →</button></div>`;
}
function newExercise() {
  const candidates=WORDS.filter(w=>w.parts.some(p=>LETTERS.some(l=>l.char===p)));
  const word=candidates[Math.floor(Math.random()*candidates.length)];
  const usable=word.parts.filter(p=>LETTERS.some(l=>l.char===p));
  const target=usable[Math.floor(Math.random()*usable.length)];
  const targetId=LETTERS.find(l=>l.char===target).id;
  const distractors=similarOptions(targetId).slice(1).filter(id=>!word.parts.includes(LETTERS[id].char));
  const fallback=LETTERS.filter(l=>l.id!==targetId && !word.parts.includes(l.char) && !distractors.includes(l.id)).map(l=>l.id);
  exercise={word,target,options:[targetId,...distractors,...fallback].slice(0,4).map(id=>LETTERS[id].char),answered:false};render();
}
function renderExercise() {
  if(!wordsUnlocked()){view='home';render();return;}
  if(!exercise){newExercise();return;}
  const {word,target,answered}=exercise;
  const ids=exercise.options;
  app.innerHTML=`<p class="eyebrow">СВОЁ УПРАЖНЕНИЕ</p><h1 class="page-title">Найди букву в слове</h1><p class="lead">Посмотрите на целое слово. Какая из букв ниже в нём встречается?</p><div class="card"><div class="exercise-word arabic" lang="ar" dir="rtl">${word.arabic}</div><div class="choices">${ids.map((char,i)=>`<button class="choice arabic ${answered?(char===target?'correct':i===exercise.selected?'wrong':''):''}" lang="ar" dir="rtl" data-action="exercise-answer:${i}" ${answered?'disabled':''}>${char}</button>`).join('')}</div>${answered?`<div class="feedback ${ids[exercise.selected]===target?'':'error'}">${ids[exercise.selected]===target?'Верно!':'Ищите букву '+ar(target)+' в слове.'}</div>`:''}</div><div class="actions">${button('Другое слово','exercise-next')}</div>`;
}
function renderProgress() {
  const learned=state.lessons.filter(Boolean).length*4,hard=hardIds();
  app.innerHTML=`<p class="eyebrow">ВАШ ПУТЬ</p><h1 class="page-title">Прогресс</h1><p class="lead">Данные сохраняются на этом устройстве.</p><div class="stat-row"><div class="stat"><strong>${learned}/28</strong><small>букв в пройденных уроках</small></div><div class="stat"><strong>${hard.length}</strong><small>трудных букв</small></div><div class="stat"><strong>${streakDays()}</strong><small>дней подряд</small></div></div><p class="section-label">ТРЕБУЮТ ПОВТОРЕНИЯ</p>${hard.length?`<div class="hard-list">${hard.map(id=>`<span class="hard-pill arabic" title="${LETTERS[id].name}: ${state.stats[id].errors} ошибок, ${state.stats[id].streak}/3 верно подряд" lang="ar" dir="rtl">${LETTERS[id].char}</span>`).join('')}</div>`:'<p class="muted">Пока таких букв нет.</p>'}<div class="actions">${button('Повторить трудные','review',true)}</div><p class="section-label">ДАННЫЕ НА ЭТОМ УСТРОЙСТВЕ</p><p class="muted">Если очистить данные браузера, прогресс удалится.</p>${button('Начать заново','reset',true)}`;
}
function go(target) {
  if(target.startsWith('lesson:')){lessonIndex=Number(target.split(':')[1]);lessonCard=0;view='lesson';}
  else if(target==='words'||target==='exercise'){if(!wordsUnlocked())return;view=target;}
  else if(target==='test'){if(!state.session || state.session.review)return;lessonIndex=state.session.lesson;view='test';}
  else view=target;
  render();window.scrollTo(0,0);
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-action],[data-view]');if(!el || el.disabled)return;
  if(el.dataset.view){go(el.dataset.view);return;}
  const action=el.dataset.action;
  if(action.startsWith('lesson:'))go(action);
  else if(action==='flip'){cardFlipped=!cardFlipped;render();}
  else if(action==='card-next'||action==='card-prev'){cardIndex+=action==='card-next'?1:-1;cardFlipped=false;render();}
  else if(action==='lesson-next'){if(lessonCard<3){lessonCard++;render();}else startTest();}
  else if(action==='lesson-prev'){lessonCard--;render();}
  else if(action.startsWith('answer:'))answer(Number(action.split(':')[1]));
  else if(action==='test-next')nextQuestion();
  else if(action==='review-start')startReview();
  else if(action.startsWith('review-answer:'))answerReview(Number(action.split(':')[1]));
  else if(action==='review-next')nextReview();
  else if(action==='word-flip'){wordRevealed=!wordRevealed;render();}
  else if(action==='word-next'||action==='word-prev'){wordIndex+=action==='word-next'?1:-1;wordRevealed=false;render();}
  else if(action==='exercise-next')newExercise();
  else if(action.startsWith('exercise-answer:')){exercise.selected=Number(action.split(':')[1]);exercise.answered=true;activeDay();save();render();}
  else if(action==='reset'){if(confirm('Удалить весь прогресс и начать заново?')){Object.assign(state,freshState());save();go('home');}}
  else go(action);
});
if(state.session && state.session.phase!=='result'){if(state.session.review)view='review';else{view='test';lessonIndex=state.session.lesson;}}
const navPaths=['<path d="m3 10 9-7 9 7v10H7V10m3 10v-7h4v7"/>','<rect x="6" y="4" width="14" height="17" rx="2"/><path d="M3 17V3h13M10 9h6m-6 4h6"/>','<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>','<path d="M4 20V10m8 10V4m8 16v-7"/>'];
document.querySelectorAll('.nav-icon').forEach((el,i)=>el.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${navPaths[i]}</svg>`);
render();
