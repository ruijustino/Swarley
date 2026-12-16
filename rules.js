const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = n => Math.floor(Math.random() * n);
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) {
    let j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
} return a; }
function deck() { let a = []; for (let s = 0; s < 4; s++)
    for (let r = 1; r <= (s === 3 ? 7 : 9); r++)
        for (let k = 0; k < 4; k++)
            a.push({ s, r, id: a.length }); return shuffle(a); }
function combo(a, b, c) { let t = [a, b, c].sort((x, y) => x.r - y.r); if (a.s === b.s && b.s === c.s && a.r === b.r && b.r === c.r)
    return a.s === 3 && a.r >= 5 ? 'Swarley' : 'Triple'; if (a.s === b.s && b.s === c.s && a.s < 3 && t[1].r === t[0].r + 1 && t[2].r === t[1].r + 1)
    return 'Straight'; if (t.every(x => x.s === 3) && new Set(t.map(x => x.r)).size === 3) {
    if (t[0].r >= 5)
        return 'Dragon alliance';
    if (t[2].r <= 4)
        return 'Three winds';
} if (a.r === b.r && b.r === c.r && new Set([a.s, b.s, c.s]).size === 3 && t.every(x => x.s < 3))
    return 'Imperial trinity'; return ''; }
function evaluate(h) { let memo = new Map(); function rec(mask) { if (!mask)
    return { points: 0, groups: [] }; if (memo.has(mask))
    return memo.get(mask); let i = 0; while (!(mask & (1 << i)))
    i++; let rest = mask ^ (1 << i), best = rec(rest); for (let j = i + 1; j < h.length; j++)
    if (rest & (1 << j))
        for (let k = j + 1; k < h.length; k++)
            if (rest & (1 << k)) {
                let name = combo(h[i], h[j], h[k]);
                if (name) {
                    let sub = rec(rest ^ (1 << j) ^ (1 << k)), p = sub.points + 10 + (name === 'Swarley' ? 2 : 0);
                    if (p > best.points)
                        best = { points: p, groups: [{ name, ids: [h[i].id, h[j].id, h[k].id] }, ...sub.groups] };
                }
            } memo.set(mask, best); return best; } let best = rec((1 << h.length) - 1); let counts = {}; for (let t of h) {
    let k = t.s + ':' + t.r;
    counts[k] = (counts[k] || 0) + 1;
} let pairs = Object.values(counts).filter(n => n >= 2).length; return { ...best, total: best.points + pairs, pairs }; }
function bestDiscard(h) { let best = -1, idx = 0; for (let i = 0; i < h.length; i++) {
    let a = h.filter((_, j) => i !== j), v = evaluate(a).total;
    for (let x = 0; x < a.length; x++)
        for (let y = x + 1; y < a.length; y++)
            if (a[x].s === a[y].s && a[x].s < 3 && Math.abs(a[x].r - a[y].r) <= 2)
                v += .08;
    if (v > best) {
        best = v;
        idx = i;
    }
} return idx; }
function tileName(t) { return t.s === 3 ? ['East', 'South', 'West', 'North', 'Red dragon', 'Green dragon', 'White dragon'][t.r - 1] : t.r + ' ' + ['Characters', 'Bamboo', 'Circles'][t.s]; }
function tileHTML(t, action = '', selected = false, match = false) { let symbol = t.s === 3 ? ['東', '南', '西', '北', '中', '發', '白'][t.r - 1] : t.s === 0 ? ['一', '二', '三', '四', '五', '六', '七', '八', '九'][t.r - 1] : t.s === 1 ? '▥'.repeat(Math.min(t.r, 3)) : '●'.repeat(Math.min(t.r, 3)); let label = t.s === 3 ? tileName(t) : t.r + ' ' + ['萬', 'Bamboo', 'Dots'][t.s]; return `<button class="tile ${t.s === 0 || t.s === 3 && t.r === 5 ? 'red' : t.s === 2 ? 'blue' : ''} ${selected ? 'selected' : ''} ${match ? 'match' : ''}" ${action ? 'onclick="' + action + '"' : 'disabled'} aria-label="${tileName(t)}">${symbol}<small>${label}</small></button>`; }
