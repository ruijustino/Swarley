const $ = id => document.getElementById(id), KEY = 'swarley-v30-save';
let g = null, sound = true, audio, timer, epoch = 0;
const names = ['Mr. Wong', 'Mr. Chen', 'Mr. Li', 'Mr. Zhao', 'Mr. Lin'], titles = ['The Gambler', 'The Master', 'The Trickster', 'The Maverick', 'The Gentleman'], looks = ['ducky', 'chinatown', 'brobib', 'cowboy', 'pajama'], lookTags = ['Ducky tie', 'Chinatown dry-cleaner suit', 'BroBib', 'Red cowboy boots', 'Silk pajama suit'];
const wheel = ['Jelly beans', 'Chicken', 'Dice duel', 'Mystery cards', 'Switch seats', 'Split tiles', 'Double score', 'Wild round'];
function beep(f = 440) { if (!sound)
    return; try {
    audio ??= new AudioContext();
    audio.resume();
    let o = audio.createOscillator(), v = audio.createGain();
    o.frequency.value = f;
    v.gain.setValueAtTime(.055, audio.currentTime);
    v.gain.exponentialRampToValueAtTime(.001, audio.currentTime + .14);
    o.connect(v).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + .15);
}
catch { } }
function save() { try {
    localStorage.setItem(KEY, JSON.stringify(g));
}
catch { } }
function load() { try {
    return JSON.parse(localStorage.getItem(KEY));
}
catch {
    return null;
} }
function modal(html) { $('modalbody').innerHTML = html; if (!$('modal').open)
    $('modal').showModal(); }
function closeModal() { if ($('modal').open)
    $('modal').close(); }
$('modal').addEventListener('cancel', e => e.preventDefault());
function btn(label, action, cls = '', disabled = false) { return `<button class="${cls}" onclick="${action}" ${disabled ? 'disabled' : ''}>${label}</button>`; }
function screen(play) { $('menu').hidden = play; $('casino').hidden = !play; }
function say(t) { g.message = t; g.log.push(t); g.log = g.log.slice(-40); $('dealer').textContent = t; }
function newGame() { if (load() && !confirm('Start over and replace the saved session?'))
    return; epoch++; g = { balance: 1000, ai: names.map((name, i) => ({ name, i, balance: 1000, hand: [], speech: 'Ready.', look: looks[i] })), round: 0, turn: 0, phase: 'bet', pot: 0, bet: 0, hand: [], deck: [], selected: null, log: [], message: 'Suit Up! Welcome to MacLaren’s Pub.', wins: 0, losses: 0, draws: 0, biggest: 0, events: 0, rescues: [], order: names.map((_, i) => i), bonus: Array(names.length + 1).fill(0) }; screen(true); betScreen(); eggToast('Suit Up!'); }
function resume() { g = load(); if (!g) {
    modal('<h2>No saved game</h2>' + btn('Close', 'closeModal()'));
    return;
} epoch++; screen(true); render(); if (g.phase === 'bet')
    betScreen();
else if (g.phase === 'rescue')
    rescueScreen();
else if (g.phase === 'wheel')
    wheelScreen();
else if (g.phase === 'event')
    eventScreen();
else if (g.phase === 'result') {
    if (g.intervention)
        interventionScreen();
    else
        resultScreen();
}
else if (g.phase === 'ai')
    opponentTurns(); }
function goMenu() { if (['ai', 'spinning', 'resolving'].includes(g.phase))
    return; save(); closeModal(); screen(false); }
