/* =============================================================
 * 算 24 点 · 计算引擎（零依赖）
 * 精确分数运算 / 表达式树 / 求解器 / 提示 / 发牌
 * 同时支持浏览器全局 Engine24 与 Node require（用于单元测试）
 * ============================================================= */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.Engine24 = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TARGET = 24;
  const OPS = ['+', '-', '×', '÷'];
  const OP_TEXT = { '+': '+', '-': '−', '×': '×', '÷': '÷' };
  const OP_PREC = { '+': 1, '-': 1, '×': 2, '÷': 2 };
  const SUITS = [
    { key: 'spade', glyph: '♠', red: false },
    { key: 'heart', glyph: '♥', red: true },
    { key: 'club', glyph: '♣', red: false },
    { key: 'diamond', glyph: '♦', red: true }
  ];
  const RANK_LABELS = {
    1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7',
    8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K'
  };
  const JQK_MODES = ['standard', 'ten'];
  const JQK_TEXT = {
    standard: 'J=11、Q=12、K=13',
    ten: 'J、Q、K 都算 10'
  };

  /** 规范化 JQK 计值方式：standard = 11/12/13，ten = 都算 10 */
  function normalizeJqk(value) {
    return value === 'ten' ? 'ten' : 'standard';
  }

  /** 单张牌参与运算的点数 */
  function cardValue(rank, jqk) {
    return jqk === 'ten' && rank >= 11 ? 10 : rank;
  }

  /* ---------------- 精确分数 ---------------- */

  function gcd(a, b) {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) {
      const t = a % b;
      a = b;
      b = t;
    }
    return a || 1;
  }

  function frac(n, d) {
    if (d === undefined) d = 1;
    if (d === 0) throw new Error('Division by zero');
    if (d < 0) { n = -n; d = -d; }
    if (n === 0) return { n: 0, d: 1 };
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  }

  function add(a, b) { return frac(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { return frac(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mul(a, b) { return frac(a.n * b.n, a.d * b.d); }
  function div(a, b) {
    if (b.n === 0) return null;
    return frac(a.n * b.d, a.d * b.n);
  }

  /** 执行一次合并；除数为 0 时返回 null */
  function applyOp(a, op, b) {
    switch (op) {
      case '+': return add(a, b);
      case '-': return sub(a, b);
      case '×': return mul(a, b);
      case '÷': return div(a, b);
      default: return null;
    }
  }

  function isTarget(value) {
    return value.n === TARGET * value.d;
  }

  function valueKey(value) {
    return value.n + '/' + value.d;
  }

  /** 牌面 / 结果的可读文本：整数或最简分数 */
  function formatValue(value) {
    const sign = value.n < 0 ? '−' : '';
    const abs = Math.abs(value.n);
    if (value.d === 1) return sign + abs;
    return sign + abs + '/' + value.d;
  }

  /* ---------------- 表达式树 ---------------- */

  function leafNode(value, label) {
    const node = { type: 'num', val: value.n };
    if (label) node.label = String(label);
    return node;
  }

  function nodeOf(item) {
    return item.ast || leafNode(item.value, item.label);
  }

  function makeNode(op, leftItem, rightItem) {
    return { type: 'op', op: op, left: nodeOf(leftItem), right: nodeOf(rightItem) };
  }

  /**
   * 表达式转字符串，按运算符优先级省略多余括号。
   * 左侧同优先级不加括号；右侧同优先级仅在父运算为 − / ÷ 时加括号。
   */
  function formatAst(node, parentOp, side) {
    if (!node) return '';
    if (node.type === 'num') return node.label || String(node.val);
    const prec = OP_PREC[node.op];
    const parentPrec = parentOp ? OP_PREC[parentOp] : 0;
    const needParens = !!parentOp && (
      prec < parentPrec ||
      (side === 'right' && prec === parentPrec && (parentOp === '-' || parentOp === '÷'))
    );
    const inner =
      formatAst(node.left, node.op, 'left') +
      ' ' + OP_TEXT[node.op] + ' ' +
      formatAst(node.right, node.op, 'right');
    return needParens ? '(' + inner + ')' : inner;
  }

  /* ---------------- 可解性快速判断 ---------------- */

  function canMake24(values) {
    const memo = new Set();

    function keyOf(list) {
      return list.map(valueKey).sort().join('|');
    }

    function solve(list) {
      if (list.length === 1) return isTarget(list[0]);
      const stateKey = keyOf(list);
      if (memo.has(stateKey)) return false;
      memo.add(stateKey);

      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i];
          const b = list[j];
          const outcomes = [add(a, b), mul(a, b), sub(a, b), sub(b, a)];
          if (b.n !== 0) outcomes.push(div(a, b));
          if (a.n !== 0) outcomes.push(div(b, a));

          const seen = new Set();
          const rest = [];
          for (let k = 0; k < list.length; k++) {
            if (k !== i && k !== j) rest.push(list[k]);
          }

          for (let o = 0; o < outcomes.length; o++) {
            const outcome = outcomes[o];
            const k = valueKey(outcome);
            if (seen.has(k)) continue;
            seen.add(k);
            if (solve(rest.concat([outcome]))) return true;
          }
        }
      }
      return false;
    }

    return solve(values.map(function (v) {
      return typeof v === 'number' ? frac(v, 1) : frac(v.n, v.d);
    }));
  }

  /* ---------------- 求解器（带启发式择优） ---------------- */

  /**
   * 中间结果代价：优先整数、非负、非零，使提示与参考答案更接近人工思路。
   * 代价非负，可用于分支剪枝。
   */
  function stepCost(op, value) {
    let cost = 0;
    if (value.d !== 1) cost += 5;
    if (value.n < 0) cost += 1.5;
    if (value.n === 0) cost += 0.6;
    if (op === '÷' && value.d !== 1) cost += 0.4;
    return cost;
  }

  /**
   * 从当前局面寻找最优解。
   * items: [{ id, value: {n,d}, ast?: Node }]
   * 返回 { steps, node, value, cost, text } 或 null
   */
  function findSolution(items) {
    if (!items || !items.length) return null;

    let tmpId = 0;
    const initial = items.map(function (it) {
      return {
        id: it.id,
        value: frac(it.value.n, it.value.d),
        ast: it.ast || (it.value.d === 1 ? leafNode(it.value, it.label) : null)
      };
    });

    if (initial.length === 1) {
      if (!isTarget(initial[0].value)) return null;
      return {
        steps: [],
        node: nodeOf(initial[0]),
        value: initial[0].value,
        cost: 0,
        text: formatAst(nodeOf(initial[0]))
      };
    }

    let bestCost = Infinity;
    let bestSteps = null;
    let bestNode = null;
    const steps = [];

    function search(list, cost) {
      if (cost >= bestCost) return;
      if (list.length === 1) {
        if (isTarget(list[0].value)) {
          bestCost = cost;
          bestSteps = steps.slice();
          bestNode = nodeOf(list[0]);
        }
        return;
      }

      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i];
          const b = list[j];
          const pairs = [
            { op: '+', left: a, right: b },
            { op: '×', left: a, right: b },
            { op: '-', left: a, right: b },
            { op: '-', left: b, right: a },
            { op: '÷', left: a, right: b },
            { op: '÷', left: b, right: a }
          ];

          const restBase = [];
          for (let k = 0; k < list.length; k++) {
            if (k !== i && k !== j) restBase.push(list[k]);
          }

          const seen = new Set();
          for (let p = 0; p < pairs.length; p++) {
            const pair = pairs[p];
            const result = applyOp(pair.left.value, pair.op, pair.right.value);
            if (!result) continue;
            // 同一组牌合并出相同数值时，保留先出现且代价更低的路径
            const sig = pair.op + ':' + valueKey(result) + ':' + pair.left.id + ':' + pair.right.id;
            if (seen.has(sig)) continue;
            seen.add(sig);

            const newCost = cost + stepCost(pair.op, result);
            if (newCost >= bestCost) continue;

            const merged = {
              id: 'm' + (++tmpId),
              value: result,
              ast: makeNode(pair.op, pair.left, pair.right)
            };
            steps.push({
              aId: pair.left.id,
              bId: pair.right.id,
              op: pair.op,
              a: pair.left.value,
              b: pair.right.value,
              result: result
            });
            search(restBase.concat([merged]), newCost);
            steps.pop();
          }
        }
      }
    }

    search(initial, 0);

    if (!bestSteps) return null;
    const text = formatAst(bestNode);
    return {
      steps: bestSteps,
      node: bestNode,
      value: frac(TARGET, 1),
      cost: bestCost,
      text: text
    };
  }

  /* ---------------- 扑克牌与发牌 ---------------- */

  function buildDeck(jqk) {
    const mode = normalizeJqk(jqk);
    const deck = [];
    for (let s = 0; s < SUITS.length; s++) {
      for (let rank = 1; rank <= 13; rank++) {
        deck.push({
          suit: SUITS[s].key,
          glyph: SUITS[s].glyph,
          red: SUITS[s].red,
          rank: rank,
          label: RANK_LABELS[rank],
          value: cardValue(rank, mode)
        });
      }
    }
    return deck;
  }

  function shuffle(list, rng) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor((rng || Math.random)() * (i + 1));
      const t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }

  function handKey(cards) {
    return cards.map(function (c) { return c.rank; }).sort(function (a, b) { return a - b; }).join(',');
  }

  /**
   * 从一副真实扑克牌中发出 4 张牌，保证有解。
   * options: { prevKey, jqk: 'standard' | 'ten', rng }
   * 返回 { cards, key, jqk, solution }
   */
  function generateHand(options) {
    const opts = options || {};
    const rng = opts.rng || Math.random;
    const prevKey = opts.prevKey || '';
    const jqk = normalizeJqk(opts.jqk);

    for (let attempt = 0; attempt < 24; attempt++) {
      const deck = shuffle(buildDeck(jqk), rng);
      for (let start = 0; start <= 48; start += 4) {
        const cards = deck.slice(start, start + 4);
        const key = handKey(cards);
        if (key === prevKey) continue;
        const values = cards.map(function (c) { return frac(c.value, 1); });
        if (!canMake24(values)) continue;

        const items = cards.map(function (c, idx) {
          return { id: 'c' + idx, value: frac(c.value, 1), ast: null, label: c.label };
        });
        const solution = findSolution(items);
        if (!solution) continue;
        return { cards: cards, key: key, jqk: jqk, solution: solution };
      }
    }

    // 理论上不会走到这里；兜底给出一副必定可解的牌
    const fallback = [3, 3, 8, 8].map(function (rank, idx) {
      return {
        suit: SUITS[idx].key,
        glyph: SUITS[idx].glyph,
        red: SUITS[idx].red,
        rank: rank,
        label: RANK_LABELS[rank],
        value: cardValue(rank, jqk)
      };
    });
    const fbItems = fallback.map(function (c, idx) {
      return { id: 'c' + idx, value: frac(c.value, 1), ast: null, label: c.label };
    });
    return {
      cards: fallback,
      key: handKey(fallback),
      jqk: jqk,
      solution: findSolution(fbItems)
    };
  }

  /* ---------------- 导出 ---------------- */

  return {
    TARGET: TARGET,
    OPS: OPS,
    OP_TEXT: OP_TEXT,
    OP_PREC: OP_PREC,
    SUITS: SUITS,
    RANK_LABELS: RANK_LABELS,
    JQK_MODES: JQK_MODES,
    JQK_TEXT: JQK_TEXT,
    normalizeJqk: normalizeJqk,
    cardValue: cardValue,
    frac: frac,
    add: add,
    sub: sub,
    mul: mul,
    div: div,
    applyOp: applyOp,
    isTarget: isTarget,
    valueKey: valueKey,
    formatValue: formatValue,
    leafNode: leafNode,
    nodeOf: nodeOf,
    makeNode: makeNode,
    formatAst: formatAst,
    canMake24: canMake24,
    findSolution: findSolution,
    buildDeck: buildDeck,
    handKey: handKey,
    generateHand: generateHand
  };
});
