if (typeof module !== "undefined") var {oracle} = require("./engine")
// Each reference calculation is independent of the editable starter.
const problems = {
  max: {
    title: 'Maximum Subarray', tag: 'Dynamic programming',
    description: 'Return the largest sum of a nonempty contiguous subarray.',
    oracle,
    body: `int best = 0, sum = 0;
    for (int x : nums) {
        sum = max(0, sum) + x;
        best = max(best, sum);
    }
    return best;`,
    fix: ['best = 0', 'best = INT_MIN']
  },
  pair: {
    title: 'Zero Sum Pair', tag: 'Hashing',
    description: 'Return 1 if two distinct indices sum to zero, otherwise return 0.',
    oracle: a => +a.some((x, i) => a.slice(i + 1).includes(-x)),
    body: `unordered_set<int> seen;
    for (int x : nums) {
        seen.insert(x);
        if (seen.count(-x)) return 1;
    }
    return 0;`,
    fix: ['seen.insert(x);\n        if (seen.count(-x)) return 1;', 'if (seen.count(-x)) return 1;\n        seen.insert(x);']
  },
  distinct: {
    title: 'Distinct Values', tag: 'Sorting',
    description: 'Return the number of different integers in the array.',
    oracle: a => new Set(a).size,
    body: `vector<int> a = nums;
    sort(a.begin(), a.end());
    int count = 0;
    for (int i = 1; i < (int)a.size(); ++i) {
        if (a[i] != a[i-1]) ++count;
    }
    return count;`,
    fix: ['count = 0', 'count = 1']
  },
  profit: {
    title: 'Best Single Trade', tag: 'Greedy',
    description: 'Buy once and sell later. Return the maximum gain, or 0 if no trade helps. Prices may be negative.',
    oracle: a => Math.max(0, ...a.flatMap((v,i) => a.slice(i+1).map(w => w-v))),
    body: `int low = 0, gain = 0;
    for (int price : nums) {
        low = min(low, price);
        gain = max(gain, price - low);
    }
    return gain;`,
    fix: ['low = 0', 'low = nums[0]']
  }
}

function starter(problem, fixed = false) {
  const body = fixed ? problem.body.replace(...problem.fix) : problem.body
  return `int solve(const vector<int>& nums) {
    ${body}
}`
}
if (typeof module !== 'undefined') module.exports = {problems, starter}