function help() { modal(`<h2>How to play</h2><p>Choose an opening bet, spin the wheel and play four turns. Each turn draw a ninth tile, then discard down to eight. On the final turn keep nine tiles for the showdown. Three disjoint triples immediately qualify for a Swarley declaration.</p><p>Each valid group earns 10 points (dragon triples 12). Each distinct matching pair adds 1 point, even inside groups. Highest score wins; ties split the pot. Double score doubles hand points; Wild round adds 2 per group. Wheel and event bonuses may change scores. You may raise once per round; opponents may call or decline (a decline cancels the raise). Forfeiting the challenge awards the pot to the strongest opponent.</p><p>Groups: identical triple; same-suit consecutive straight; three different winds; all three dragons; same rank across three suits. Jelly beans follow turn 1, Chicken follows turn 2, and a guaranteed dice duel and playing-card showdown follow turn 3. Dice: choose an opponent, roll two dice each; higher total wins (you earn 5 points, or the opponent earns 3); ties earn neither. Below 25 chips, a fictional Bro Code rescue offers Sell Ted (250 chips) or Sell Marshall (500 chips), each once per session. In the card showdown, choose one of three face-down cards from a standard 52-card deck. Each opponent receives one card. Highest rank wins (+5 points); tied highest cards earn +3 each. Ace is high; suits are equal. All event rewards are score bonuses, not real money. Keyboard: D draw, Enter discard, H hint.</p>${btn('Close', 'closeModal()')}`); }
function stats() { let a = g || load(); modal(`<h2>Statistics</h2><p>${a ? `Chips: ${a.balance} · Wins: ${a.wins} · Losses: ${a.losses} · Ties: ${a.draws}<br>Biggest payout: ${a.biggest} · Events: ${a.events}` : 'No games yet.'}</p>${btn('Close', 'closeModal()')}`); }
function settings() { modal(`<h2>Settings</h2><p>Sound effects: ${sound ? 'On' : 'Off'}</p>${btn('Toggle sound', 'sound=!sound;settings()')}${btn('Close', 'closeModal()')}`); }
function betScreen() { g.phase = 'bet'; g.hand = []; g.pot = 0; g.bet = 0; g.turn = 0; g.selected = null; g.rule = ''; g.hint = ''; g.ai.forEach(a => { if (a.balance < 25) {
    a.balance = 1000;
    a.speech = 'New buy-in.';
} a.hand = []; }); if (g.balance < 25) {
    g.phase = 'rescue';
    render();
    rescueScreen();
    return;
} render(); let options = [25, 50, 100, 200].map(n => btn(n + ' chips', `startRound(${n})`, 'primary', g.balance < n || g.ai.some(a => a.balance < n))).join(''); modal(`<h2>Round ${g.round + 1} · Opening wager</h2><p>Choose your stake. Four short turns, guaranteed Jelly Beans and Chicken, guaranteed dice and playing-card challenges, one showdown.</p><div class="betpick">${options}</div>${g.balance < 25 ? '<p>Out of chips. Start a new session from the menu.</p>' : ''}${btn('Main menu', 'goMenu()')}`); }
function startRound(n) { if (g.phase !== 'bet' || ![25, 50, 100, 200].includes(n) || g.balance < n || g.ai.some(a => a.balance < n))
    return; g.round++; g.hint = ''; g.pineapple = Math.random() < .12; g.bet = n; g.pot = n * (g.ai.length + 1); g.balance -= n; g.ai.forEach(a => { a.balance -= n; a.speech = 'I am in.'; }); g.deck = deck(); g.hand = g.deck.splice(0, 8); g.ai.forEach(a => a.hand = g.deck.splice(0, 8)); g.bonus = Array(g.ai.length + 1).fill(0); g.turn = 0; g.raised = false; g.selected = null; g.last = ''; g.phase = 'wheel'; g.rule = ''; g.eventCount = 0; g.eventType = null; g.cardChallenge = null; g.cardResult = null; g.extraDone = false; say('Dealer: Spin the wheel to set the round.'); render(); wheelScreen(); if (n === 200)
    eggToast('Challenge Accepted!'); }
function wheelScreen() { let parts = wheel.map((x, i) => { let a = (i * 45 - 112.5) * Math.PI / 180, b = a + Math.PI / 4, m = (i * 45 - 90) * Math.PI / 180; return `<path d="M150 150 L${150 + 138 * Math.cos(a)} ${150 + 138 * Math.sin(a)} A138 138 0 0 1 ${150 + 138 * Math.cos(b)} ${150 + 138 * Math.sin(b)} Z" fill="${['#963b31', '#733e31', '#937337', '#392421'][i % 4]}" stroke="#d7b97a"/><text x="${150 + 94 * Math.cos(m)}" y="${154 + 94 * Math.sin(m)}" font-size="11" fill="#fff1cd" text-anchor="middle" transform="rotate(${i * 45},${150 + 94 * Math.cos(m)},${150 + 94 * Math.sin(m)})">${x}</text>`; }).join(''); modal(`<div class="price-banner">THE PRICE IS RIGHT</div><div class="wheel-host"><svg viewBox="0 0 100 110" role="img" aria-label="Illustrated Bob Barker"><path d="M5 110V92Q10 78 35 73H65Q90 78 95 92V110" fill="#292932"/><path d="M35 74L50 98L65 74" fill="#fff1dc"/><path d="M50 85L45 105H55Z" fill="#9c3634"/><ellipse cx="50" cy="42" rx="25" ry="34" fill="#e4b58c"/><path d="M24 37Q15 6 46 5Q83 2 77 36L69 24Q42 29 30 19Z" fill="#f2eee5"/><path d="M36 58Q50 68 64 58" fill="none" stroke="#855043" stroke-width="2"/><circle cx="40" cy="43" r="2"/><circle cx="60" cy="43" r="2"/><path d="M82 100L70 70" stroke="#c6b8a4" stroke-width="4"/><circle cx="70" cy="70" r="5" fill="#353535"/></svg><div><b>Bob Barker</b><br><small>Tonight’s wheel host</small><p>Barney: Hi, Dad!</p></div></div><div class="wheelwrap"><svg class="wheel" id="wheel" viewBox="0 0 300 300">${parts}<circle cx="150" cy="150" r="140" fill="none" stroke="#c6a45e" stroke-width="6"/><circle cx="150" cy="150" r="17" fill="#e2c17b"/></svg></div><div id="wheelResult"></div>${btn('Come on down!', 'spin()', 'primary')}`); }
function spin() { if (g.phase !== 'wheel')
    return; let i = rand(8); g.phase = 'spinning'; $('modalbody').querySelector('button').disabled = true; $('wheel').style.transform = `rotate(${1440 - i * 45}deg)`; gameShowSound(); setTimeout(() => { g.rule = wheel[i]; g.phase = 'draw'; say('Dealer: ' + g.rule + '! Prepare your first draw.'); $('wheelResult').innerHTML = '<div class="result">' + g.rule + '</div>'; let b = $('modalbody').querySelector('button'); b.disabled = false; b.textContent = 'Deal me in'; b.onclick = () => { closeModal(); render(); }; render(); }, 1700); }
function avatarHTML(i) { let initial = names[i].split(' ')[1][0]; return `<div class="mini-avatar ${looks[i]}" aria-label="${names[i]} avatar"><span class="hair"></span><span class="head"></span><span class="body"></span><span class="shirt"></span><span class="accessory"></span><span class="legs"></span><span class="feet"></span><span class="label">${initial}</span></div>`; }
function sorted() { g.hand.sort((a, b) => a.s - b.s || a.r - b.r); }
function render() { if (!g)
    return; sorted(); $('balance').textContent = g.balance; $('pot').textContent = g.pot; $('round').textContent = 'ROUND ' + g.round; $('rule').textContent = g.rule || 'Opening wager'; $('step').textContent = 'TURN ' + Math.min(g.turn + 1, 4) + ' / 4'; $('dealer').textContent = g.message; $('last').textContent = g.last ? 'Last discard: ' + g.last : ''; let ev = evaluate(g.hand), ids = ev.groups.flatMap(x => x.ids); $('hand').innerHTML = g.hand.map(t => tileHTML(t, g.phase === 'discard' ? `select(${t.id})` : '', g.selected === t.id, ids.includes(t.id))).join(''); $('pineapple').hidden = !g.pineapple; $('objective').textContent = `YOU · ${ev.groups.length} groups · ${score(g.hand, 0)} points · ${ev.groups.map(x => x.name).join(' / ') || 'Build triples or straights'}`; g.order.forEach((i, j) => { let a = g.ai[i]; $(['west', 'northwest', 'north', 'northeast', 'east'][j]).innerHTML = `${avatarHTML(i)}<b>${a.name}</b><div><small>${titles[i]} · ${a.balance} chips</small></div><div class="outfit-tag">${lookTags[i]}</div><div class="speech">${a.speech}</div><div class="backs">${a.hand.map(() => '<i class="back"></i>').join('')}</div>`; }); let p = g.phase, active = ['draw', 'discard'].includes(p); $('actions').innerHTML = p === 'result' ? btn('Next round', 'betScreen()', 'primary') + btn('Review showdown', 'resultScreen()') : p === 'rescue' ? btn('Bro Code rescue', 'rescueScreen()', 'primary') : p === 'bet' ? btn('Choose bet', 'betScreen()', 'primary') : p === 'event' ? btn('Play event', 'eventScreen()', 'primary') : p === 'wheel' ? btn('Spin wheel', 'wheelScreen()', 'primary') : btn('Draw tile [D]', 'draw()', 'primary', p !== 'draw') + btn(g.turn === 3 ? 'Keep hand / showdown' : 'Discard selected', 'discard()', '', p !== 'discard' || g.turn !== 3 && g.selected === null) + btn('Raise +25', 'raise()', '', !active || g.raised || g.balance < 25) + btn('Declare Swarley', 'declare()', 'primary', p !== 'discard' || ev.groups.length < 3) + btn('Forfeit challenge', 'fold()', 'danger', !active) + btn('Consult the playbook', 'hint()', '', !active); $('hint').textContent = (g.hint && !g.hint.startsWith('Marshall:') ? g.hint : 'The Setup: Consult the playbook for a strategy suited to your hand. Gold glow marks scoring groups.'); $('log').textContent = g.log.join('\n'); $('log').style.whiteSpace = 'pre-line'; $('log').scrollTop = $('log').scrollHeight; if (!['spinning', 'resolving'].includes(p))
    save(); }
function score(h, i) { let v = evaluate(h).total; return (g.rule === 'Double score' ? v * 2 : g.rule === 'Wild round' ? v + evaluate(h).groups.length * 2 : v) + g.bonus[i]; }
function draw() { if (g.phase !== 'draw')
    return; let t = g.deck.pop(); g.hand.push(t); g.phase = 'discard'; g.selected = null; if (g.turn === 0 && Math.random() < .18)
    eggToast('Dealer: 83% chance of winning! (Completely made up.)'); say('Dealer: ' + (g.turn === 3 ? 'Final draw. Keep your nine tiles for the showdown.' : 'Choose a tile to discard.')); beep(510); render(); }
function select(id) { if (g.phase !== 'discard')
    return; g.selected = g.selected === id ? null : id; beep(330); render(); }
function discard() { if (g.phase !== 'discard' || g.turn !== 3 && g.selected === null)
    return; if (g.turn !== 3) {
    let i = g.hand.findIndex(t => t.id === g.selected);
    if (i < 0)
        return;
    g.last = tileName(g.hand.splice(i, 1)[0]);
    say('You discard ' + g.last + '.');
} g.selected = null; g.phase = 'ai'; g.aiQueue = [...g.order]; render(); opponentTurns(); }
function opponentTurns() { let token = ++epoch; let order = g.aiQueue || [...g.order]; g.aiQueue = order; function next() { if (token !== epoch || g.phase !== 'ai')
    return; let i = order.shift(); if (i === undefined) {
    g.turn++;
    if (g.turn >= 4) {
        showdown();
        return;
    }
    if (g.turn <= 3) {
        g.eventType = g.turn === 1 ? 'Jelly beans' : g.turn === 2 ? 'Chicken' : 'Dice duel';
        g.phase = 'event';
        if (g.eventType === 'Mystery cards')
            prepareCards();
        say('Dealer: ' + g.eventType + '!');
        render();
        eventScreen();
    }
    else {
        g.phase = 'draw';
        say('Dealer: Your turn.');
        render();
    }
    return;
} let a = g.ai[i]; if (a.hand.length === 8) {
    a.hand.push(g.deck.pop());
    if (g.turn !== 3) {
        let j = i === 0 && Math.random() < .25 ? rand(a.hand.length) : bestDiscard(a.hand);
        g.last = tileName(a.hand.splice(j, 1)[0]);
        a.speech = pick(i === 0 ? ['I like these odds.', 'Raise the stakes!'] : i === 1 ? ['Patience is everything.', 'Interesting move.'] : i === 2 ? ['Bring out the chicken.', 'Expect the unexpected.'] : i === 3 ? ['Pulling. Them. Off.', 'These boots are lucky.'] : ['Suit up, even at bedtime.', 'Silk is my secret weapon.']);
        say(a.name + ' discards ' + g.last + '.');
    }
    else {
        a.speech = 'Ready for showdown.';
        say(a.name + ' keeps nine tiles.');
    }
} beep(290 + i * 80); render(); setTimeout(next, 330); } next(); }
function playbookTip() {
    const h = g.hand, e = evaluate(h), pairs = [];
    for (let i = 0; i < h.length; i++)
        for (let j = i + 1; j < h.length; j++)
            pairs.push([h[i], h[j]]);
    const tips = [];
    if (g.phase === 'discard' && e.groups.length >= 3)
        tips.push('The Swarley: Declare Swarley now to claim victory with three complete groups.');
    if (g.turn === 3 && g.phase === 'discard')
        return tips[0] || 'The Final Act: Keep all nine tiles and head to the showdown. The highest score wins.';
    if (g.phase === 'discard' && g.turn !== 3 && h.length) {
        const t = h[bestDiscard(h)];
        tips.push('The Loose End: Discard ' + tileName(t) + ' to preserve your strongest scoring possibilities.');
    }
    if (g.rule === 'Split tiles' && !g.extraDone)
        tips.push('The Splitter: When the split challenge appears, choose the stronger half of your tiles to earn bonus points.');
    if (pairs.some(([a, b]) => a.s === b.s && a.r === b.r))
        tips.push('The Triple Threat: Keep identical tiles and look for a third to complete a triple.');
    if (pairs.some(([a, b]) => a.s === b.s && a.s < 3 && Math.abs(a.r - b.r) > 0 && Math.abs(a.r - b.r) <= 2))
        tips.push('The Smooth Operator: Keep consecutive tiles of the same suit to build a straight.');
    if (h.filter(t => t.s === 3 && t.r >= 5).length)
        tips.push('The Dragon Tamer: Collect one red, one green and one white dragon for a Dragon Alliance.');
    if (h.filter(t => t.s === 3 && t.r <= 4).length)
        tips.push('The Wind Whisperer: Collect three different winds to complete a group.');
    if (pairs.some(([a, b]) => a.s < 3 && b.s < 3 && a.s !== b.s && a.r === b.r))
        tips.push('The Perfect Match: Collect the same rank across all three numbered suits.');
    if (e.groups.length >= 2 && !g.raised && g.balance >= 25 && g.ai.every(a => a.balance >= 25))
        tips.push('The High Roller: Your hand has multiple scoring groups. Consider raising 25 chips, but remember opponents can still win.');
    if (!e.groups.length && g.turn >= 2)
        tips.push('The Great Escape: If the challenge is no longer worth continuing, forfeit it. You will lose your current wager.');
    if (!tips.length)
        tips.push('The Setup: Draw a tile and look for matching ranks or nearby numbers in the same suit.');
    if (tips[0].startsWith('The Swarley:'))
        return tips[0];
    const index = tips.indexOf(g.hint);
    return tips[(index + 1) % tips.length];
}
function hint() { if (!['draw', 'discard'].includes(g.phase))
    return; g.hint = playbookTip(); render(); }
function raise() { if (!['draw', 'discard'].includes(g.phase) || g.raised || g.balance < 25)
    return; g.raised = true; if (g.ai.some(a => a.balance < 25) || Math.random() < .15) {
    say('Mr. Chen declines. The raise is cancelled.');
}
else {
    g.balance -= 25;
    g.ai.forEach(a => { a.balance -= 25; a.speech = 'I call.'; });
    g.bet += 25;
    g.pot += 25 * (g.ai.length + 1);
    say('All five opponents call your raise.');
    beep(650);
} render(); $('pot').classList.add('pulse'); setTimeout(() => $('pot').classList.remove('pulse'), 450); }
function declare() { if (g.phase === 'discard' && evaluate(g.hand).groups.length >= 3) {
    award([0], 'SWARLEY! Three complete groups.');
} }
function fold() { if (!['draw', 'discard'].includes(g.phase) || !confirm('Forfeit challenge and surrender the pot?'))
    return; let s = g.ai.map((a, i) => score(a.hand, i + 1)), m = Math.max(...s); award(s.map((v, i) => v === m ? i + 1 : -1).filter(i => i > 0), 'Challenge forfeited. Best opponent hand wins.'); }
function eventScreen() { let t = g.eventType; let common = '<p>Win bonus points toward the showdown. No extra chips required.</p>'; let h = `<h2>${t}</h2>${common}`; if (t === 'Jelly beans')
    h += '<p>Three attendants hide one orange and two black beans. Choose an attendant.</p>' + [0, 1, 2].map(i => btn('🎩 ' + (i + 1), `resolveEvent(${i})`, 'choice')).join(''); if (t === 'Chicken')
    h += '<div id="hen" class="chicken">🐔</div><p>Predict which tile the chicken will peck.</p>' + [0, 1, 2].map(i => btn(['東', '中', '發'][i], `resolveEvent(${i})`, 'choice')).join(''); if (t === 'Dice duel') {
    diceScreen();
    return;
} if (t === 'Mystery cards') {
    cardScreen();
    return;
} if (t === 'Switch seats')
    h += '<p>Rotate the opponents and change turn order. Choose direction.</p>' + btn('↶ Left', 'resolveEvent(0)') + btn('↷ Right', 'resolveEvent(1)'); if (t === 'Split tiles')
    h += '<p>Split your hand into two groups. Choose the half whose current score you think is higher.</p>' + [0, 1].map(i => `<div class="reveal">${g.hand.slice(i * 4, i * 4 + 4).map(t => tileHTML(t)).join('')}</div>${btn('Choose half ' + (i + 1), `resolveEvent(${i})`)}`).join(''); modal(h); }
function resolveEvent(i) { if (g.phase !== 'event')
    return; let t = g.eventType; if (t === 'Mystery cards') {
    resolveCards(i);
    return;
} if (t === 'Dice duel') {
    rollDuel(i);
    return;
} let points = 0, msg = '', win = rand(3); g.phase = 'resolving'; $('modalbody').querySelectorAll('button').forEach(b => b.disabled = true); if (t === 'Jelly beans') {
    points = i === win ? 6 : 0;
    msg = `Attendant ${win + 1} had the orange bean. ${points ? '🟠 Triple bonus!' : '⚫ Black bean.'}`;
} if (t === 'Chicken') {
    points = i === win ? 5 : 0;
    msg = '🐔 The chicken pecked ' + ['East', 'Red dragon', 'Green dragon'][win] + '.';
    $('hen').style.transform = `translateX(${(win - 1) * 85}px) rotate(15deg)`;
} if (t === 'Switch seats') {
    g.order = i === 0 ? [...g.order.slice(1), g.order[0]] : [g.order[g.order.length - 1], ...g.order.slice(0, -1)];
    points = 2;
    msg = 'Seats switched. New turn order!';
} if (t === 'Split tiles') {
    let s = [evaluate(g.hand.slice(0, 4)).total, evaluate(g.hand.slice(4, 8)).total];
    points = s[i] >= s[1 - i] ? 4 : 0;
    msg = `Half scores: ${s[0]} and ${s[1]}.`;
} beep(740); setTimeout(() => { g.bonus[0] += points; g.events++; g.eventCount++; g.phase = 'draw'; say(`${t}: ${msg} (${points >= 0 ? '+' : ''}${points} points)`); if (g.turn === 3 && !g.cardResult) {
    g.eventType = 'Mystery cards';
    g.phase = 'event';
    prepareCards();
} render(); modal(`<h2>${t}</h2><div class="result">${points >= 0 ? '+' : ''}${points} points</div><p>${msg}</p>${g.phase === 'event' ? btn('Continue to playing cards', 'eventScreen()', 'primary') : btn('Back to table', 'closeModal()', 'primary')}`); }, 700); }
function showdown() { let s = [score(g.hand, 0), ...g.ai.map((a, i) => score(a.hand, i + 1))], m = Math.max(...s); award(s.map((v, i) => v === m ? i : -1).filter(i => i >= 0), 'Final showdown — highest score wins.'); }
function award(w, msg) { let p = g.pot, share = Math.floor(p / w.length); w.forEach((i, j) => { let n = share + (j === 0 ? p % w.length : 0); if (i === 0) {
    g.balance += n;
    g.biggest = Math.max(g.biggest, n);
}
else
    g.ai[i - 1].balance += n; }); if (w.includes(0)) {
    if (w.length === 1)
        g.wins++;
    else
        g.draws++;
}
else
    g.losses++; g.lossStreak = w.includes(0) ? 0 : (g.lossStreak || 0) + 1; g.intervention = !w.includes(0) && g.lossStreak % 5 === 0; g.nakedOffer = !w.includes(0) && Math.random() < .12; g.nakedResolved = false; g.nakedMessage = ''; g.result = { w, msg, p }; g.pot = 0; g.phase = 'result'; say(msg); beep(w.includes(0) ? 880 : 180); render(); if (g.intervention)
    interventionScreen();
else
    resultScreen(); }
function resultScreen() { let r = g.result; let all = [{ name: 'You', hand: g.hand }, ...g.ai]; modal(`<h2>${r.w.includes(0) ? r.w.length === 1 ? (r.p >= 400 ? 'LEGEND — WAIT FOR IT — DARY!' : 'Victory!') : 'Shared victory' : 'Round over'}</h2>${r.w.includes(0) && r.p >= 400 ? '<div class="legend">LEGEND<span> — wait for it — DARY!</span></div>' : ''}${!r.w.includes(0) && Math.max(...g.ai.map((a, i) => score(a.hand, i + 1))) - score(g.hand, 0) >= 10 ? '<p>Dealer: Classic Schmosby.</p>' : ''}<p>${r.msg}<br>${r.w.map(i => all[i].name).join(' & ')} receive ${r.p} chips total.</p>${all.map((a, i) => `<div class="scoreline"><b>${a.name} · ${score(a.hand, i)} points ${r.w.includes(i) ? '★' : ''}</b><div class="reveal">${a.hand.map(t => tileHTML(t)).join('')}</div></div>`).join('')}${g.nakedOffer && !g.nakedResolved ? '<p>The Naked Man: a second chance? Works two out of three times.</p>' + btn('Try the Naked Man', 'nakedMan()') : ''}${g.nakedMessage ? '<p>' + g.nakedMessage + '</p>' : ''}${btn('Next round', 'betScreen()', 'primary')}${btn('Main menu', 'goMenu()')}`); }
document.addEventListener('keydown', e => { if (!g || $('casino').hidden || $('modal').open || e.repeat)
    return; if (e.key.toLowerCase() === 'd')
    draw(); if (e.key.toLowerCase() === 'h')
    hint(); if (e.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON')
    discard(); });
// A real 52-card deck, independent of the Mahjong wall.
function playingDeck() { return shuffle(['♠', '♥', '♣', '♦'].flatMap(suit => Array.from({ length: 13 }, (_, i) => ({ suit, rank: i + 2 })))); }
function prepareCards() { if (!g.cardChallenge) {
    const pack = playingDeck();
    g.cardChallenge = { choices: pack.splice(0, 3), opponents: pack.splice(0, g.ai.length) };
} }
function cardRank(c) { return ({ 11: 'J', 12: 'Q', 13: 'K', 14: 'A' })[c.rank] || String(c.rank); }
function cardFace(c) { return `<div class="playing-card ${'♥♦'.includes(c.suit) ? 'card-red' : ''}"><span class="card-corner">${cardRank(c)}<br>${c.suit}</span><span class="card-pip">${c.suit}</span><span class="card-corner bottom">${cardRank(c)}<br>${c.suit}</span></div>`; }
function cardScreen() { prepareCards(); save(); modal(`<h2>Playing cards · High card</h2><p>The dealer has dealt from a standard 52-card deck. Pick one of three cards to face all five opponents. Ace is high; suits are equal.</p><div class="card-opponents">${g.ai.map(a => `<div><small>${a.name}</small><div class="card-back mini">♠</div></div>`).join('')}</div><p>Choose your card</p><div class="card-choices">${[0, 1, 2].map(i => `<button class="card-back" onclick="resolveCards(${i})" aria-label="Choose card ${i + 1}"><span>♠</span><small>${i + 1}</small></button>`).join('')}</div><p>Highest card: +5 score points. Tied highest: +3 each.</p>`); }
function resolveCards(i) { if (g.phase !== 'event' || g.eventType !== 'Mystery cards' || !Number.isInteger(i) || i < 0 || i > 2 || g.cardResult)
    return; prepareCards(); const cards = [g.cardChallenge.choices[i], ...g.cardChallenge.opponents], highest = Math.max(...cards.map(c => c.rank)), winners = cards.map((c, j) => c.rank === highest ? j : -1).filter(j => j >= 0), reward = winners.length === 1 ? 5 : 3; winners.forEach(j => g.bonus[j] += reward); g.cardResult = { cards, winners, reward }; g.events++; g.eventCount++; g.phase = 'draw'; const labels = ['You', ...g.ai.map(a => a.name)]; if (['Switch seats', 'Split tiles'].includes(g.rule) && !g.extraDone) {
    g.extraDone = true;
    g.eventType = g.rule;
    g.phase = 'event';
} say('Playing cards: ' + winners.map(j => labels[j]).join(' & ') + ' win +' + reward + ' points.'); beep(winners.includes(0) ? 880 : 300); render(); modal(`<h2>Card showdown</h2>${cards[0].rank === 12 && cards[0].suit === '♥' ? '<div class="sparkles">✦ Robin Sparkles ✦<br>Let’s Go to the Mall!</div>' : ''}<div class="card-reveal">${cards.map((c, j) => `<div class="${winners.includes(j) ? 'card-winner' : ''}"><small>${labels[j]}</small>${cardFace(c)}<small>${winners.includes(j) ? '+' + reward + ' points' : '—'}</small></div>`).join('')}</div><p>${winners.map(j => labels[j]).join(' & ')} win the card challenge.</p>${g.phase === 'event' ? btn('Continue to wheel bonus event', 'eventScreen()', 'primary') : btn('Back to table', 'closeModal()', 'primary')}`); }
// Guaranteed animated dice duel, followed by the regular card showdown.
function diceScreen() { modal(`<h2>Dice duel</h2><p>Choose your challenger. Two six-sided dice each. Higher total wins.</p><div class="dice-board"><div><small>YOU</small><div class="dice-pair">⚀ ⚀</div></div><div><small>CHALLENGER</small><div class="dice-pair">⚀ ⚀</div></div></div><p>Win: +5 points · Loss: opponent +3 · Tie: no bonus</p>${names.map((n, i) => btn(n, `rollDuel(${i})`)).join('')}`); }
function diceFaces(a) { return a.map(n => `<span class="die" aria-label="${n}">${'⚀⚁⚂⚃⚄⚅'[n - 1]}</span>`).join(''); }
function rollDuel(i) { if (g.phase !== 'event' || g.eventType !== 'Dice duel' || !Number.isInteger(i) || i < 0 || i >= g.ai.length)
    return; const mine = [1 + rand(6), 1 + rand(6)], theirs = [1 + rand(6), 1 + rand(6)], a = mine[0] + mine[1], b = theirs[0] + theirs[1], token = epoch; g.phase = 'resolving'; const board = (m, t) => `<div class="dice-board"><div><small>YOU</small><div class="dice-pair">${diceFaces(m)}</div></div><div><small>${names[i]}</small><div class="dice-pair">${diceFaces(t)}</div></div></div>`; modal(`<h2>Rolling the dice…</h2><div class="rolling">${board(mine, theirs)}</div>`); beep(350); setTimeout(() => { if (epoch !== token || g.phase !== 'resolving')
    return; let result = a > b ? 'You win! +5 points' : a < b ? names[i] + ' wins! +3 points' : 'Tie — no bonus'; if (a > b)
    g.bonus[0] += 5; if (a < b)
    g.bonus[i + 1] += 3; g.events++; g.eventCount++; g.eventType = 'Mystery cards'; g.phase = 'event'; prepareCards(); say(`Dice duel: You ${a}, ${names[i]} ${b}. ${result}`); render(); if (a === 12)
    slapSound();
else
    beep(a > b ? 880 : 300); modal(`<h2>Dice duel result</h2>${a === 12 ? '<div class="slap">SLAP BET! ✋</div>' : ''}${board(mine, theirs)}<p>Your total: ${a} · ${names[i]}: ${b}</p><div class="result">${result}</div>${btn('Continue to playing cards', 'eventScreen()', 'primary')}`); }, 850); }
// Fictional HIMYM Easter egg. No real-world transaction or currency.
function rescueScreen() { if (g.phase !== 'rescue')
    return; g.rescues ??= []; const used = g.rescues; modal(`<h2>You're out of chips!</h2><p>Dealer: You need at least 25 chips to play. Barney has a very questionable backup plan.</p><div class="rescue-options"><div><h3>Ted</h3><p>250 virtual chips</p>${btn(used.includes('Ted') ? 'Ted already sold' : 'Sell Ted', "rescue('Ted')", 'primary', used.includes('Ted'))}</div><div><h3>Marshall</h3><p>500 virtual chips</p><p>Judge Fudge!</p>${btn(used.includes('Marshall') ? 'Marshall already sold' : 'Sell Marshall', "rescue('Marshall')", 'primary', used.includes('Marshall'))}</div></div>${used.length === 2 ? '<p>Both rescues are used. Start a new game from the menu.</p>' : ''}${btn('Main menu', 'goMenu()')}`); save(); }
function rescue(who) { if (g.phase !== 'rescue' || g.balance >= 25 || !['Ted', 'Marshall'].includes(who))
    return; g.rescues ??= []; if (g.rescues.includes(who))
    return; const value = who === 'Marshall' ? 500 : 250; g.rescues.push(who); g.balance += value; say(`Bro Code rescue: ${who} brings ${value} chips. ${who === 'Marshall' ? 'Judge Fudge!' : 'Have you met Ted?'}`); beep(660); betScreen(); }
// Contextual references; no external media or services.
let toastTimer;
function eggToast(text) { if ($('modal').open) {
    const note = document.createElement('p');
    note.className = 'modal-egg';
    note.textContent = text;
    $('modalbody').prepend(note);
    return;
} const e = $('eggtoast'); e.textContent = text; e.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => e.hidden = true, 3200); }
function gameShowSound() { [392, 523, 659, 784].forEach((f, i) => setTimeout(() => beep(f), i * 115)); }
function slapSound() { if (!sound)
    return; try {
    audio ??= new AudioContext();
    audio.resume();
    const n = audio.createBuffer(1, Math.floor(audio.sampleRate * .16), audio.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++)
        d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * .13));
    const b = audio.createBufferSource(), v = audio.createGain();
    b.buffer = n;
    v.gain.value = .35;
    b.connect(v).connect(audio.destination);
    b.start();
}
catch { } }
function interventionScreen() { modal(`<div class="intervention-banner">INTERVENTION</div><p>Your friends are concerned about your playing skills.</p>${btn('Intervention accepted', 'dismissIntervention()', 'primary')}${btn('Challenge accepted', 'dismissIntervention()')}`); }
function dismissIntervention() { g.intervention = false; save(); resultScreen(); }
function nakedMan() { if (g.phase !== 'result' || !g.nakedOffer || g.nakedResolved)
    return; g.nakedResolved = true; const success = rand(3) !== 0; if (success)
    g.balance += 25; g.nakedMessage = success ? 'The Naked Man works! +25 chips.' : 'Not this time. No chips recovered.'; render(); resultScreen(); }
